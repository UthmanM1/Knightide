import type { Pose } from '@/lib/trainer-core';
import type { PoseFrame, PoseSource } from './PoseSource';
import { createBrowserEnv } from './browserEnv';
import { DEFAULT_LEVELS, type CaptureLevel, type Delegate, type FrameHint, type LandmarkerLike, type ProviderEnv, type StreamLike, type TrackLike, type VideoLike } from './env';
import { QualityGovernor, type GovernorDecision } from './governor';

export type ProviderErrorReason =
  | 'permission_denied'
  | 'no_camera'
  | 'camera_in_use'
  | 'unsupported'
  | 'model_load_failed'
  | 'inference_failed'
  | 'unknown';

export type InterruptionReason = 'camera_ended' | 'camera_muted' | 'stalled' | 'page_hidden';

export type ProviderStatus =
  | { state: 'idle' }
  | { state: 'starting'; step: 'camera' | 'model' }
  | { state: 'running'; delegate: Delegate; width: number; height: number; level: number }
  | { state: 'interrupted'; reason: InterruptionReason }
  | { state: 'error'; reason: ProviderErrorReason; message: string };

export interface FrameMetrics {
  timestampMs: number;
  inferenceMs: number;
  hadPose: boolean;
}

export interface MediaPipeProviderOptions {
  /** Where the bundled pose model lives. Never a CDN. */
  modelAssetPath: string;
  /** Where the bundled MediaPipe WASM files live. Never a CDN. */
  wasmBasePath: string;
  env?: ProviderEnv;
  preferredDelegate?: Delegate;
  levels?: CaptureLevel[];
  targetFps?: number;
  /** No new video frame for this long counts as a stalled feed. */
  stallMs?: number;
  /** How often the watchdog runs (and feeds the engine "no data" frames while stalled). */
  watchdogMs?: number;
  /** Below this mean brightness (0..1) an absent body is reported as low light. A starting value. */
  lowLightLuma?: number;
}

const LANDMARK_COUNT = 33;
const LUMA_PROBE_EVERY_MS = 1000;

/**
 * Camera + MediaPipe Pose Landmarker as a PoseSource. All inference runs on the
 * device; no frame is stored or sent. Stop is synchronous and always wins, even
 * if it arrives while the permission prompt or model load is still pending.
 */
export class MediaPipeWebProvider implements PoseSource {
  private readonly env: ProviderEnv;
  private readonly levels: CaptureLevel[];
  private readonly stallMs: number;
  private readonly watchdogMs: number;
  private readonly lowLightLuma: number;
  private readonly governor: QualityGovernor;

  private _status: ProviderStatus = { state: 'idle' };
  private statusListeners = new Set<(s: ProviderStatus) => void>();
  private metricsListeners = new Set<(m: FrameMetrics) => void>();
  private governorListeners = new Set<(d: GovernorDecision) => void>();

  /** Bumped by every start() and stop(); an async step whose run is stale must clean up and bail. */
  private run = 0;
  private active = false;
  private onFrame: ((f: PoseFrame) => void) | null = null;

  private stream: StreamLike | null = null;
  private video: VideoLike | null = null;

  /** The live camera stream, so the UI can show the member a mirror view. Null until the camera is open. */
  get mediaStream(): StreamLike | null {
    return this.stream;
  }
  private landmarker: LandmarkerLike | null = null;
  private delegate: Delegate = 'GPU';
  private frameHandle: unknown = null;
  private frameHandleIsRvfc = false;
  private watchdog: unknown = null;
  private trackCleanup: Array<() => void> = [];
  private visibilityCleanup: (() => void) | null = null;

  private lastDetectTs = -Infinity;
  private lastFrameAt = 0;
  private lastVideoTime = -1;
  private lastLumaAt = -Infinity;
  private lowLight = false;
  private hidden = false;
  private level = 0;

  constructor(private opts: MediaPipeProviderOptions) {
    this.env = opts.env ?? createBrowserEnv();
    this.levels = opts.levels ?? DEFAULT_LEVELS;
    this.stallMs = opts.stallMs ?? 1000;
    this.watchdogMs = opts.watchdogMs ?? 200;
    this.lowLightLuma = opts.lowLightLuma ?? 0.12;
    this.governor = new QualityGovernor({ targetFps: opts.targetFps ?? 24, maxLevel: this.levels.length - 1 });
  }

