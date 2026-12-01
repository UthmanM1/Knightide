// Built-in starter sessions for the XR / screen player. Each step names a movement the
// 3D trainer can demonstrate (see components/xr/trainer.ts).

export type Move =
  | "breathe"
  | "march"
  | "armCircles"
  | "squat"
  | "jumpingJacks"
  | "lunge"
  | "torsoTwist"
  | "reachUp"
  | "seatedArmRaise"
  | "seatedMarch"
  | "rest";

export type Step = {
  name: string;
  move: Move;
  seconds: number;
  cue: string;
};

export type XRSessionPlan = {
  slug: string;
  title: string;
  level: "Beginner" | "Intermediate";
  impact: "Low" | "Moderate";
  seated: boolean;
  space: string;
  summary: string;
  steps: Step[];
};

const rest = (seconds = 15): Step => ({ name: "Rest", move: "rest", seconds, cue: "Breathe easy. Shake out your arms and legs." });

export const XR_SESSIONS: XRSessionPlan[] = [
  {
    slug: "first-steps",
    title: "First Steps",
    level: "Beginner",
    impact: "Low",
    seated: false,
    space: "1.5 m × 1.5 m clear floor",
    summary: "A gentle 6-minute standing warm-up to try Knightide in your headset or on screen.",
    steps: [
      { name: "Settle and breathe", move: "breathe", seconds: 30, cue: "Stand tall, feet hip-width. In through the nose, out through the mouth." },
      { name: "March in place", move: "march", seconds: 45, cue: "Lift your knees to a comfortable height. Swing your arms." },
      { name: "Arm circles", move: "armCircles", seconds: 40, cue: "Arms out to the side. Small circles, getting bigger." },
      rest(),
      { name: "Bodyweight squat", move: "squat", seconds: 45, cue: "Sit back as if into a chair. Knees follow your toes. Stop before discomfort." },
      { name: "Reach up", move: "reachUp", seconds: 30, cue: "Reach both arms overhead, then lower slowly." },
      { name: "Torso twist", move: "torsoTwist", seconds: 40, cue: "Hips face forward. Rotate gently through your upper body." },
      rest(),
      { name: "March in place", move: "march", seconds: 45, cue: "Easy pace. Keep breathing steadily." },
      { name: "Cool down", move: "breathe", seconds: 40, cue: "Slow your breathing. Well done." },
    ],
  },
  {
    slug: "conditioning-starter",
    title: "Conditioning Starter",
    level: "Intermediate",
    impact: "Moderate",
    seated: false,
    space: "2 m × 2 m clear floor, nothing overhead",
    summary: "A 9-minute circuit with jumping jacks, squats and lunges. Step out any jump if you need to.",
    steps: [
      { name: "Warm up: march", move: "march", seconds: 45, cue: "Build the pace gradually." },
      { name: "Arm circles", move: "armCircles", seconds: 30, cue: "Loosen the shoulders both ways." },
      { name: "Jumping jacks", move: "jumpingJacks", seconds: 40, cue: "Land softly. Step side to side instead of jumping if you prefer." },
      rest(20),
      { name: "Bodyweight squat", move: "squat", seconds: 45, cue: "Controlled down, strong up. Chest proud." },
      { name: "Alternating lunge", move: "lunge", seconds: 45, cue: "Step forward, lower gently, push back. Hold support if needed." },
      rest(20),
      { name: "Jumping jacks", move: "jumpingJacks", seconds: 40, cue: "Keep it light and rhythmic." },
      { name: "Bodyweight squat", move: "squat", seconds: 45, cue: "Same quality as round one." },
      { name: "Torso twist", move: "torsoTwist", seconds: 40, cue: "Gentle rotation to bring your breathing down." },
      { name: "Cool down", move: "breathe", seconds: 45, cue: "Long slow breaths. Great work." },
    ],
  },
  {
    slug: "seated-mobility",
    title: "Seated Mobility",
    level: "Beginner",
    impact: "Low",
    seated: true,
    space: "A stable chair without wheels",
    summary: "A 5-minute seated session for upper body and gentle leg movement. Suitable for seated XR mode.",
    steps: [
      { name: "Settle and breathe", move: "breathe", seconds: 30, cue: "Sit tall near the front of the chair, feet flat." },
      { name: "Seated arm raises", move: "seatedArmRaise", seconds: 45, cue: "Raise both arms forward and up, then lower with control." },
      { name: "Seated march", move: "seatedMarch", seconds: 45, cue: "Lift one knee at a time. Hold the chair if you like." },
      rest(),
      { name: "Arm circles", move: "armCircles", seconds: 40, cue: "Small circles forward, then backward." },
      { name: "Seated twist", move: "torsoTwist", seconds: 40, cue: "Rotate gently. Keep both feet on the floor." },
      { name: "Cool down", move: "breathe", seconds: 40, cue: "Relax your shoulders. Well done." },
    ],
  },
];

export const getXRSession = (slug: string) => XR_SESSIONS.find((s) => s.slug === slug);
export const totalSeconds = (s: XRSessionPlan) => s.steps.reduce((n, st) => n + st.seconds, 0);
