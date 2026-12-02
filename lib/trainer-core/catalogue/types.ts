import type { PhaseName } from '../types';
import type { AssetKind, AssetStatus, AutomationLevel, CameraView, Category, CountingMethod, Difficulty, Discipline, Equipment, Framing, Joint, LandmarkName, MovementSpeed, MuscleGroup } from './vocab';

export const SCHEMA_VERSION = 1 as const;

// Cue rules are data: a small expression tree over facts the engine already provides, so a new exercise never needs an engine change.
export type NumericFact = 'angleDeg' | 'repsSoFar' | 'targetReps' | 'tempoMsInPhase' | 'lastDescentMs' | 'outOfBandMs' | 'holdMinDeg';
export type BooleanFact = 'repJustCompleted' | 'phaseJustEntered';
export type CompareOp = '<' | '<=' | '>' | '>=' | '==';
export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { is: BooleanFact }
  | { phase: PhaseName }
  /** A fact that is not available (null) makes any comparison false. */
  | { compare: { fact: NumericFact; op: CompareOp; value: number } }
  | { compareFacts: { left: NumericFact; op: CompareOp; right: NumericFact } }
  /** The deepest angles of the last `count` counted reps ALL satisfy the comparison; false until `count` reps exist. */
  | { recentDepths: { count: number; op: CompareOp; value: number } }
  /** A target of at least 2 reps was set and exactly half of it is done. */
  | { halfwayOfTarget: true };
export interface CueRuleSpec { cooldownMs: number; priority?: number; when: Condition }
/** Without `rule` a cue is a coaching point shown to the member and never evaluated against the camera. */
export interface FormCue { id: string; text: string; rule?: CueRuleSpec }

export interface JointAngleSpec { from: Joint; at: Joint; to: Joint }
export interface RepTracking { kind: 'reps'; angle: JointAngleSpec; requiredJoints?: Joint[]; downThresholdDeg: number; upThresholdDeg: number; minRepIntervalMs: number; maxTrackingGapMs?: number }
export interface HoldTracking { kind: 'hold'; angle: JointAngleSpec; requiredJoints?: Joint[]; minDeg: number; maxDeg: number; maxTrackingGapMs?: number }
export type Tracking = RepTracking | HoldTracking;

export interface CameraSetup { view: CameraView; distanceMeters: { min: number; max: number }; framing: Framing; instructions: string }
export interface PhaseSpec { id: string; name: string; description: string }
export interface CountingSpec { method: CountingMethod; target?: { reps?: number; holdSeconds?: number; durationSeconds?: number }; notes?: string }
export interface TempoSpec { guidance: string; minDescentMs?: number }
export interface Automation {
  level: AutomationLevel;
  rationale: string;
  /** What the automation cannot do for this exercise. At least one entry is required. */
  limitations: string[];
  validation: { status: 'unvalidated' | 'validated'; evidence?: string };
}

export interface CatalogueExercise {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  name: string;
  description: string;
  origin: 'knightide_official';
  discipline: Discipline;
  alsoUsedIn?: Discipline[];
  tracks?: string[];
  category: Category;
  difficulty: Difficulty;
  muscleGroups: MuscleGroup[];
  equipment: Equipment[];
  startingPosition: string;
  camera: CameraSetup;
  requiredLandmarks: LandmarkName[];
  movement: { speed: MovementSpeed; combatTechnique: boolean };
  phases: PhaseSpec[];
  counting: CountingSpec;
  tempo: TempoSpec;
  tracking: Tracking | null;
  confidence: { minVisibility: number; notes?: string };
  formCues: FormCue[];
  safety: { instructions: string[]; contraindications: string[]; stopIf: string[] };
  variations: { easier: string[]; harder: string[] };
  assets: string[];
  automation: Automation;
}

export interface AssetRef {
  id: string;
  kind: AssetKind;
  exerciseId: string;
  status: AssetStatus;
  alt: string;
  uri?: string;
  brief?: string;
  validatedBy?: string;
  license?: string;
}
export interface TrackSpec { id: string; name: string; discipline: Discipline; focus: string[]; official: false; note: string }

export type SchemaErrorCode = 'type' | 'required' | 'unknown_key' | 'enum' | 'range' | 'format' | 'duplicate' | 'inconsistent' | 'forbidden' | 'reference';
export interface SchemaError { path: string; code: SchemaErrorCode; message: string }
