import { CATALOGUE, TrainerSessionController, type Pose, type SessionSnapshot } from "@/lib/trainer-core";
import { MediaPipeWebProvider, type ProviderStatus } from "@/lib/trainer-pose";
import { getExercise } from "@/lib/xr/library";
import type { Step } from "@/lib/xr/sessions";

// The AI Trainer: camera pose detection (MediaPipe, on the device) feeding the Knightide
// rep/hold engine for the current step. Only landmarks are used; no frame is stored or sent.

export type StepResult = {
  exerciseId: string | null;
  name: string;
  tracked: boolean;
  reps: number | null;
  heldSeconds: number | null;
  target: { reps?: number; holdSeconds?: number };
  targetMet: boolean;
  trackingQualityPct: number | null;
  painReported: boolean;
};

export type AIState = {
  camera: ProviderStatus | { state: "off" };
  /** True when the current step is one the camera can count or time. */
  tracking: boolean;
  live: boolean;
  reps: number;
  heldSeconds: number;
  cue: string | null;
  quality: SessionSnapshot["sensorQuality"];
};

const MODEL = "/mediapipe/models/pose_landmarker_lite.task";
const WASM = "/mediapipe/wasm";

export class AITrainer {
  private provider: MediaPipeWebProvider | null = null;
  private controller: TrainerSessionController | null = null;
  private unsubController: (() => void) | null = null;
  private unsubStatus: (() => void) | null = null;
  private step: Step | null = null;
  private listeners = new Set<(s: AIState) => void>();
  private paused = false;
  latestPose: Pose | null = null;
  latestAspect = 4 / 3;
  state: AIState = { camera: { state: "off" }, tracking: false, live: false, reps: 0, heldSeconds: 0, cue: null, quality: null };

  subscribe(cb: (s: AIState) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private set(patch: Partial<AIState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l(this.state));
  }

  startCamera() {
    if (this.provider) return;
    const provider = new MediaPipeWebProvider({ modelAssetPath: MODEL, wasmBasePath: WASM });
    this.provider = provider;
    this.unsubStatus = provider.onStatus((s) => this.set({ camera: s }));
    provider.start((frame) => {
      this.latestPose = frame.pose;
      if (frame.aspect) this.latestAspect = frame.aspect;
      this.controller?.ingest({ timestampMs: frame.timestampMs, pose: frame.pose, hint: frame.hint, aspect: frame.aspect });
    });
  }

  stopCamera() {
    this.unsubStatus?.();
    this.unsubStatus = null;
    this.provider?.stop();
    this.provider = null;
    this.latestPose = null;
    this.set({ camera: { state: "off" } });
  }

  /** The camera stream for the on-screen mirror. Frames stay on the device. */
  get mediaStream(): MediaStream | null {
    return (this.provider?.mediaStream as MediaStream | null | undefined) ?? null;
  }

  get cameraOn() {
    return this.provider !== null;
  }

  /** Start tracking a new step. Steps the camera can't assess run untracked. */
  beginStep(step: Step | null) {
    this.disposeController();
    this.step = step;
    const ex = step?.exerciseId ? getExercise(step.exerciseId) : undefined;
    const def = ex && ex.tracking === "camera" ? CATALOGUE.compile(ex.id) : null;
    if (!def || !this.provider) {
      this.set({ tracking: false, live: false, reps: 0, heldSeconds: 0, cue: null, quality: null });
      return;
    }
    const c = new TrainerSessionController(def, () => performance.now());
    this.controller = c;
    c.send({ type: "START", cameraEnabled: true });
    this.unsubController = c.subscribe(() => {
      const snap = c.getSnapshot();
      // Calibration passes as soon as the body is tracked well enough.
      if (snap.session.phase === "calibration" && snap.sensorQuality === "ok") c.send({ type: "CALIBRATION_PASSED" });
      if (this.paused && snap.session.phase === "live") c.send({ type: "PAUSE" });
      this.set({
        tracking: true,
        live: snap.session.phase === "live",
        reps: snap.reps,
        heldSeconds: Math.floor(snap.heldMs / 1000),
        cue: snap.lastCue?.text ?? this.state.cue,
        quality: snap.sensorQuality,
      });
    });
    this.set({ tracking: true, live: false, reps: 0, heldSeconds: 0, cue: null, quality: null });
  }

  pause() {
    this.paused = true;
    const c = this.controller;
    if (c && c.getSnapshot().session.phase === "live") c.send({ type: "PAUSE" });
  }

  resume() {
    this.paused = false;
    const c = this.controller;
    if (c && c.getSnapshot().session.phase === "paused") c.send({ type: "RESUME" });
  }

  reportPain() {
    this.controller?.send({ type: "PAIN" });
  }

  /** Finish the current step and return what the engine measured. */
  endStep(): StepResult | null {
    const step = this.step;
    if (!step) return null;
    const c = this.controller;
    const target = { ...(step.reps ? { reps: step.reps } : {}), ...(step.holdSeconds ? { holdSeconds: step.holdSeconds } : {}) };
    let result: StepResult = {
      exerciseId: step.exerciseId ?? null, name: step.name, tracked: false, reps: null, heldSeconds: null,
      target, targetMet: false, trackingQualityPct: null, painReported: false,
    };
    if (c) {
      c.send({ type: "END" });
      const s = c.summarize();
      const reps = s.totalReps;
      const held = s.heldMs !== null ? Math.round(s.heldMs / 1000) : null;
      result = {
        ...result,
        tracked: s.mode === "camera",
        reps,
        heldSeconds: held,
        targetMet: (step.reps ? (reps ?? 0) >= step.reps : true) && (step.holdSeconds ? (held ?? 0) >= step.holdSeconds : true),
        trackingQualityPct: s.trackingQualityPct,
        painReported: s.painReported,
      };
    }
    this.disposeController();
    this.step = null;
    return result;
  }

  private disposeController() {
    this.unsubController?.();
    this.unsubController = null;
    this.controller = null;
  }

  dispose() {
    this.disposeController();
    this.stopCamera();
    this.listeners.clear();
  }
}

// MediaPipe Pose skeleton connections (indices into the 33 landmarks).
export const SKELETON: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [0, 11], [0, 12],
];
