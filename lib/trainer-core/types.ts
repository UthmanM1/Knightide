/**
 * trainer-core is pure TypeScript: no Node, DOM or native APIs, so the exact
 * same logic runs under Hermes (mobile), a web worker (web) and Electron's
 * renderer (desktop). Every function that needs "now" takes a Clock instead
 * of calling Date.now()/performance.now() directly, so tests are deterministic.
 */

/** A single MediaPipe/BlazePose landmark, normalized image coordinates. */
export interface Landmark {
  x: number;
  y: number;
  z: number;
  /** 0..1 confidence that this point is visible and not occluded. */
  visibility: number;
}

/** The 33-point BlazePose/MediaPipe Pose landmark array. Index meanings
 * follow the standard MediaPipe Pose topology (0 = nose, 11/12 = shoulders,
 * 13/14 = elbows, 15/16 = wrists, 23/24 = hips, 25/26 = knees, 27/28 = ankles, ...).
 * Perception adapters (trainer-pose) are responsible for producing this
 * exact shape regardless of platform, camera orientation or mirroring. */
export type Pose = Landmark[];

export type Clock = () => number;

export const MEDIAPIPE_LANDMARK = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const satisfies Record<string, number>;

/** Three landmark indices that define an angle, measured at `at`. */
export interface AngleSpec {
  from: number;
  at: number;
  to: number;
}

export type PhaseName = 'standing' | 'descending' | 'bottom' | 'ascending' | 'hold';

export interface RepExerciseDef {
  kind: 'reps';
  id: string;
  name: string;
  /** Angle used to drive the rep state machine (e.g. knee angle for a squat). */
  primaryAngle: AngleSpec;
  /** Landmark indices that must be visible for a sample to count. */
  requiredJoints: number[];
  /** Angle (degrees) at or below which the exercise is considered "at the bottom". */
  downThresholdDeg: number;
  /** Angle (degrees) at or above which the exercise is considered "standing/locked out".
   * Must be greater than downThresholdDeg; the gap is the hysteresis band that
   * prevents a single noisy frame from flipping the phase back and forth. */
  upThresholdDeg: number;
  /** Minimum time between two counted reps, to reject double-counts from jitter. */
  minRepIntervalMs: number;
  /** Minimum average visibility across requiredJoints for a sample to be trusted. */
  minVisibility: number;
  /** If the person goes unseen for longer than this, any rep in progress is
   * discarded rather than completed from an unobserved movement. Default 300ms.
   * A starting value, not validated against real camera data. */
  maxTrackingGapMs?: number;
  /** A gentler variant of the same movement (e.g. incline push-up, seated squat). */
  lowImpactVariantId?: string;
  cues: CueRule[];
}

export interface HoldExerciseDef {
  kind: 'hold';
  id: string;
  name: string;
  /** Angle used to judge whether the hold position is being maintained (e.g. hip angle for a plank). */
  primaryAngle: AngleSpec;
  requiredJoints: number[];
  /** The hold is "good" while the angle stays within [minDeg, maxDeg]. */
  minDeg: number;
  maxDeg: number;
  minVisibility: number;
  /** Intervals between tracked samples longer than this are not credited as
   * held time. Default 1000ms (a hold tolerates brief stalls better than a
   * rep does, and interpolating between two in-range samples is bounded). */
  maxTrackingGapMs?: number;
  lowImpactVariantId?: string;
  cues: CueRule[];
}

export type ExerciseDef = RepExerciseDef | HoldExerciseDef;

/** Ids of the original cues. `(string & {})` keeps autocomplete while letting catalogue data define new cue ids. */
export type KnownCueId = 'go_deeper' | 'slow_down' | 'speed_up' | 'straighten_hips' | 'move_back' | 'more_light' | 'nice_pace' | 'halfway_there';
export type CueId = KnownCueId | (string & {});

export interface CueRule {
  id: CueId;
  /** Pure predicate over the current sample; no side effects, no timers. */
  when: (ctx: CueContext) => boolean;
  /** Minimum time between repeats of this exact cue. */
  cooldownMs: number;
  /** When several cues are eligible at once the highest priority wins
   * (ties: first listed). Safety/form cues should outrank encouragement.
   * Default 0. */
  priority?: number;
  /** Text shown as a caption and spoken by TTS. Audio and captions read this
   * same string, so they can never say different things. */
  text: string;
}

export interface CueContext {
  phase: PhaseName;
  angleDeg: number;
  /** Time spent in the current phase so far. NOT the duration of a movement:
   * it is 0 on the first frame of every phase. Use lastDescentMs for tempo. */
  tempoMsInPhase: number;
  repsSoFar: number;
  targetReps?: number;
  /** True only on the single sample on which the phase changed. */
  phaseJustEntered: boolean;
  /** True only on the single sample on which a rep was counted. */
  repJustCompleted: boolean;
  /** Deepest (smallest) angle reached in each recently counted rep, oldest
   * first, at most the last 5. Empty until a rep has been counted. */
  recentRepDepthsDeg: readonly number[];
  /** Duration of the most recent descent (leaving standing -> reaching the
   * bottom), or null if it could not be measured. Upper-bounded by the time
   * between two samples when the descent was faster than the frame interval. */
  lastDescentMs: number | null;
  /** Hold exercises only: the lower edge of the in-range band, so a cue can
   * never disagree with the engine about what counts as in range. */
  holdMinDeg?: number;
  /** Hold exercises only: how long the angle has continuously been outside
   * the band (0 while in range). */
  outOfBandMs: number;
}

export type SensorQuality = 'ok' | 'low_light' | 'out_of_frame' | 'poor_connection' | 'lost';

export interface RepCounterSample {
  timestampMs: number;
  pose: Pose | null;
  /** Frame width / frame height of the image the landmarks were detected in.
   * Landmarks are normalized per axis (x/width, y/height), so angles are only
   * correct after x is scaled by this. Omit ONLY when coordinates are already
   * isotropic (square frame or synthetic fixtures); a real camera adapter must
   * always supply it. */
  aspect?: number;
  /** Perception-layer signal for *why* pose might be null or low quality;
   * null means "we don't know", core will infer from visibility alone. */
  sensorHint?: SensorQuality | null;
}

export interface RepEvent {
  type: 'rep_counted';
  count: number;
  timestampMs: number;
}

export interface PhaseChangeEvent {
  type: 'phase_changed';
  phase: PhaseName;
  timestampMs: number;
}

export interface CueEvent {
  type: 'cue';
  cueId: CueId;
  text: string;
  timestampMs: number;
}

export interface SensorEvent {
  type: 'sensor_quality_changed';
  quality: SensorQuality;
  timestampMs: number;
}

export interface HoldTickEvent {
  type: 'hold_tick';
  heldMs: number;
  inRange: boolean;
  timestampMs: number;
}

export type EngineEvent = RepEvent | PhaseChangeEvent | CueEvent | SensorEvent | HoldTickEvent;