  get status(): ProviderStatus {
    return this._status;
  }

  capabilities() {
    return { kind: 'mediapipe-web' as const, landmarks: LANDMARK_COUNT, onDevice: true as const, delegate: this.delegate, levels: this.levels.length };
  }

  isRunning(): boolean {
    return this.active;
  }

  onStatus(cb: (s: ProviderStatus) => void): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }
  onFrameMetrics(cb: (m: FrameMetrics) => void): () => void {
    this.metricsListeners.add(cb);
    return () => this.metricsListeners.delete(cb);
  }
  onGovernor(cb: (d: GovernorDecision) => void): () => void {
    this.governorListeners.add(cb);
    return () => this.governorListeners.delete(cb);
  }

  start(onFrame: (frame: PoseFrame) => void): void {
    if (this.active) return;
    this.active = true;
    this.onFrame = onFrame;
    const run = ++this.run;
    this.level = 0;
    this.governor.reset();
    this.setStatus({ state: 'starting', step: 'camera' });
    void this.boot(run).catch((err) => this.fail(run, err));
  }

  /** Releases the camera, the model and every timer before returning. */
  stop(): void {
    this.run += 1;
    this.active = false;
    this.teardown();
    this.onFrame = null;
    this.setStatus({ state: 'idle' });
  }

  // ---- startup ------------------------------------------------------------

  private async boot(run: number): Promise<void> {
    const stream = await this.openCamera();
    if (run !== this.run) return void releaseStream(stream); // stopped while the permission prompt was open
    this.stream = stream;

    const video = this.env.createVideo();
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    this.video = video;
    await video.play();
    if (run !== this.run) return;

    this.setStatus({ state: 'starting', step: 'model' });
    const landmarker = await this.createLandmarker();
    if (run !== this.run) return void safeClose(landmarker);
    this.landmarker = landmarker;

    this.hookTracks(run, stream);
    this.hookVisibility(run);
    this.lastFrameAt = this.env.now();
    this.watchdog = this.env.setInterval(() => this.onWatchdog(run), this.watchdogMs);
    this.emitRunning();
    this.schedule(run);
  }

  private async openCamera(): Promise<StreamLike> {
    const constraints = (level: CaptureLevel) => ({
      audio: false, // the microphone is never requested
      video: { facingMode: 'user', width: { ideal: level.width }, height: { ideal: level.height }, frameRate: { ideal: level.frameRate } },
    });
    try {
      return await this.env.getUserMedia(constraints(this.levels[0]!));
    } catch (err) {
      if ((err as { name?: string })?.name === 'OverconstrainedError') {
        return await this.env.getUserMedia({ audio: false, video: { facingMode: 'user' } }); // relax once
      }
      throw err;
    }
  }

  private async createLandmarker(): Promise<LandmarkerLike> {
    const order: Delegate[] = this.opts.preferredDelegate === 'CPU' ? ['CPU'] : ['GPU', 'CPU'];
    let lastError: unknown;
    for (const delegate of order) {
      try {
        const landmarker = await this.env.createLandmarker({ delegate, modelAssetPath: this.opts.modelAssetPath, wasmBasePath: this.opts.wasmBasePath });
        this.delegate = delegate;
        return landmarker;
      } catch (err) {
        lastError = err;
      }
    }
    throw Object.assign(new Error(`Pose model could not be loaded: ${(lastError as Error)?.message ?? 'unknown error'}`), { reason: 'model_load_failed' });
  }

  // ---- frame loop ---------------------------------------------------------

  private schedule(run: number): void {
    if (run !== this.run) return;
    const cb = () => this.onVideoFrame(run);
    const v = this.video;
    if (v?.requestVideoFrameCallback) {
      this.frameHandleIsRvfc = true;
      this.frameHandle = v.requestVideoFrameCallback(cb);
    } else {
      this.frameHandleIsRvfc = false;
      this.frameHandle = this.env.requestFrame(cb);
    }
  }

  private onVideoFrame(run: number): void {
    if (run !== this.run || !this.video || !this.landmarker) return;
    const video = this.video;
    const t = this.env.now();

    const skip =
      this.hidden ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      (!this.frameHandleIsRvfc && video.currentTime === this.lastVideoTime) || // rAF fallback: same video frame again
      t <= this.lastDetectTs; // MediaPipe needs strictly increasing timestamps
    if (skip) return this.schedule(run);
    this.lastVideoTime = video.currentTime;

    this.maybeProbeLight(video, t);

    let landmarks: Array<{ x: number; y: number; z: number; visibility?: number }> | undefined;
    const t0 = this.env.now();
    try {
      landmarks = this.landmarker.detectForVideo(video, t).landmarks[0];
    } catch (err) {
      return this.fail(run, Object.assign(err instanceof Error ? err : new Error(String(err)), { reason: 'inference_failed' }));
    }
    const inferenceMs = this.env.now() - t0;
    this.lastDetectTs = t;
    this.lastFrameAt = this.env.now();

    if (this._status.state === 'interrupted' && this._status.reason !== 'camera_ended') this.emitRunning();

    const pose = landmarks && landmarks.length >= LANDMARK_COUNT ? toPose(landmarks) : null;
    const hint: FrameHint = pose ? (this.lowLight ? 'low_light' : null) : this.lowLight ? 'low_light' : 'out_of_frame';
    this.onFrame?.({ timestampMs: t, pose, aspect: video.videoWidth / video.videoHeight, hint });

    this.metricsListeners.forEach((l) => l({ timestampMs: t, inferenceMs, hadPose: pose !== null }));
    const decision = this.governor.record(t, inferenceMs);
    if (decision) this.onGovernorDecision(run, decision);
    this.schedule(run);
  }

  private maybeProbeLight(video: VideoLike, t: number): void {
    if (!this.env.probeLuminance || t - this.lastLumaAt < LUMA_PROBE_EVERY_MS) return;
    this.lastLumaAt = t;
    const luma = this.env.probeLuminance(video);
    if (luma !== null) this.lowLight = luma < this.lowLightLuma;
  }

  private onGovernorDecision(run: number, d: GovernorDecision): void {
    this.governorListeners.forEach((l) => l(d));
    if (d.kind !== 'downgrade') return;
    this.level = d.toLevel;
    const next = this.levels[d.toLevel]!;
    const track = this.stream?.getVideoTracks()[0];
    void track?.applyConstraints?.({ width: { ideal: next.width }, height: { ideal: next.height }, frameRate: { ideal: next.frameRate } })
      .then(() => run === this.run && this.emitRunning())
      .catch(() => undefined); // keep running at the old capture size if the camera refuses
    this.emitRunning();
  }

  // ---- interruptions & recovery ------------------------------------------

  private onWatchdog(run: number): void {
    if (run !== this.run) return;
    const now = this.env.now();
    const st = this._status;
    const broken = st.state === 'interrupted' && st.reason === 'camera_ended';
    const stalled = now - this.lastFrameAt > this.stallMs;

    if (!broken && !this.hidden && stalled && st.state === 'running') this.setStatus({ state: 'interrupted', reason: 'stalled' });

    // While no real frames are arriving the engine still needs to see time pass,
    // otherwise it could never report (or recover from) a loss of tracking.
    const interrupted = this._status.state === 'interrupted';
    if (interrupted) {
      const hint: FrameHint = broken || this.hidden || this._status.state === 'interrupted' && this._status.reason === 'camera_muted' ? 'lost' : 'poor_connection';
      this.onFrame?.({ timestampMs: now, pose: null, aspect: this.video && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : undefined, hint });
    }
  }

  private hookTracks(run: number, stream: StreamLike): void {
    for (const track of stream.getVideoTracks() as TrackLike[]) {
      const onEnded = () => run === this.run && this.setStatus({ state: 'interrupted', reason: 'camera_ended' });
      const onMute = () => run === this.run && this._status.state !== 'interrupted' && this.setStatus({ state: 'interrupted', reason: 'camera_muted' });
      const onUnmute = () => run === this.run && this._status.state === 'interrupted' && this._status.reason === 'camera_muted' && this.emitRunning();
      track.addEventListener('ended', onEnded);
      track.addEventListener('mute', onMute);
      track.addEventListener('unmute', onUnmute);
      this.trackCleanup.push(() => {
        track.removeEventListener('ended', onEnded);
        track.removeEventListener('mute', onMute);
        track.removeEventListener('unmute', onUnmute);
      });
    }
  }

  private hookVisibility(run: number): void {
    this.visibilityCleanup =
      this.env.onVisibilityChange?.((hidden) => {
        if (run !== this.run) return;
        this.hidden = hidden;
        if (hidden) this.setStatus({ state: 'interrupted', reason: 'page_hidden' });
        else if (this._status.state === 'interrupted' && this._status.reason === 'page_hidden') {
          this.lastFrameAt = this.env.now();
          this.emitRunning();
        }
      }) ?? null;
  }

  // ---- shared -------------------------------------------------------------

  private emitRunning(): void {
    const v = this.video;
    this.setStatus({ state: 'running', delegate: this.delegate, width: v?.videoWidth ?? 0, height: v?.videoHeight ?? 0, level: this.level });
  }

  private setStatus(s: ProviderStatus): void {
    const prev = this._status;
    if (JSON.stringify(prev) === JSON.stringify(s)) return;
    this._status = s;
    this.statusListeners.forEach((l) => l(s));
  }

  private fail(run: number, err: unknown): void {
    if (run !== this.run) return; // stopped meanwhile: the stop already released everything
    this.run += 1;
    this.active = false;
    this.teardown();
    this.onFrame = null;
    this.setStatus({ state: 'error', ...classify(err) });
  }

  private teardown(): void {
    if (this.frameHandle !== null) {
      if (this.frameHandleIsRvfc) this.video?.cancelVideoFrameCallback?.(this.frameHandle as number);
      else this.env.cancelFrame(this.frameHandle);
      this.frameHandle = null;
    }
    if (this.watchdog !== null) this.env.clearInterval(this.watchdog), (this.watchdog = null);
    this.trackCleanup.splice(0).forEach((f) => f());
    this.visibilityCleanup?.();
    this.visibilityCleanup = null;
    if (this.stream) releaseStream(this.stream);
    this.stream = null;
    if (this.video) {
      try {
        this.video.pause();
      } catch {
        /* already gone */
      }
      this.video.srcObject = null;
    }
    this.video = null;
    safeClose(this.landmarker);
    this.landmarker = null;
    this.lastDetectTs = -Infinity;
    this.lastVideoTime = -1;
    this.lastLumaAt = -Infinity;
    this.lowLight = false;
    this.hidden = false;
  }
}

