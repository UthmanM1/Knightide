// Session format shared by built-in starter sessions and trainer-built programmes.
// Each step names a movement the 3D trainer demonstrates, and optionally a catalogue
// exercise so the AI Trainer can count or time it from the camera.
import type { Move } from "./moves";
import { getExercise, LIBRARY } from "./library";

export type { Move } from "./moves";

export type Guidance = "human" | "ai" | "mixed";

export type Step = {
  exerciseId?: string;
  name: string;
  move: Move;
  seconds: number;
  cue: string;
  /** Rep target for camera-counted exercises; the step ends when it is reached. */
  reps?: number;
  /** Hold target in seconds for camera-timed holds. */
  holdSeconds?: number;
};

export type XRSessionPlan = {
  slug: string;
  title: string;
  discipline?: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  impact?: "Low" | "Moderate" | "High";
  seated: boolean;
  space: string;
  summary: string;
  steps: Step[];
  recommendedGuidance?: Guidance;
  /** Where the session came from, used when saving a completion. */
  source?: { kind: "starter" } | { kind: "program"; programId: string; assignmentId?: string; coachNote?: string | null; coachName?: string | null };
};

export const REST_ID = "rest";
export const rest = (seconds = 15): Step => ({ exerciseId: REST_ID, name: "Rest", move: "rest", seconds, cue: "Breathe easy. Shake out your arms and legs." });

/** A step from the exercise library, with the catalogue's own cue and target. */
export function stepFrom(id: string, overrides: Partial<Step> = {}): Step {
  if (id === REST_ID) return { ...rest(), ...overrides };
  const e = getExercise(id);
  if (!e) throw new Error(`Unknown exercise ${id}`);
  return {
    exerciseId: e.id,
    name: e.name,
    move: e.move,
    seconds: e.defaultSeconds,
    cue: e.cue,
    ...(e.tracking === "camera" && e.target.reps ? { reps: e.target.reps } : {}),
    ...(e.tracking === "camera" && e.target.holdSeconds ? { holdSeconds: e.target.holdSeconds } : {}),
    ...overrides,
  };
}

/** Validates steps from an untrusted source (a trainer's builder). Returns an error message or the clean steps. */
export function parseSteps(raw: unknown): { steps: Step[] } | { error: string } {
  if (!Array.isArray(raw) || raw.length === 0) return { error: "Add at least one step." };
  if (raw.length > 40) return { error: "A session can have at most 40 steps." };
  const out: Step[] = [];
  for (const [i, r] of raw.entries()) {
    const s = r as Record<string, unknown>;
    const id = typeof s.exerciseId === "string" ? s.exerciseId : "";
    if (id !== REST_ID && !LIBRARY.some((e) => e.id === id)) return { error: `Step ${i + 1}: choose an exercise.` };
    const seconds = Number(s.seconds);
    if (!Number.isFinite(seconds) || seconds < 5 || seconds > 900) return { error: `Step ${i + 1}: time must be between 5 and 900 seconds.` };
    const cue = typeof s.cue === "string" ? s.cue.trim().slice(0, 240) : "";
    const reps = s.reps == null || s.reps === "" ? undefined : Number(s.reps);
    if (reps !== undefined && (!Number.isInteger(reps) || reps < 1 || reps > 200)) return { error: `Step ${i + 1}: reps must be between 1 and 200.` };
    const hold = s.holdSeconds == null || s.holdSeconds === "" ? undefined : Number(s.holdSeconds);
    if (hold !== undefined && (!Number.isFinite(hold) || hold < 5 || hold > 600)) return { error: `Step ${i + 1}: hold must be between 5 and 600 seconds.` };
    const base = stepFrom(id);
    out.push({
      exerciseId: id, name: base.name, move: base.move, seconds: Math.round(seconds),
      cue: cue || base.cue,
      ...(reps !== undefined ? { reps } : {}),
      ...(hold !== undefined ? { holdSeconds: Math.round(hold) } : {}),
    });
  }
  return { steps: out };
}

export const totalSeconds = (s: XRSessionPlan) => s.steps.reduce((n, st) => n + st.seconds, 0);

const starter = (p: Omit<XRSessionPlan, "source">): XRSessionPlan => ({ ...p, source: { kind: "starter" } });

