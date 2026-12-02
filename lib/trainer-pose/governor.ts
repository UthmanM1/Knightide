/**
 * Automatic quality fallback. Watches how fast frames are actually being
 * processed and, only when inference itself is the bottleneck, steps the camera
 * capture down one level (smaller frames = cheaper inference).
 *
 * It deliberately does NOT downgrade when the camera is the limit (e.g. a dim
 * room making the camera drop its own frame rate): lowering resolution would
 * not help, so it reports that instead of pretending to fix it.
 *
 * Downgrade-only with a cool-down: no flapping between levels. Thresholds are
 * starting values, not validated on real devices.
 */
export interface GovernorOptions {
  /** The brief's budget: at least 24 fps. */
  targetFps?: number;
  /** Rolling window used to measure the rate. */
  windowMs?: number;
  /** No further decisions for this long after a downgrade. */
  cooldownMs?: number;
  /** Highest level index available (0 = best quality). */
  maxLevel: number;
  /** Inference counts as the bottleneck above this share of the frame budget. */
  inferenceBoundRatio?: number;
}

export type GovernorDecision =
  | { kind: 'downgrade'; toLevel: number; fps: number; avgInferenceMs: number }
  | { kind: 'camera_limited'; fps: number; avgInferenceMs: number }
  | { kind: 'at_floor'; fps: number; avgInferenceMs: number };

export class QualityGovernor {
  level = 0;
  private samples: Array<{ t: number; inferenceMs: number }> = [];
  private quietUntil = -Infinity;
  private reportedCameraLimited = false;
  private reportedFloor = false;
  private readonly target: number;
  private readonly windowMs: number;
  private readonly cooldownMs: number;
  private readonly ratio: number;

  constructor(private opts: GovernorOptions) {
    this.target = opts.targetFps ?? 24;
    this.windowMs = opts.windowMs ?? 3000;
    this.cooldownMs = opts.cooldownMs ?? 5000;
    this.ratio = opts.inferenceBoundRatio ?? 0.7;
  }

  record(timestampMs: number, inferenceMs: number): GovernorDecision | null {
    this.samples.push({ t: timestampMs, inferenceMs });
    while (this.samples.length > 0 && timestampMs - this.samples[0]!.t > this.windowMs) this.samples.shift();
    if (timestampMs < this.quietUntil) return null;

    const first = this.samples[0]!;
    const span = timestampMs - first.t;
    if (this.samples.length < 10 || span < this.windowMs * 0.9) return null;

    const fps = ((this.samples.length - 1) / span) * 1000;
    if (fps >= this.target) {
      this.reportedCameraLimited = false;
      this.reportedFloor = false;
      return null;
    }
    const avgInferenceMs = this.samples.reduce((s, x) => s + x.inferenceMs, 0) / this.samples.length;
    const inferenceBound = avgInferenceMs >= (1000 / this.target) * this.ratio;
    const detail = { fps, avgInferenceMs };

    if (!inferenceBound) {
      if (this.reportedCameraLimited) return null;
      this.reportedCameraLimited = true;
      return { kind: 'camera_limited', ...detail };
    }
    if (this.level < this.opts.maxLevel) {
      this.level += 1;
      this.samples = [];
      this.quietUntil = timestampMs + this.cooldownMs;
      this.reportedFloor = false;
      return { kind: 'downgrade', toLevel: this.level, ...detail };
    }
    if (this.reportedFloor) return null;
    this.reportedFloor = true;
    return { kind: 'at_floor', ...detail };
  }

  reset(): void {
    this.level = 0;
    this.samples = [];
    this.quietUntil = -Infinity;
    this.reportedCameraLimited = false;
    this.reportedFloor = false;
  }
}
