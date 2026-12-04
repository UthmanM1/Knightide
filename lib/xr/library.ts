import { CATALOGUE, type CatalogueExercise } from "@/lib/trainer-core";
import type { Move } from "./moves";

// Which robot movement demonstrates each catalogue exercise.
const MOVE_FOR: Record<string, Move> = {
  bodyweight_squat: "squat", seated_squat: "squat", pushup: "pushup", incline_pushup: "pushup", knee_pushup: "pushup",
  plank: "plank", knee_plank: "plank", side_plank: "plank", reverse_lunge: "lunge", glute_bridge: "gluteBridge",
  jump_squat: "jumpSquat", single_leg_balance: "singleLegBalance",
  athletic_ready_stance: "readyStance", lateral_defensive_shuffle: "lateralShuffle", goalkeeper_ready_position: "goalkeeperReady", sprint_start: "sprintStart",
  basketball_defensive_stance: "defensiveStance", triple_threat_stance: "tripleThreat", vertical_jump: "jumpSquat",
  boxing_guard_stance: "boxingGuard", boxing_footwork: "boxingFootwork", shadow_boxing_demo: "shadowBoxing",
  taekwondo_ready_stance: "taekwondoReady", taekwondo_balance_drill: "taekwondoBalance",
  standing_shoulder_mobility: "shoulderMobility", cat_cow: "catCow", breathing_recovery: "breathe",
  jumping_jacks: "jumpingJacks", agility_ladder_movement: "agilityLadder",
  st_explosive_start: "sprintStart", st_defensive_positioning: "defensiveStance", st_spatial_positioning: "spatialPositioning",
  st_dynamic_balance: "dynamicBalance", st_communication_positioning: "pointAndCall", st_visual_reaction: "reactionReach", st_step_up: "stepUp",
  mma_fighting_stance: "mmaStance", mma_level_change: "levelChange", mma_sprawl: "sprawl", mma_knee_strike: "kneeStrike",
  mma_teep: "teep", mma_hip_escape: "hipEscape",
  grappling_stance: "grapplingStance", grappling_penetration_step: "penetrationStep", grappling_bridge_roll: "bridgeRoll",
  grappling_technical_standup: "technicalStandup", grappling_sit_out: "sitOut",
};

export const DISCIPLINE_LABEL: Record<string, string> = {
  general_fitness: "General fitness", football: "Football", basketball: "Basketball", boxing: "Boxing",
  martial_arts: "Martial arts", mobility_recovery: "Mobility and recovery", athletic_conditioning: "Athletic conditioning", shuttertack: "Shuttertack", mma: "MMA", grappling: "Grappling",
};

/** Disciplines whose training is locked while it's being built. Shown with a "Coming soon" label. */
export const COMING_SOON_DISCIPLINES: readonly string[] = ["shuttertack"];
export const isComingSoon = (discipline?: string | null) => !!discipline && COMING_SOON_DISCIPLINES.includes(discipline);

export type Tracking = "camera" | "self" | "demo";

export type LibraryExercise = {
  id: string;
  name: string;
  discipline: string;
  category: string;
  difficulty: string;
  move: Move;
  /** camera: AI Trainer counts or times it from the camera. self: you count or time it. demo: watch and practise. */
  tracking: Tracking;
  target: { reps?: number; holdSeconds?: number; seconds?: number };
  /** Sensible default length for the step in seconds. */
  defaultSeconds: number;
  cue: string;
  camera: string;
  safety: string[];
  combat: boolean;
};

const trackingOf = (e: CatalogueExercise): Tracking =>
  e.automation.level === "full" || e.automation.level === "partial" ? "camera" : e.automation.level === "manual" ? "self" : "demo";

function targetOf(e: CatalogueExercise): LibraryExercise["target"] {
  const c = e.counting as { method: string; target?: { reps?: number; holdSeconds?: number; durationSeconds?: number } };
  return { reps: c.target?.reps, holdSeconds: c.target?.holdSeconds, seconds: c.target?.durationSeconds };
}

function toLibrary(e: CatalogueExercise): LibraryExercise {
  const target = targetOf(e);
  const defaultSeconds = target.holdSeconds ?? target.seconds ?? (target.reps ? Math.max(30, target.reps * 4) : 45);
  const firstCue = e.formCues.find((c) => !("rule" in c) || !c.rule)?.text ?? e.description;
  return {
    id: e.id, name: e.name, discipline: e.discipline, category: e.category, difficulty: e.difficulty,
    move: MOVE_FOR[e.id] ?? "readyStance", tracking: trackingOf(e), target, defaultSeconds,
    cue: firstCue, camera: e.camera.instructions, safety: e.safety.instructions, combat: e.movement.combatTechnique,
  };
}

export const LIBRARY: LibraryExercise[] = CATALOGUE.exercises.map(toLibrary);
export const getExercise = (id: string) => LIBRARY.find((e) => e.id === id);
export const LIBRARY_DISCIPLINES = Array.from(new Set(LIBRARY.map((e) => e.discipline)));