export const XR_SESSIONS: XRSessionPlan[] = [
  starter({
    slug: "first-steps", title: "First Steps", discipline: "general_fitness", level: "Beginner", impact: "Low", seated: false,
    space: "1.5 m × 1.5 m clear floor",
    summary: "A gentle standing warm-up to try Knightide in your headset or on screen.",
    steps: [
      { name: "Settle and breathe", move: "breathe", seconds: 30, cue: "Stand tall, feet hip-width. In through the nose, out through the mouth." },
      { name: "March in place", move: "march", seconds: 45, cue: "Lift your knees to a comfortable height. Swing your arms." },
      { name: "Arm circles", move: "armCircles", seconds: 40, cue: "Arms out to the side. Small circles, getting bigger." },
      rest(),
      stepFrom("bodyweight_squat", { seconds: 60, reps: 10 }),
      { name: "Reach up", move: "reachUp", seconds: 30, cue: "Reach both arms overhead, then lower slowly." },
      { name: "Torso twist", move: "torsoTwist", seconds: 40, cue: "Hips face forward. Rotate gently through your upper body." },
      rest(),
      { name: "Cool down", move: "breathe", seconds: 40, cue: "Slow your breathing. Well done." },
    ],
  }),
  starter({
    slug: "strength-and-core", title: "Strength and Core", discipline: "general_fitness", level: "Intermediate", impact: "Moderate", seated: false,
    space: "2 m × 1 m floor with a mat",
    summary: "Squats, push-ups, lunges, glute bridges and a plank. The AI Trainer counts reps from your camera.",
    steps: [
      { name: "Warm up: march", move: "march", seconds: 45, cue: "Build the pace gradually." },
      stepFrom("bodyweight_squat"), rest(20), stepFrom("pushup"), rest(20), stepFrom("reverse_lunge"), rest(20),
      stepFrom("glute_bridge"), rest(20), stepFrom("plank"),
      stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "boxing-basics", title: "Boxing Basics", discipline: "boxing", level: "Beginner", impact: "Moderate", seated: false,
    space: "2 m × 2 m clear floor, nothing within arm's reach",
    summary: "Guard, footwork and a controlled shadow-boxing combination. Demonstrations only: technique and power are not scored.",
    steps: [
      stepFrom("jumping_jacks", { seconds: 40 }), stepFrom("boxing_guard_stance", { seconds: 40 }), stepFrom("boxing_footwork", { seconds: 50 }),
      rest(20), stepFrom("shadow_boxing_demo", { seconds: 60 }), rest(20), stepFrom("shadow_boxing_demo", { seconds: 60 }),
      stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "mma-foundations", title: "MMA Foundations", discipline: "mma", level: "Intermediate", impact: "Moderate", seated: false,
    space: "2 m × 2.5 m clear floor with a mat, nothing within reach",
    summary: "Fighting stance, level changes, sprawls, no-contact knees and teeps, and hip escapes. Demonstrations and self-counted drills: technique and power are not scored.",
    steps: [
      stepFrom("jumping_jacks", { seconds: 40 }), stepFrom("mma_fighting_stance", { seconds: 40 }), stepFrom("mma_level_change", { seconds: 45 }),
      rest(20), stepFrom("mma_knee_strike", { seconds: 45 }), stepFrom("mma_teep", { seconds: 45 }), rest(20),
      stepFrom("mma_sprawl", { seconds: 40 }), rest(20), stepFrom("mma_hip_escape", { seconds: 45 }),
      stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "grappling-foundations", title: "Grappling Foundations", discipline: "grappling", level: "Beginner", impact: "Moderate", seated: false,
    space: "2 m × 2 m clear floor with a mat",
    summary: "Solo grappling drills, no partner needed: stance, penetration steps, sprawls, bridge and roll, shrimping, sit-outs and technical stand-ups, plus core work the AI Trainer counts from your camera.",
    steps: [
      stepFrom("jumping_jacks", { seconds: 40 }), stepFrom("grappling_stance", { seconds: 40 }), stepFrom("grappling_penetration_step", { seconds: 50 }),
      rest(20), stepFrom("mma_sprawl", { seconds: 40 }), stepFrom("grappling_technical_standup", { seconds: 50 }), rest(20),
      stepFrom("grappling_bridge_roll", { seconds: 45 }), stepFrom("mma_hip_escape", { seconds: 45 }), stepFrom("grappling_sit_out", { seconds: 45 }),
      rest(20), stepFrom("glute_bridge", { seconds: 50, reps: 12 }), stepFrom("plank", { seconds: 40, holdSeconds: 30 }),
    ],
  }),
  starter({
    slug: "taekwondo-foundations", title: "Taekwondo Foundations", discipline: "martial_arts", level: "Beginner", impact: "Low", seated: false,
    space: "2 m × 2 m clear floor",
    summary: "Ready stance, balance and a slow chambered front kick. Hold support if you need it.",
    steps: [
      stepFrom("standing_shoulder_mobility", { seconds: 40 }), stepFrom("taekwondo_ready_stance", { seconds: 40 }),
      stepFrom("taekwondo_balance_drill", { seconds: 40 }), rest(15), stepFrom("taekwondo_balance_drill", { seconds: 40 }),
      stepFrom("single_leg_balance", { seconds: 30 }), stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "football-readiness", title: "Football Readiness", discipline: "football", level: "Beginner", impact: "Moderate", seated: false,
    space: "3 m × 2 m clear floor",
    summary: "Athletic stance, lateral shuffles, goalkeeper position and sprint starts.",
    steps: [
      stepFrom("agility_ladder_movement", { seconds: 40 }), stepFrom("athletic_ready_stance"), stepFrom("lateral_defensive_shuffle", { seconds: 40 }),
      rest(20), stepFrom("goalkeeper_ready_position"), stepFrom("sprint_start", { seconds: 40 }), rest(20), stepFrom("bodyweight_squat"),
      stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "basketball-defence", title: "Basketball Defence", discipline: "basketball", level: "Intermediate", impact: "Moderate", seated: false,
    space: "3 m × 2 m clear floor, high ceiling for jumps",
    summary: "Defensive stance holds, triple-threat position and vertical jumps.",
    steps: [
      stepFrom("jumping_jacks", { seconds: 40 }), stepFrom("basketball_defensive_stance"), stepFrom("triple_threat_stance", { seconds: 40 }),
      rest(20), stepFrom("vertical_jump", { seconds: 40 }), rest(20), stepFrom("basketball_defensive_stance"),
      stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "shuttertack-prep", title: "Shuttertack Prep", discipline: "shuttertack", level: "Intermediate", impact: "Moderate", seated: false,
    space: "3 m × 3 m clear floor",
    summary: "Explosive starts, defensive and spatial positioning, reaction and balance work for Shuttertack.",
    steps: [
      stepFrom("agility_ladder_movement", { seconds: 40 }), stepFrom("st_explosive_start", { seconds: 40 }), stepFrom("st_defensive_positioning", { seconds: 45 }),
      rest(20), stepFrom("st_spatial_positioning", { seconds: 50 }), stepFrom("st_visual_reaction", { seconds: 60 }), rest(20),
      stepFrom("st_dynamic_balance", { seconds: 45 }), stepFrom("st_step_up"), stepFrom("plank"),
      stepFrom("breathing_recovery", { seconds: 45 }),
    ],
  }),
  starter({
    slug: "mobility-recovery", title: "Mobility and Recovery", discipline: "mobility_recovery", level: "Beginner", impact: "Low", seated: false,
    space: "2 m × 1 m floor with a mat",
    summary: "Shoulder mobility, cat-cow and controlled breathing for rest days.",
    steps: [stepFrom("standing_shoulder_mobility"), stepFrom("cat_cow", { seconds: 60 }), stepFrom("glute_bridge"), stepFrom("breathing_recovery")],
  }),
  starter({
    slug: "seated-mobility", title: "Seated Mobility", discipline: "mobility_recovery", level: "Beginner", impact: "Low", seated: true,
    space: "A stable chair without wheels",
    summary: "A seated session for upper body and gentle leg movement. Suitable for seated XR mode.",
    steps: [
      { name: "Settle and breathe", move: "breathe", seconds: 30, cue: "Sit tall near the front of the chair, feet flat." },
      { name: "Seated arm raises", move: "seatedArmRaise", seconds: 45, cue: "Raise both arms forward and up, then lower with control." },
      { name: "Seated march", move: "seatedMarch", seconds: 45, cue: "Lift one knee at a time. Hold the chair if you like." },
      rest(),
      { name: "Arm circles", move: "armCircles", seconds: 40, cue: "Small circles forward, then backward." },
      { name: "Seated twist", move: "torsoTwist", seconds: 40, cue: "Rotate gently. Keep both feet on the floor." },
      { name: "Cool down", move: "breathe", seconds: 40, cue: "Relax your shoulders. Well done." },
    ],
  }),
];

export const getXRSession = (slug: string) => XR_SESSIONS.find((s) => s.slug === slug);
