/** The closed vocabularies of the exercise catalogue; types derive from the arrays so they cannot drift. */
export const DISCIPLINES = ['general_fitness', 'football', 'basketball', 'boxing', 'martial_arts', 'mobility_recovery', 'athletic_conditioning', 'shuttertack', 'mma', 'grappling'] as const;
export type Discipline = (typeof DISCIPLINES)[number];
/** Disciplines whose movements are never automatically assessed or scored. */
export const COMBAT_DISCIPLINES: readonly Discipline[] = ['boxing', 'martial_arts', 'mma', 'grappling'];
export const CATEGORIES = ['strength', 'core_stability', 'balance_coordination', 'mobility', 'recovery_breathing', 'speed_acceleration', 'agility_directional', 'power_plyometric', 'conditioning', 'reaction_responsiveness', 'stance_positioning', 'footwork', 'technique_demonstration'] as const;
export type Category = (typeof CATEGORIES)[number];
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const EQUIPMENT = ['none', 'mat', 'chair', 'wall', 'step_or_box', 'ball', 'cones', 'marker_tape', 'resistance_band', 'agility_ladder', 'partner', 'open_space'] as const;
export type Equipment = (typeof EQUIPMENT)[number];
export const MUSCLE_GROUPS = ['quadriceps', 'hamstrings', 'glutes', 'calves', 'core', 'chest', 'shoulders', 'triceps', 'back', 'hip_flexors', 'full_body'] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];
export const CAMERA_VIEWS = ['side', 'front', 'rear', 'three_quarter', 'either'] as const;
export type CameraView = (typeof CAMERA_VIEWS)[number];
export const FRAMINGS = ['full_body', 'upper_body', 'lower_body'] as const;
export type Framing = (typeof FRAMINGS)[number];
/** Fast and ballistic movements are never tracked: see the automation rules in validate.ts. */
export const MOVEMENT_SPEEDS = ['slow', 'moderate', 'fast', 'ballistic'] as const;
export type MovementSpeed = (typeof MOVEMENT_SPEEDS)[number];
export const AUTOMATION_LEVELS = ['full', 'partial', 'demonstration_only', 'manual'] as const;
export type AutomationLevel = (typeof AUTOMATION_LEVELS)[number];
export const COUNTING_METHODS = ['reps_by_joint_angle', 'hold_by_joint_angle', 'timed', 'manual_reps', 'none'] as const;
export type CountingMethod = (typeof COUNTING_METHODS)[number];
/** Bilateral joints a tracked angle can use; the side is chosen at compile time. */
export const JOINTS = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const;
export type Joint = (typeof JOINTS)[number];
export type LandmarkName = Joint | 'nose';
export const LANDMARK_NAMES: readonly LandmarkName[] = [...JOINTS, 'nose'];
export const SIDES = ['left', 'right'] as const;
export type Side = (typeof SIDES)[number];
export const ENGINE_REP_PHASES = ['standing', 'descending', 'bottom', 'ascending'] as const;
export const ASSET_KINDS = ['demo_video', 'demo_image', 'start_position_image', 'phase_illustration', 'correct_vs_incorrect', 'avatar_animation'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];
export const ASSET_STATUSES = ['placeholder', 'supplied', 'approved'] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];
