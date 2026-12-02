import type { SensorQuality } from '@/lib/trainer-core';

/**
 * The few browser capabilities the provider uses, as DOM-free structural types,
 * so the whole lifecycle can be tested with fakes and no camera.
 */
export interface VideoLike {
  srcObject: unknown;
  muted: boolean;
  playsInline: boolean;
  readonly videoWidth: number;
  readonly videoHeight: number;
  readonly readyState: number;
  readonly currentTime: number;
  play(): Promise<void>;
  pause(): void;
  requestVideoFrameCallback?(cb: () => void): number;
  cancelVideoFrameCallback?(id: number): void;
}

export interface TrackLike {
  stop(): void;
  addEventListener(type: 'ended' | 'mute' | 'unmute', cb: () => void): void;
  removeEventListener(type: 'ended' | 'mute' | 'unmute', cb: () => void): void;
  applyConstraints?(constraints: unknown): Promise<void>;
  getSettings?(): { width?: number; height?: number; frameRate?: number };
}

export interface StreamLike {
  getTracks(): TrackLike[];
  getVideoTracks(): TrackLike[];
}

export interface LandmarkerLike {
  detectForVideo(video: VideoLike, timestampMs: number): { landmarks: Array<Array<{ x: number; y: number; z: number; visibility?: number }>> };
  close(): void;
}

export type Delegate = 'GPU' | 'CPU';

export interface ProviderEnv {
  getUserMedia(constraints: unknown): Promise<StreamLike>;
  createVideo(): VideoLike;
  createLandmarker(opts: { delegate: Delegate; modelAssetPath: string; wasmBasePath: string }): Promise<LandmarkerLike>;
  now(): number;
  requestFrame(cb: () => void): unknown;
  cancelFrame(handle: unknown): void;
  setInterval(cb: () => void, ms: number): unknown;
  clearInterval(handle: unknown): void;
  /** Mean brightness of the current frame, 0..1, or null if it cannot be measured. */
  probeLuminance?(video: VideoLike): number | null;
  /** Subscribe to page visibility; returns an unsubscribe function. */
  onVisibilityChange?(cb: (hidden: boolean) => void): () => void;
}

export type FrameHint = SensorQuality | null;

/** Capture settings, best first. The governor steps down this list. */
export interface CaptureLevel {
  width: number;
  height: number;
  frameRate: number;
}
export const DEFAULT_LEVELS: CaptureLevel[] = [
  { width: 640, height: 480, frameRate: 30 },
  { width: 480, height: 360, frameRate: 30 },
  { width: 320, height: 240, frameRate: 30 },
];
