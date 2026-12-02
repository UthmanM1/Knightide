import type { Pose, SensorQuality } from '@/lib/trainer-core';

export interface PoseFrame {
  timestampMs: number;
  pose: Pose | null;
  /** Frame width / height of the image the landmarks came from. Every adapter
   * that reads a real camera MUST set this: landmarks are normalized per axis,
   * so without it joint angles are distorted by the frame's shape. */
  aspect?: number;
  /** Perception-layer hint about *why* pose is null/degraded, when known. */
  hint?: SensorQuality | null;
}

/**
 * The one interface every perception adapter implements, on every platform:
 *   - mobile: react-native-vision-camera frame processor running MediaPipe
 *     Pose natively (Swift/Kotlin), landmarks bridged to JS.
 *   - web: a Web Worker running MediaPipe's WASM pose model.
 *   - fixture: this package's FixturePlayer, replaying a recorded/synthetic
 *     landmark stream — used for UI dev, replay tests and demos with no camera.
 *
 * IMPORTANT: only landmarks ever cross this boundary. No adapter may expose
 * raw frames, images or video to trainer-core, the UI, or any sync layer.
 */
export interface PoseSource {
  start(onFrame: (frame: PoseFrame) => void): void;
  stop(): void;
  /** True once start() has been called and stop() has not. */
  isRunning(): boolean;
}