function releaseStream(stream: StreamLike): void {
  for (const t of stream.getTracks()) {
    try {
      t.stop();
    } catch {
      /* already stopped */
    }
  }
}

function safeClose(l: LandmarkerLike | null): void {
  try {
    l?.close();
  } catch {
    /* already closed */
  }
}

function toPose(landmarks: Array<{ x: number; y: number; z: number; visibility?: number }>): Pose {
  // A missing visibility is treated as 0 (not seen), never as 1.
  return landmarks.slice(0, LANDMARK_COUNT).map((l) => ({ x: l.x, y: l.y, z: l.z, visibility: l.visibility ?? 0 })) as Pose;
}

function classify(err: unknown): { reason: ProviderErrorReason; message: string } {
  const e = err as { name?: string; message?: string; reason?: ProviderErrorReason };
  const message = e?.message ?? String(err);
  if (e?.reason) return { reason: e.reason, message };
  switch (e?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return { reason: 'permission_denied', message };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return { reason: 'no_camera', message };
    case 'NotReadableError':
    case 'AbortError':
    case 'TrackStartError':
      return { reason: 'camera_in_use', message };
    case 'NotSupportedError':
    case 'TypeError':
      return { reason: 'unsupported', message };
    default:
      return { reason: 'unknown', message };
  }
}
