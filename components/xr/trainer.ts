import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Move } from "@/lib/xr/moves";

// An articulated 3D trainer built from primitives and animated procedurally,
// so no motion-capture assets are needed. The figure faces +Z (towards the user).

const THIGH = 0.45;
const SHIN = 0.45;
const FOOT = 0.06;
const UPPER_ARM = 0.3;
const FOREARM = 0.28;
const STAND_HIP = THIGH + SHIN + FOOT;
const SEAT_HIP = 0.5;
const SHOULDER_FROM_HIP = 0.24 + 0.31; // spine + chest offsets to the shoulder pivot

type Side = { shoulder: THREE.Group; elbow: THREE.Group; hip: THREE.Group; knee: THREE.Group };
type Pair = [number, number];

export type Pose = {
  hipY: number;
  hipZ: number;
  shiftX: number; // whole-body sideways travel (shuffles, footwork)
  pitch: number; // whole-body rotation about X: +PI/2 = face down (floor work)
  yaw: number; // whole-body turn: PI/2 shows floor work side-on
  floor: number; // 0 = standing (feet grounded by leg maths), 1 = floor pose (auto-grounded)
  spineX: number; // forward lean
  spineY: number; // twist
  chest: number; // breathing scale
  // per side: [left(+x), right(-x)]
  shoulderX: Pair; // negative = arm forward/up
  shoulderZ: Pair; // abduction, positive = outward
  elbowX: Pair; // negative = elbow flexed
  hipX: Pair; // negative = thigh forward
  hipZ2: Pair; // leg abduction
  kneeX: Pair; // positive = knee bend
};

const zero = (): Pose => ({
  hipY: STAND_HIP, hipZ: 0, shiftX: 0, pitch: 0, yaw: 0, floor: 0, spineX: 0, spineY: 0, chest: 1,
  shoulderX: [0, 0], shoulderZ: [0.12, 0.12], elbowX: [-0.15, -0.15],
  hipX: [0, 0], hipZ2: [0.04, 0.04], kneeX: [0, 0],
});

const TAU = Math.PI * 2;
const wave = (t: number) => (1 - Math.cos(TAU * t)) / 2; // 0 -> 1 -> 0 over one cycle
const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

// Seconds per repetition for each move.
export const CYCLE: Record<Move, number> = {
  breathe: 6, rest: 5, march: 1.2, armCircles: 1.6, squat: 3.2, jumpingJacks: 1.2, lunge: 5, torsoTwist: 3.2,
  reachUp: 4, seatedArmRaise: 4, seatedMarch: 1.4, jumpSquat: 2.2, stepUp: 2.4, singleLegBalance: 6,
  shoulderMobility: 4, pushup: 2.8, plank: 4, gluteBridge: 3.2, catCow: 5, readyStance: 1.4,
  goalkeeperReady: 1.6, defensiveStance: 2.4, tripleThreat: 3, lateralShuffle: 2, sprintStart: 3.5,
  agilityLadder: 0.6, dynamicBalance: 5, pointAndCall: 3, reactionReach: 3.2, spatialPositioning: 6,
  boxingGuard: 1.1, boxingFootwork: 2.2, shadowBoxing: 2.4, taekwondoReady: 3, taekwondoBalance: 5,
  mmaStance: 1.2, levelChange: 3, sprawl: 3.6, kneeStrike: 2.4, teep: 2.8, hipEscape: 3.2,
  grapplingStance: 1.6, penetrationStep: 3.4, bridgeRoll: 4, technicalStandup: 5, sitOut: 4,
  calfRaise: 2.6, birdDog: 5, deadBug: 5, highKnees: 0.6, buttKicks: 0.6, mountainClimber: 0.8, burpee: 4,
  sumoSquat: 3.4, sideLunge: 5, hipHinge: 3.4, singleLegBridge: 3.4, quadStretch: 10, shoulderTaps: 2,
  skaterStep: 1.8, southpawGuard: 1.1,
  walkingLunge: 6, jockeyStance: 2.4, standingStart: 3.5, decelerate: 4, kickSwing: 3, sideFootPass: 3,
  cutStep: 3, goalkeeperShuffle: 2.4, jumpLoad: 3, landing: 2.6, pivot: 3.2, shootingPrep: 3, overheadPass: 3,
  closeOut: 4, reboundReach: 2.8, directionDrill: 6, boxingInOut: 2.2, boxingSideStep: 2.2, guardRecovery: 2.4,
  maBalance: 8, hipCircles: 6, ankleRocks: 3, openBook: 5, aSkip: 1, repeatedSprint: 5, reactionShuffle: 4,
  backpedal: 4, multiFootwork: 4, bodyPosition: 5, crossCrawl: 2.4, firstStep: 4, enduranceCircuit: 12,
};

export const isSeatedMove = (m: Move) => m === "seatedArmRaise" || m === "seatedMarch";
export const isFloorMove = (m: Move) => m === "pushup" || m === "plank" || m === "gluteBridge" || m === "catCow" || m === "hipEscape" || m === "bridgeRoll" || m === "sitOut"
  || m === "birdDog" || m === "deadBug" || m === "mountainClimber" || m === "singleLegBridge" || m === "shoulderTaps" || m === "openBook";

// Hip height that keeps the lowest foot on the floor.
function groundHip(p: Pose) {
  const leg = (i: 0 | 1) => {
    const thigh = -p.hipX[i];
    const shin = thigh - p.kneeX[i];
    return THIGH * Math.cos(thigh) * Math.cos(p.hipZ2[i]) + SHIN * Math.cos(shin) * Math.cos(p.hipZ2[i]) + FOOT;
  };
  return Math.max(leg(0), leg(1));
}

// Partial squat used by athletic stances (0..1 depth).
function crouch(p: Pose, d: number) {
  const a = 1.2 * d, b = 0.6 * d;
  p.hipX = [p.hipX[0] - a, p.hipX[1] - a];
  p.kneeX = [p.kneeX[0] + a + b, p.kneeX[1] + a + b];
  p.spineX += 0.5 * d;
  p.hipZ = -(THIGH * Math.sin(a) - SHIN * Math.sin(b));
}

function guard(p: Pose) {
  p.shoulderX = [-0.85, -0.95];
  p.shoulderZ = [0.3, 0.3];
  p.elbowX = [-2.2, -2.3];
  p.spineY = 0.3; // bladed stance, lead (left) side forward
  p.hipX = [-0.18, 0.18];
  p.kneeX = [0.35, 0.35];
}

// MMA stance: wider and lower than boxing, hands high and slightly open.
function mmaStance(p: Pose, bounce: number) {
  guard(p);
  p.hipZ2 = [0.12, 0.12];
  p.shoulderX = [-0.95, -1.0];
  p.elbowX = [-1.9, -2.0];
  crouch(p, 0.26 + 0.04 * bounce);
}

// Grappling (wrestling) stance: square, low, hips back, hands out in front at chest height.
function grapplingStance(p: Pose, hands: number) {
  p.hipZ2 = [0.18, 0.18];
  crouch(p, 0.5);
  p.spineX += 0.2;
  p.shoulderX = [-1.05 - 0.18 * hands, -1.05 + 0.18 * hands];
  p.shoulderZ = [0.18, 0.18];
  p.elbowX = [-1.45, -1.45];
}

// Two-link arm reaching the floor directly below a shoulder at height h (push-up support).
function armToFloor(h: number) {
  const L1 = UPPER_ARM, L2 = FOREARM + 0.06;
  const d = Math.min(L1 + L2 - 0.001, Math.max(0.12, h - 0.02));
  const inner = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
  const phi = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  return { phi, bend: Math.PI - inner };
}

// Straight-arm high plank, side-on to the viewer, shoulders at height h (push-up top position).
function highPlank(p: Pose, h = 0.62) {
  const pitch = Math.PI / 2 - Math.asin(Math.min(0.99, (h - FOOT) / (STAND_HIP - FOOT + SHOULDER_FROM_HIP)));
  const arm = armToFloor(h);
  p.floor = 1; p.yaw = Math.PI / 2; p.pitch = pitch;
  p.shoulderX = [-pitch + arm.phi, -pitch + arm.phi];
  p.elbowX = [-arm.bend, -arm.bend];
  p.shoulderZ = [0.15, 0.15];
  p.hipZ2 = [0.05, 0.05];
  return pitch;
}

// Hands-and-knees base, side-on to the viewer.
function quadruped(p: Pose) {
  p.floor = 1; p.yaw = Math.PI / 2; p.pitch = Math.PI / 2;
  p.hipX = [-Math.PI / 2, -Math.PI / 2];
  p.kneeX = [Math.PI / 2, Math.PI / 2];
  p.shoulderX = [-Math.PI / 2 - 0.05, -Math.PI / 2 - 0.05];
  p.elbowX = [0, 0];
}

export function poseFor(move: Move, time: number, seated: boolean): Pose {
  const p = zero();
  const t = (time / CYCLE[move]) % 1;
  const w = wave(t);
  const s1 = Math.sin(TAU * t);

  if (seated) {
    p.hipY = SEAT_HIP;
    p.hipX = [-Math.PI / 2, -Math.PI / 2];
    p.kneeX = [Math.PI / 2, Math.PI / 2];
  }

  switch (move) {
    case "breathe":
    case "rest": {
      p.chest = 1 + 0.03 * w;
      p.shoulderZ = [0.12 + 0.12 * w, 0.12 + 0.12 * w];
      if (move === "rest") p.spineY = 0.08 * s1;
      break;
    }
    case "march":
    case "seatedMarch":
    case "stepUp":
    case "agilityLadder": {
      const l = Math.max(0, s1), r = Math.max(0, -s1);
      const lift = move === "seatedMarch" ? 0.35 : move === "stepUp" ? 1.55 : move === "agilityLadder" ? 0.8 : 1.2;
      p.hipX = [p.hipX[0] - lift * l, p.hipX[1] - lift * r];
      if (move !== "seatedMarch") p.kneeX = [(lift + 0.2) * l, (lift + 0.2) * r];
      p.shoulderX = [0.6 * s1, -0.6 * s1];
      p.elbowX = [move === "agilityLadder" ? -1.4 : -0.6, move === "agilityLadder" ? -1.4 : -0.6];
      if (move === "agilityLadder") { p.spineX = 0.15; p.shiftX = 0.25 * Math.sin(TAU * (time / 4)); }
      break;
    }
    case "armCircles": {
      const a = TAU * t;
      p.shoulderZ = [1.45 + 0.22 * Math.cos(a), 1.45 + 0.22 * Math.cos(a)];
      p.shoulderX = [0.22 * Math.sin(a), 0.22 * Math.sin(a)];
      p.elbowX = [0, 0];
      break;
    }
    case "squat": {
      const d = w;
      const a = 1.35 * d, b = 0.55 * d;
      p.hipX = [-a, -a];
      p.kneeX = [a + b, a + b];
      p.spineX = 0.55 * d;
      p.shoulderX = [-1.45 * d, -1.45 * d];
      p.elbowX = [0, 0];
      p.hipZ = -(THIGH * Math.sin(a) - SHIN * Math.sin(b));
      break;
    }
    case "jumpSquat": {
      // Squat down (0-0.45), drive up into a jump (0.45-0.7), land softly (0.7-1).
      const down = t < 0.45 ? smooth(t / 0.45) : t < 0.55 ? 1 - smooth((t - 0.45) / 0.1) : t > 0.75 ? smooth((t - 0.75) / 0.25) * 0.4 * (1 - smooth((t - 0.9) / 0.1)) : 0;
      crouch(p, down);
      const air = t > 0.5 && t < 0.75 ? Math.sin(Math.PI * (t - 0.5) / 0.25) : 0;
      p.shoulderX = [-0.4 * down - 2.6 * air + 0.3, -0.4 * down - 2.6 * air + 0.3];
      p.elbowX = [-0.2, -0.2];
      p.hipY = groundHip(p) + 0.22 * air;
      return p;
    }
    case "jumpingJacks": {
      p.shoulderZ = [0.12 + 2.7 * w, 0.12 + 2.7 * w];
      p.elbowX = [0, 0];
      p.hipZ2 = [0.04 + 0.22 * w, 0.04 + 0.22 * w];
      break;
    }
    case "lunge": {
      const half = t < 0.5;
      const d = wave((t * 2) % 1);
      const f = half ? 0 : 1, bk = half ? 1 : 0;
      p.hipX[f] = -1.25 * d; p.kneeX[f] = 1.25 * d;
      p.hipX[bk] = 0.25 * d; p.kneeX[bk] = 1.2 * d;
      p.shoulderZ = [0.35, 0.35];
      p.elbowX = [-1.2, -1.2];
      break;
    }
    case "torsoTwist": {
      p.spineY = (seated ? 0.45 : 0.6) * s1;
      p.shoulderZ = [0.5, 0.5];
      p.shoulderX = [-0.9, -0.9];
      p.elbowX = [-1.6, -1.6];
      break;
    }
    case "reachUp":
    case "seatedArmRaise": {
      p.shoulderX = [-2.9 * w, -2.9 * w];
      p.shoulderZ = [0.12 + 0.15 * w, 0.12 + 0.15 * w];
      p.elbowX = [-0.1, -0.1];
      if (move === "reachUp") p.chest = 1 + 0.02 * w;
      break;
    }
    case "shoulderMobility": {
      p.shoulderZ = [0.12 + 2.8 * w, 0.12 + 2.8 * w];
      p.shoulderX = [-0.2 * w, -0.2 * w];
      p.elbowX = [-0.05, -0.05];
      break;
    }
    case "singleLegBalance":
    case "taekwondoBalance": {
      p.hipX[0] = -1.45; p.kneeX[0] = 1.7;
      p.kneeX[1] = 0.08;
      if (move === "taekwondoBalance") {
        // Chamber, then a slow front kick and back to chamber.
        const kick = smooth(Math.max(0, Math.sin(Math.PI * t)) * 1.4 - 0.2);
        p.hipX[0] = -1.45 - 0.15 * kick; p.kneeX[0] = 1.7 - 1.55 * kick;
        p.shoulderX = [-0.9, -0.5]; p.shoulderZ = [0.35, 0.35]; p.elbowX = [-2.1, -1.6];
        p.spineX = -0.08 * kick;
      } else {
        p.shoulderZ = [0.5 + 0.08 * s1, 0.5 - 0.08 * s1];
        p.elbowX = [-0.2, -0.2];
      }
      break;
    }
    case "dynamicBalance": {
      // Single-leg hinge: reach forward while the free leg extends behind.
      const d = w;
      p.spineX = 0.9 * d;
      p.hipX[0] = 1.0 * d; p.kneeX[0] = 0.2 * d;
      p.hipX[1] = -0.35 * d; p.kneeX[1] = 0.3 * d;
      p.shoulderX = [-1.7 * d, -1.7 * d];
      p.elbowX = [-0.1, -0.1];
      p.hipZ = 0.12 * d;
      break;
    }
    case "readyStance":
    case "pointAndCall":
    case "reactionReach": {
      crouch(p, 0.38 + 0.03 * Math.abs(s1));
      p.hipZ2 = [0.13, 0.13];
      p.shoulderX = [-0.55, -0.55]; p.shoulderZ = [0.3, 0.3]; p.elbowX = [-1.3, -1.3];
      if (move === "pointAndCall") {
        const side = t < 0.5 ? 0 : 1;
        const k = wave((t * 2) % 1);
        p.shoulderX[side] = -0.55 - 0.95 * k; p.shoulderZ[side] = 0.3 + 0.6 * k; p.elbowX[side] = -1.3 + 1.25 * k;
        p.spineY = (side === 0 ? 0.25 : -0.25) * k;
      }
      if (move === "reactionReach") {
        const q = Math.floor(t * 4), k = wave((t * 4) % 1);
        const side = q % 2 === 0 ? 0 : 1;
        const high = q < 2;
        p.shoulderX[side] = -0.55 - (high ? 2.3 : 1.0) * k; p.shoulderZ[side] = 0.3 + 0.5 * k; p.elbowX[side] = -1.3 + 1.2 * k;
        p.shiftX = (side === 0 ? 0.12 : -0.12) * k;
      }
      break;
    }
    case "goalkeeperReady": {
      crouch(p, 0.48);
      p.hipZ2 = [0.2, 0.2];
      p.shoulderX = [-0.5, -0.5]; p.shoulderZ = [0.95 + 0.05 * s1, 0.95 + 0.05 * s1]; p.elbowX = [-0.7, -0.7];
      break;
    }
    case "defensiveStance":
    case "lateralShuffle":
    case "spatialPositioning": {
      crouch(p, 0.5);
      p.hipZ2 = [0.22, 0.22];
      p.shoulderX = [-0.35, -0.35]; p.shoulderZ = [1.0, 1.0]; p.elbowX = [-0.4, -0.4];
      if (move !== "defensiveStance") {
        const travel = move === "lateralShuffle" ? 0.35 * s1 : 0.3 * Math.sin(TAU * t * 2);
        p.shiftX = travel;
        const step = Math.abs(Math.cos(TAU * t * (move === "lateralShuffle" ? 2 : 4)));
        p.hipZ2 = [0.12 + 0.12 * step, 0.12 + 0.12 * step];
        if (move === "spatialPositioning") p.hipZ += 0.25 * Math.sin(TAU * t);
      } else {
        p.shiftX = 0.08 * Math.sin(TAU * t);
      }
      break;
    }
    case "tripleThreat": {
      crouch(p, 0.42);
      p.hipX[0] -= 0.15; p.hipX[1] += 0.12;
      p.spineY = -0.3; p.spineX += 0.1;
      p.shoulderX = [-0.75, -0.55]; p.shoulderZ = [0.05, 0.4]; p.elbowX = [-1.35, -1.6];
      p.spineY += 0.06 * s1;
      break;
    }
    case "sprintStart": {
      // Hold a staggered set position, then drive out for a few strides.
      const set = t < 0.45;
      if (set) {
        p.spineX = 0.75;
        p.hipX = [-1.1, 0.2]; p.kneeX = [1.5, 0.6];
        p.shoulderX = [0.5, -1.1]; p.elbowX = [-1.5, -1.5];
      } else {
        const k = (t - 0.45) / 0.55, s = Math.sin(TAU * k * 3);
        const l = Math.max(0, s), r = Math.max(0, -s);
        p.spineX = 0.75 - 0.45 * smooth(k * 2);
        p.hipX = [-1.3 * l + 0.3 * r, -1.3 * r + 0.3 * l]; p.kneeX = [1.6 * l + 0.4, 1.6 * r + 0.4];
        p.shoulderX = [1.0 * s, -1.0 * s]; p.elbowX = [-1.6, -1.6];
      }
      break;
    }
    case "boxingGuard": {
      guard(p);
      crouch(p, 0.12 + 0.05 * Math.abs(s1));
      break;
    }
    case "boxingFootwork": {
      guard(p);
      crouch(p, 0.14);
      p.shiftX = 0.25 * Math.sin(TAU * t);
      p.hipZ += 0.12 * Math.sin(TAU * t * 2);
      break;
    }
    case "shadowBoxing": {
      guard(p);
      crouch(p, 0.14);
      // jab, cross, lead hook, then reset to guard
      const q = Math.floor(t * 4), k = wave((t * 4) % 1);
      if (q === 0) { p.shoulderX[0] = -0.85 - 0.7 * k; p.elbowX[0] = -2.2 + 2.1 * k; p.shoulderZ[0] = 0.3 - 0.15 * k; }
      if (q === 1) { p.shoulderX[1] = -0.95 - 0.6 * k; p.elbowX[1] = -2.3 + 2.2 * k; p.spineY = 0.3 - 0.65 * k; p.shoulderZ[1] = 0.3 - 0.2 * k; p.hipX[1] = 0.18 - 0.1 * k; }
      if (q === 2) { p.shoulderZ[0] = 0.3 + 1.1 * k; p.shoulderX[0] = -0.85 - 0.2 * k; p.elbowX[0] = -2.2 + 0.6 * k; p.spineY = 0.3 + 0.35 * k; }
      break;
    }
    case "taekwondoReady": {
      p.hipZ2 = [0.14, 0.14];
      crouch(p, 0.1);
      p.shoulderX = [0.15, 0.15]; p.shoulderZ = [0.35, 0.35]; p.elbowX = [-1.55, -1.55];
      p.chest = 1 + 0.02 * w;
      break;
    }
    case "mmaStance": {
      mmaStance(p, Math.abs(s1));
      break;
    }
    case "levelChange": {
      // Drop the hips and take a short penetration step forward, then recover.
      const k = smooth(Math.min(1, w * 1.4));
      mmaStance(p, 0);
      crouch(p, 0.38 * k);
      p.hipX[0] -= 0.35 * k; p.kneeX[0] += 0.2 * k;
      p.hipX[1] += 0.25 * k; p.kneeX[1] += 0.25 * k;
      p.spineX += 0.15 * k;
      p.shoulderX = [-1.0 - 0.3 * k, -1.0 - 0.3 * k];
      p.elbowX = [-1.9 + 0.6 * k, -2.0 + 0.6 * k];
      p.hipZ += 0.22 * k;
      break;
    }
    case "kneeStrike": {
      mmaStance(p, 0);
      const k = smooth(Math.sin(Math.PI * Math.min(1, t * 1.6)));
      p.hipX[1] = 0.18 - 1.9 * k; p.kneeX[1] = 0.35 + 1.75 * k;
      p.kneeX[0] = 0.25;
      p.shoulderX = [-0.95 - 0.5 * k, -1.0 - 0.5 * k];
      p.elbowX = [-1.9 + 0.9 * k, -2.0 + 0.9 * k];
      p.spineX = 0.13 - 0.25 * k;
      p.spineY = 0.3 - 0.3 * k;
      break;
    }
    case "teep": {
      mmaStance(p, 0);
      // chamber 0-0.3, extend 0.3-0.5, re-chamber 0.5-0.7, set down 0.7-1
      const chamber = t < 0.3 ? smooth(t / 0.3) : t < 0.7 ? 1 : 1 - smooth((t - 0.7) / 0.3);
      const extend = t < 0.3 ? 0 : t < 0.5 ? smooth((t - 0.3) / 0.2) : t < 0.7 ? 1 - smooth((t - 0.5) / 0.2) : 0;
      p.hipX[0] = -0.18 - 1.35 * chamber - 0.2 * extend;
      p.kneeX[0] = 0.35 + 1.45 * chamber - 1.65 * extend;
      p.kneeX[1] = 0.2;
      p.spineX = 0.13 - 0.35 * extend;
      p.spineY = 0.3 - 0.2 * chamber;
      break;
    }
    case "sprawl": {
      // Stance, drop hands to the floor and shoot the legs back so the hips sink, hold, return to stance.
      const stand = zero();
      mmaStance(stand, 0);
      stand.hipY = groundHip(stand);
      const down = zero();
      const pitch = Math.PI / 2 - 0.32;
      down.floor = 1; down.pitch = pitch;
      down.shoulderX = [-pitch, -pitch]; down.elbowX = [-0.1, -0.1]; down.shoulderZ = [0.2, 0.2];
      down.hipX = [0.18, 0.18]; down.hipZ2 = [0.16, 0.16]; down.spineX = -0.25;
      const k = t < 0.2 ? 0 : t < 0.4 ? smooth((t - 0.2) / 0.2) : t < 0.6 ? 1 : t < 0.85 ? 1 - smooth((t - 0.6) / 0.25) : 0;
      const out = blendPose(stand, down, k);
      out.floor = k > 0.02 ? 1 : 0;
      return out;
    }
    case "hipEscape": {
      // On the back, knees bent; push off one foot, turn and shift the hips, alternating sides.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const k = wave((t * 2) % 1);
      p.floor = 1; p.yaw = Math.PI / 2; p.pitch = -Math.PI / 2;
      p.hipX = [-1.0, -1.0]; p.kneeX = [1.9, 1.9];
      p.hipX[side] = -1.0 + 0.7 * k; p.kneeX[side] = 1.9 - 1.3 * k;
      p.hipX[other] = -1.0 - 0.15 * k;
      p.spineY = (side === 0 ? 0.6 : -0.6) * k;
      p.shoulderX = [-1.2, -1.2]; p.elbowX = [-1.8, -1.8]; p.shoulderZ = [0.4, 0.4];
      return p;
    }
    case "grapplingStance": {
      grapplingStance(p, s1); // hands fight in front while the stance stays low
      break;
    }
    case "penetrationStep": {
      // Lower the hips, drive the lead foot deep and drop the back knee towards the mat, then recover.
      const k = t < 0.15 ? 0 : t < 0.45 ? smooth((t - 0.15) / 0.3) : t < 0.6 ? 1 : t < 0.9 ? 1 - smooth((t - 0.6) / 0.3) : 0;
      grapplingStance(p, 0);
      p.hipX[0] -= 0.55 * k; p.kneeX[0] += 0.35 * k;          // lead leg steps deep
      p.hipX[1] += 0.65 * k; p.kneeX[1] += 0.75 * k;          // back knee drops towards the mat
      p.spineX -= 0.05 * k;
      p.shoulderX = [-1.05 - 0.35 * k, -1.05 - 0.35 * k];
      p.elbowX = [-1.45 + 0.55 * k, -1.45 + 0.55 * k];
      p.hipZ += 0.3 * k;
      break;
    }
    case "bridgeRoll": {
      // Glute bridge, then turn the hips and chest over one shoulder (upa), alternating sides.
      const side = t < 0.5 ? 1 : -1;
      const k = wave((t * 2) % 1), top = 0.42, start = 0.95;
      p.floor = 1; p.yaw = Math.PI / 2;
      p.pitch = -Math.PI / 2 - top * k;
      p.hipX = [-start * (1 - k), -start * (1 - k)];
      p.kneeX = [Math.PI / 2 + start * (1 - k) + top * k, Math.PI / 2 + start * (1 - k) + top * k];
      p.spineY = 0.75 * side * k;
      p.shoulderX = [-1.2 - 0.6 * k, -1.2 - 0.6 * k];
      p.shoulderZ = [0.3, 0.3];
      p.elbowX = [-1.5 + 0.9 * k, -1.5 + 0.9 * k];
      return p;
    }
    case "technicalStandup": {
      // Seated base, post a hand behind, lift the hips, swing the leg back, stand into stance, then sit back down.
      const sit = zero();
      sit.floor = 1; sit.pitch = -0.35; sit.yaw = Math.PI / 2;
      sit.hipX = [-1.25, -1.45]; sit.kneeX = [1.9, 1.2]; sit.hipZ2 = [0.25, 0.12];
      sit.shoulderX = [-1.0, 0.75]; sit.elbowX = [-1.6, -0.05]; sit.shoulderZ = [0.25, 0.35];
      const lift = zero();
      lift.floor = 1; lift.pitch = -0.75; lift.yaw = Math.PI / 2;
      lift.hipX = [-0.7, 0.35]; lift.kneeX = [1.6, 1.4]; lift.hipZ2 = [0.2, 0.1];
      lift.shoulderX = [-1.1, 0.95]; lift.elbowX = [-1.6, 0]; lift.shoulderZ = [0.25, 0.35];
      const stand = zero();
      grapplingStance(stand, 0);
      stand.hipY = groundHip(stand);
      stand.yaw = Math.PI / 2;
      let out: Pose;
      if (t < 0.2) out = sit;
      else if (t < 0.4) out = blendPose(sit, lift, smooth((t - 0.2) / 0.2));
      else if (t < 0.6) out = blendPose(lift, stand, smooth((t - 0.4) / 0.2));
      else if (t < 0.75) out = stand;
      else out = blendPose(stand, sit, smooth((t - 0.75) / 0.25));
      out.floor = 1;
      return out;
    }
    case "sitOut": {
      // Hands-and-knees base; thread one leg through under the chest and turn, alternating sides.
      // The threaded leg stays low (pointing forward under the body) so the base stays on the mat.
      const side = t < 0.5 ? 0 : 1;
      const k = wave((t * 2) % 1);
      p.floor = 1; p.yaw = Math.PI / 2; p.pitch = Math.PI / 2 - 0.15 * k;
      p.hipX = [-Math.PI / 2, -Math.PI / 2];
      p.kneeX = [Math.PI / 2, Math.PI / 2];
      p.hipX[side] = -Math.PI / 2 - 1.15 * k; p.kneeX[side] = Math.PI / 2 - 1.3 * k; p.hipZ2[side] = 0.04 - 0.4 * k;
      p.spineY = (side === 0 ? -0.6 : 0.6) * k;
      p.shoulderX = [-Math.PI / 2 - 0.05, -Math.PI / 2 - 0.05];
      p.shoulderX[side] = -Math.PI / 2 - 0.05 + 0.45 * k; // the hand on the threading side lifts a little
      p.elbowX = [0, 0];
      p.elbowX[side] = -0.6 * k;
      return p;
    }
    case "calfRaise": {
      // Rise onto the balls of the feet and lower slowly; hands on hips.
      p.shoulderZ = [0.55, 0.55]; p.shoulderX = [0.25, 0.25]; p.elbowX = [-1.9, -1.9];
      p.chest = 1 + 0.015 * w;
      break;
    }
    case "highKnees":
    case "buttKicks": {
      const l = Math.max(0, s1), r = Math.max(0, -s1);
      if (move === "highKnees") {
        p.hipX = [-1.6 * l, -1.6 * r]; p.kneeX = [1.8 * l + 0.1, 1.8 * r + 0.1];
      } else {
        p.hipX = [-0.25 * l + 0.1 * r, -0.25 * r + 0.1 * l]; p.kneeX = [2.3 * l + 0.1, 2.3 * r + 0.1];
      }
      p.shoulderX = [0.9 * s1, -0.9 * s1]; p.elbowX = [-1.5, -1.5];
      p.spineX = 0.05;
      break;
    }
    case "sumoSquat": {
      // Wide stance, toes out, chest up, hands together in front of the chest.
      const d = w, a = 1.15 * d, b = 0.75 * d;
      p.hipZ2 = [0.42, 0.42];
      p.hipX = [-a, -a]; p.kneeX = [a + b, a + b];
      p.spineX = 0.2 * d;
      p.shoulderX = [-0.95, -0.95]; p.shoulderZ = [0.15, 0.15]; p.elbowX = [-1.9, -1.9];
      p.hipZ = -(THIGH * Math.sin(a) - SHIN * Math.sin(b)) * 0.6;
      break;
    }
    case "sideLunge": {
      // Step out and sit into one hip with the other leg straight, alternating sides.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const d = wave((t * 2) % 1);
      p.hipZ2[side] = 0.04 + 0.32 * d; p.hipX[side] = -1.05 * d; p.kneeX[side] = 1.45 * d;
      p.hipZ2[other] = 0.04 + 0.5 * d; p.kneeX[other] = 0.02;
      p.spineX = 0.45 * d;
      p.shiftX = (side === 0 ? 0.22 : -0.22) * d;
      p.shoulderX = [-1.1 * d, -1.1 * d]; p.elbowX = [-1.6 * d - 0.15, -1.6 * d - 0.15]; p.shoulderZ = [0.15, 0.15];
      p.hipZ = -0.1 * d;
      break;
    }
    case "hipHinge": {
      // Hips push back with a long, flat back; hands slide down the thighs; soft knees.
      const d = w;
      p.spineX = 1.05 * d;
      p.hipX = [0.12 * d, 0.12 * d]; p.kneeX = [0.2 + 0.15 * d, 0.2 + 0.15 * d];
      p.shoulderX = [-0.95 * d, -0.95 * d]; p.elbowX = [-0.1, -0.1];
      p.hipZ = -0.14 * d;
      break;
    }
    case "quadStretch": {
      // Standing quad stretch: heel held to the glute, knees together, the other arm out for balance. Switches sides.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const k = smooth(Math.min(1, ((t * 2) % 1) * 5)) * (1 - smooth((((t * 2) % 1) - 0.85) / 0.15));
      p.hipX[side] = 0.15 * k; p.kneeX[side] = 2.35 * k;
      p.shoulderX[side] = 0.75 * k; p.elbowX[side] = -0.5 * k; p.shoulderZ[side] = 0.15;
      p.shoulderZ[other] = 0.12 + 0.75 * k; p.elbowX[other] = -0.15;
      p.kneeX[other] = 0.06;
      break;
    }
    case "skaterStep": {
      // Bound side to side, landing on one leg with the other sweeping behind; arms swing across.
      const side = s1 > 0 ? 0 : 1, other = side === 0 ? 1 : 0;
      const land = Math.abs(s1);
      crouch(p, 0.35 * land);
      p.hipX[other] = 0.55 * land; p.kneeX[other] = 1.1 * land; p.hipZ2[other] = 0.04 - 0.25 * land;
      p.spineX += 0.25 * land;
      p.shiftX = 0.42 * Math.sin(TAU * t - Math.PI / 2) * -1;
      p.shoulderX = [side === 0 ? 0.6 * land : -1.0 * land, side === 0 ? -1.0 * land : 0.6 * land];
      p.elbowX = [-0.4, -0.4];
      break;
    }
    case "southpawGuard": {
      guard(p);
      // Mirror the orthodox guard: right side leads.
      p.spineY = -0.3; p.hipX = [0.18, -0.18];
      p.shoulderX = [-0.95, -0.85]; p.elbowX = [-2.3, -2.2];
      crouch(p, 0.12 + 0.05 * Math.abs(s1));
      break;
    }
    case "birdDog": {
      // Hands and knees; reach one arm forward and the opposite leg back, alternating.
      quadruped(p);
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const k = wave((t * 2) % 1);
      p.shoulderX[side] = -Math.PI / 2 - 0.05 - 1.45 * k;
      p.hipX[other] = -Math.PI / 2 + 1.55 * k; p.kneeX[other] = Math.PI / 2 - 1.5 * k;
      return p;
    }
    case "deadBug": {
      // On the back, arms to the ceiling and knees over hips; lower the opposite arm and leg, alternating.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const k = wave((t * 2) % 1);
      p.floor = 1; p.yaw = Math.PI / 2; p.pitch = -Math.PI / 2;
      p.hipX = [-Math.PI / 2, -Math.PI / 2]; p.kneeX = [Math.PI / 2, Math.PI / 2];
      p.shoulderX = [-Math.PI / 2, -Math.PI / 2]; p.elbowX = [-0.05, -0.05]; p.shoulderZ = [0.1, 0.1];
      p.shoulderX[side] = -Math.PI / 2 - 1.25 * k;
      p.hipX[other] = -Math.PI / 2 + 1.25 * k; p.kneeX[other] = Math.PI / 2 - 1.4 * k;
      return p;
    }
    case "singleLegBridge": {
      // Glute bridge on one foot; the other leg stays extended in line with its thigh.
      const k = w, top = 0.42, start = 0.95;
      p.floor = 1; p.yaw = Math.PI / 2;
      p.pitch = -Math.PI / 2 - top * k;
      const thigh = -start * (1 - k), knee = Math.PI / 2 + start * (1 - k) + top * k;
      p.hipX = [thigh, thigh - 0.15]; p.kneeX = [knee, 0.1];
      p.shoulderX = [0.15, 0.15]; p.shoulderZ = [0.25, 0.25]; p.elbowX = [0, 0];
      return p;
    }
    case "mountainClimber": {
      highPlank(p);
      const l = Math.max(0, s1), r = Math.max(0, -s1);
      p.hipX = [-1.35 * l, -1.35 * r]; p.kneeX = [1.7 * l, 1.7 * r];
      return p;
    }
    case "shoulderTaps": {
      // High plank, feet a little wider; one hand taps the opposite shoulder, alternating.
      const pitch = highPlank(p);
      p.hipZ2 = [0.18, 0.18];
      const side = t < 0.5 ? 0 : 1;
      const k = wave((t * 2) % 1);
      p.shoulderX[side] = p.shoulderX[side] * (1 - k) + (-pitch - 0.5) * k;
      p.elbowX[side] = p.elbowX[side] * (1 - k) - 2.2 * k;
      p.shoulderZ[side] = 0.15 - 0.55 * k;
      p.spineY = (side === 0 ? -0.12 : 0.12) * k;
      return p;
    }
    case "burpee": {
      // Squat with hands down, feet back to a plank, feet in, then stand and reach up (side-on).
      const stand = zero(); stand.yaw = Math.PI / 2; stand.hipY = groundHip(stand);
      const reach = zero(); reach.yaw = Math.PI / 2; reach.shoulderX = [-2.9, -2.9]; reach.elbowX = [-0.1, -0.1];
      reach.hipY = groundHip(reach) + 0.12;
      const squat = zero(); squat.yaw = Math.PI / 2;
      crouch(squat, 1); squat.spineX += 0.45; squat.shoulderX = [-1.6, -1.6]; squat.elbowX = [-0.1, -0.1];
      squat.hipY = groundHip(squat);
      const plank = zero(); highPlank(plank);
      let out: Pose, fl = 0;
      if (t < 0.15) out = blendPose(stand, squat, smooth(t / 0.15));
      else if (t < 0.3) { out = blendPose(squat, plank, smooth((t - 0.15) / 0.15)); fl = 1; }
      else if (t < 0.45) { out = plank; fl = 1; }
      else if (t < 0.6) { out = blendPose(plank, squat, smooth((t - 0.45) / 0.15)); fl = 1; }
      else if (t < 0.75) out = blendPose(squat, reach, smooth((t - 0.6) / 0.15));
      else if (t < 0.85) out = reach;
      else out = blendPose(reach, stand, smooth((t - 0.85) / 0.15));
      out.floor = fl;
      return out;
    }
    case "walkingLunge": {
      // Side-on: alternating lunges that travel across the stage.
      p.yaw = Math.PI / 2;
      const half = t < 0.5, d = wave((t * 2) % 1);
      const f = half ? 0 : 1, bk = half ? 1 : 0;
      p.hipX[f] = -1.25 * d; p.kneeX[f] = 1.25 * d;
      p.hipX[bk] = 0.25 * d; p.kneeX[bk] = 1.2 * d;
      p.shoulderX = [half ? 0.4 * d : -0.4 * d, half ? -0.4 * d : 0.4 * d]; p.elbowX = [-1.2, -1.2];
      p.shiftX = -0.45 + 0.9 * t;
      break;
    }
    case "jockeyStance": {
      // Football defending: low, side-on and staggered, edging backwards with arms out.
      crouch(p, 0.45);
      p.hipX[0] -= 0.3; p.hipX[1] += 0.3;
      p.spineY = 0.5; p.hipZ2 = [0.16, 0.16];
      p.shoulderX = [-0.3, -0.3]; p.shoulderZ = [0.75, 0.75]; p.elbowX = [-0.5, -0.5];
      p.hipZ += -0.1 * Math.sin(TAU * t);
      p.shiftX = 0.06 * Math.sin(TAU * t * 2);
      break;
    }
    case "standingStart": {
      // Staggered standing start, lean from the ankles, then drive out for a few strides.
      p.yaw = Math.PI / 2;
      if (t < 0.4) {
        p.spineX = 0.5; p.hipX = [-0.55, 0.3]; p.kneeX = [0.75, 0.35];
        p.shoulderX = [0.6, -0.9]; p.elbowX = [-1.5, -1.5];
        p.shiftX = -0.3;
      } else {
        const k = (t - 0.4) / 0.6, s = Math.sin(TAU * k * 3);
        const l = Math.max(0, s), r = Math.max(0, -s);
        p.spineX = 0.5 - 0.3 * smooth(k * 2);
        p.hipX = [-1.3 * l + 0.35 * r, -1.3 * r + 0.35 * l]; p.kneeX = [1.6 * l + 0.35, 1.6 * r + 0.35];
        p.shoulderX = [1.0 * s, -1.0 * s]; p.elbowX = [-1.6, -1.6];
        p.shiftX = -0.3 + 0.75 * smooth(k);
      }
      break;
    }
    case "decelerate": {
      // Jog, shorten into choppy steps, then sink into a balanced athletic stance.
      if (t < 0.7) {
        const fast = t > 0.45, s = Math.sin(TAU * t * (fast ? 14 : 6));
        const l = Math.max(0, s), r = Math.max(0, -s), lift = fast ? 0.45 : 0.95;
        p.hipX = [-lift * l, -lift * r]; p.kneeX = [(lift + 0.4) * l, (lift + 0.4) * r];
        p.shoulderX = [0.7 * s, -0.7 * s]; p.elbowX = [-1.5, -1.5];
        p.spineX = fast ? 0.1 : 0.22;
        if (fast) crouch(p, 0.35 * smooth((t - 0.45) / 0.25));
        p.hipZ += fast ? 0 : 0.2 * Math.sin(Math.PI * t / 0.45);
      } else {
        crouch(p, 0.45);
        p.hipZ2 = [0.16, 0.16];
        p.shoulderX = [-0.5, -0.5]; p.shoulderZ = [0.4, 0.4]; p.elbowX = [-1.2, -1.2];
      }
      break;
    }
    case "kickSwing": {
      // Plant, swing the kicking leg back, then through slowly with the opposite arm forward.
      const back = t < 0.35 ? smooth(t / 0.35) : t < 0.5 ? 1 - smooth((t - 0.35) / 0.15) : 0;
      const thru = t < 0.35 ? 0 : t < 0.55 ? smooth((t - 0.35) / 0.2) : t < 0.85 ? 1 - smooth((t - 0.55) / 0.3) : 0;
      p.hipX[0] = 0.65 * back - 1.25 * thru; p.kneeX[0] = 1.3 * back + 0.25 * thru;
      p.kneeX[1] = 0.25;
      p.shoulderX = [0.3 * thru, -0.8 * thru]; p.shoulderZ = [0.5, 0.6]; p.elbowX = [-0.5, -0.5];
      p.spineX = 0.1 - 0.15 * thru;
      break;
    }
    case "sideFootPass": {
      // Open the hips, draw the passing leg back, then sweep it through low with the inside of the foot.
      p.spineY = -0.25;
      const back = t < 0.35 ? smooth(t / 0.35) : t < 0.5 ? 1 - smooth((t - 0.35) / 0.15) : 0;
      const thru = t < 0.35 ? 0 : t < 0.55 ? smooth((t - 0.35) / 0.2) : t < 0.8 ? 1 - smooth((t - 0.55) / 0.25) : 0;
      p.hipZ2[0] = 0.1 + 0.3 * (back + thru);
      p.hipX[0] = 0.35 * back - 0.6 * thru; p.kneeX[0] = 0.7 * back + 0.35 * thru;
      p.kneeX[1] = 0.3;
      p.shoulderZ = [0.7, 0.7]; p.elbowX = [-0.4, -0.4];
      break;
    }
    case "cutStep": {
      // Run in place, plant wide on one foot, then push off hard the other way.
      if (t < 0.4) {
        const s = Math.sin(TAU * t * 7), l = Math.max(0, s), r = Math.max(0, -s);
        p.hipX = [-0.9 * l, -0.9 * r]; p.kneeX = [1.3 * l, 1.3 * r];
        p.shoulderX = [0.7 * s, -0.7 * s]; p.elbowX = [-1.5, -1.5]; p.spineX = 0.2;
      } else {
        const plant = t < 0.55 ? smooth((t - 0.4) / 0.15) : 1 - smooth((t - 0.55) / 0.3);
        const push = t < 0.55 ? 0 : smooth((t - 0.55) / 0.2);
        crouch(p, 0.45 * plant + 0.1);
        p.hipZ2 = [0.04 + 0.4 * plant, 0.04 + 0.1 * plant];
        p.spineY = 0.4 * plant - 0.3 * push;
        p.shoulderX = [-0.6 * plant, 0.5 * plant]; p.elbowX = [-1.4, -1.4];
        p.shiftX = 0.18 * plant - 0.45 * push * (1 - smooth((t - 0.8) / 0.2));
        p.hipX[1] -= 0.6 * push * (1 - push);
      }
      break;
    }
    case "goalkeeperShuffle": {
      crouch(p, 0.48);
      p.shoulderX = [-0.5, -0.5]; p.shoulderZ = [0.95, 0.95]; p.elbowX = [-0.7, -0.7];
      p.shiftX = 0.4 * Math.sin(TAU * t);
      const step = Math.abs(Math.cos(TAU * t * 2));
      p.hipZ2 = [0.12 + 0.14 * step, 0.12 + 0.14 * step];
      break;
    }
    case "jumpLoad": {
      // Swing the arms back as the hips load, pause, then drive the arms up onto the toes (no jump).
      const load = t < 0.35 ? smooth(t / 0.35) : t < 0.55 ? 1 : 1 - smooth((t - 0.55) / 0.15);
      const rise = t < 0.55 ? 0 : t < 0.7 ? smooth((t - 0.55) / 0.15) : 1 - smooth((t - 0.75) / 0.25);
      crouch(p, 0.55 * load);
      p.shoulderX = [0.9 * load - 2.6 * rise, 0.9 * load - 2.6 * rise]; p.elbowX = [-0.15, -0.15];
      break;
    }
    case "reboundReach": {
      // Wide base, hands up ready, load and jump to reach high with both hands, land wide.
      p.hipZ2 = [0.2, 0.2];
      const load = t < 0.3 ? smooth(t / 0.3) : t < 0.4 ? 1 - smooth((t - 0.3) / 0.1) : t > 0.65 ? 0.6 * smooth((t - 0.65) / 0.15) * (1 - smooth((t - 0.85) / 0.15)) : 0;
      const air = t > 0.38 && t < 0.65 ? Math.sin(Math.PI * (t - 0.38) / 0.27) : 0;
      crouch(p, 0.45 * load);
      p.shoulderX = [-1.6 - 1.3 * air, -1.6 - 1.3 * air]; p.elbowX = [-1.4 + 1.3 * air, -1.4 + 1.3 * air]; p.shoulderZ = [0.3, 0.3];
      p.hipY = groundHip(p) + 0.2 * air;
      return p;
    }
    case "landing": {
      // A small hop, then a soft landing that absorbs into a balanced squat.
      const air = t < 0.25 ? Math.sin(Math.PI * t / 0.25) : 0;
      const absorb = t < 0.25 ? 0 : t < 0.4 ? smooth((t - 0.25) / 0.15) : t < 0.65 ? 1 : 1 - smooth((t - 0.65) / 0.3);
      crouch(p, 0.7 * absorb);
      p.hipZ2 = [0.1, 0.1];
      p.shoulderX = [-2.4 * air - 1.0 * absorb, -2.4 * air - 1.0 * absorb]; p.elbowX = [-0.3, -0.3];
      p.hipY = groundHip(p) + 0.16 * air;
      return p;
    }
    case "pivot": {
      // Triple threat, turning on the planted lead foot while the free foot steps around.
      crouch(p, 0.42);
      p.shoulderX = [-0.75, -0.75]; p.shoulderZ = [0.15, 0.15]; p.elbowX = [-1.5, -1.5];
      p.yaw = 0.9 * Math.sin(TAU * t);
      const step = Math.abs(Math.sin(TAU * t * 2));
      p.hipX[1] += -0.35 * step; p.kneeX[1] += 0.35 * step;
      p.shiftX = -0.12 * Math.sin(TAU * t);
      break;
    }
    case "shootingPrep": {
      // Dip the knees with the ball set at the forehead, then rise and extend the shooting arm.
      const dip = t < 0.35 ? smooth(t / 0.35) : t < 0.5 ? 1 - smooth((t - 0.35) / 0.15) : 0;
      const rel = t < 0.4 ? 0 : t < 0.55 ? smooth((t - 0.4) / 0.15) : t < 0.75 ? 1 : 1 - smooth((t - 0.75) / 0.25);
      crouch(p, 0.12 + 0.35 * dip);
      p.shoulderX = [-1.7 - 0.3 * rel, -2.0 - 0.7 * rel]; p.shoulderZ = [0.35, 0.05];
      p.elbowX = [-1.6, -2.1 + 1.95 * rel];
      if (rel > 0) p.hipY = groundHip(p) + 0.04 * rel;
      if (rel > 0) return p;
      break;
    }
    case "overheadPass": {
      // Ball overhead with both hands behind the head, step in and extend both arms forward.
      const set = t < 0.35 ? smooth(t / 0.35) : 1;
      const pass = t < 0.4 ? 0 : t < 0.55 ? smooth((t - 0.4) / 0.15) : t < 0.75 ? 1 : 1 - smooth((t - 0.75) / 0.25);
      const back = t > 0.75 ? 1 - smooth((t - 0.75) / 0.25) : 1;
      p.shoulderX = [(-2.9 * set) * back + 1.2 * pass, (-2.9 * set) * back + 1.2 * pass];
      p.elbowX = [-1.6 * set * (1 - pass) - 0.05, -1.6 * set * (1 - pass) - 0.05];
      p.hipX[0] = -0.5 * pass; p.kneeX[0] = 0.35 * pass; p.hipX[1] = 0.25 * pass; p.kneeX[1] = 0.15 * pass;
      p.spineX = 0.2 * pass;
      break;
    }
    case "closeOut": {
      // Run a few steps forward, chop the feet to arrive balanced, one hand high to contest.
      if (t < 0.35) {
        const s = Math.sin(TAU * t * 6), l = Math.max(0, s), r = Math.max(0, -s);
        p.hipX = [-1.0 * l + 0.3 * r, -1.0 * r + 0.3 * l]; p.kneeX = [1.4 * l + 0.3, 1.4 * r + 0.3];
        p.shoulderX = [0.8 * s, -0.8 * s]; p.elbowX = [-1.5, -1.5]; p.spineX = 0.3;
        p.hipZ = 0.35 * smooth(t / 0.35) - 0.2;
      } else {
        const chop = t < 0.55 ? Math.abs(Math.sin(TAU * t * 12)) : 0;
        crouch(p, 0.45);
        p.hipX[0] -= 0.25 * chop; p.kneeX[0] += 0.3 * chop;
        p.hipZ2 = [0.18, 0.18];
        const up = smooth((t - 0.45) / 0.15);
        p.shoulderX = [-0.4 - 2.4 * up, -0.35]; p.shoulderZ = [0.3, 1.0]; p.elbowX = [-0.3, -0.4];
        p.hipZ += 0.15 - 0.35 * smooth((t - 0.8) / 0.2);
      }
      break;
    }
    case "directionDrill": {
      // Shuffle one way, stop and balance on one leg, shuffle back, balance on the other.
      const q = Math.floor(t * 4), k = (t * 4) % 1;
      if (q === 0 || q === 2) {
        const dir = q === 0 ? 1 : -1;
        crouch(p, 0.4);
        p.shoulderZ = [0.7, 0.7]; p.elbowX = [-0.5, -0.5];
        p.shiftX = dir * (-0.3 + 0.6 * smooth(k));
        const step = Math.abs(Math.cos(TAU * k * 2));
        p.hipZ2 = [0.12 + 0.12 * step, 0.12 + 0.12 * step];
      } else {
        const lift = q === 1 ? 1 : 0, stand = lift === 1 ? 0 : 1;
        const h = smooth(Math.min(1, k * 4)) * (1 - smooth((k - 0.8) / 0.2));
        p.hipX[lift] = -1.2 * h; p.kneeX[lift] = 1.4 * h; p.kneeX[stand] = 0.12;
        p.shoulderZ = [0.5 + 0.2 * h, 0.5 + 0.2 * h]; p.elbowX = [-0.3, -0.3];
        p.shiftX = q === 1 ? 0.3 : -0.3;
      }
      break;
    }
    case "boxingInOut": {
      // Step in with the lead foot and follow; step out with the back foot and follow.
      guard(p);
      crouch(p, 0.14);
      p.hipZ += 0.22 * Math.sin(TAU * t);
      const step = Math.abs(Math.sin(TAU * t * 2));
      p.hipX[0] -= 0.12 * step; p.hipX[1] += 0.12 * step;
      break;
    }
    case "boxingSideStep": {
      // Step to the side with the near foot, then bring the other foot back to stance width.
      guard(p);
      crouch(p, 0.14);
      p.shiftX = 0.3 * Math.sin(TAU * t);
      const step = Math.abs(Math.cos(TAU * t * 2));
      p.hipZ2 = [0.06 + 0.12 * step, 0.06 + 0.12 * step];
      break;
    }
    case "guardRecovery": {
      // Extend the lead hand and snap it straight back to the guard; drop both hands and bring them back up.
      guard(p);
      crouch(p, 0.12);
      if (t < 0.5) {
        const k = wave(t * 2);
        p.shoulderX[0] = -0.85 - 0.7 * k; p.elbowX[0] = -2.2 + 2.1 * k; p.shoulderZ[0] = 0.3 - 0.15 * k;
      } else {
        const k = wave((t - 0.5) * 2);
        p.shoulderX = [-0.85 + 0.6 * k, -0.95 + 0.6 * k]; p.elbowX = [-2.2 + 1.0 * k, -2.3 + 1.0 * k];
      }
      break;
    }
    case "maBalance": {
      // Ready stance, slow knee lift and hold, step down into a front stance, return. Alternates legs.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0, k = (t * 2) % 1;
      p.hipZ2 = [0.12, 0.12];
      p.shoulderX = [0.1, 0.1]; p.shoulderZ = [0.4, 0.4]; p.elbowX = [-1.5, -1.5];
      const lift = k < 0.4 ? smooth(k / 0.15) : k < 0.55 ? 1 - smooth((k - 0.4) / 0.15) : 0;
      const front = k < 0.45 ? 0 : k < 0.6 ? smooth((k - 0.45) / 0.15) : k < 0.8 ? 1 : 1 - smooth((k - 0.8) / 0.2);
      p.hipX[side] = -1.45 * lift - 0.65 * front; p.kneeX[side] = 1.7 * lift + 0.65 * front;
      p.hipX[other] = 0.4 * front; p.kneeX[other] = 0.1;
      p.shoulderX[side] = 0.1 - 1.3 * front; p.elbowX[side] = -1.5 + 1.3 * front;
      p.hipZ = 0.12 * front;
      break;
    }
    case "hipCircles": {
      // One hand steadying on a wall, draw slow circles with the knee to open the hip. Alternates legs.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const a = TAU * ((t * 2) % 1);
      p.hipX[side] = -0.85 - 0.45 * Math.cos(a); p.kneeX[side] = 1.5;
      p.hipZ2[side] = 0.04 + 0.45 * (1 + Math.sin(a)) / 2;
      p.kneeX[other] = 0.08;
      p.shoulderZ[other] = 1.35; p.elbowX[other] = -0.25;
      p.shoulderZ[side] = 0.5; p.elbowX[side] = -1.7; p.shoulderX[side] = 0.2;
      break;
    }
    case "ankleRocks": {
      // Split stance facing a wall: rock the front knee forward over the toes, heel down.
      p.hipX = [-0.35, 0.35];
      const k = w;
      p.kneeX = [0.35 + 0.6 * k, 0.1];
      p.hipZ = 0.12 * k;
      p.spineX = 0.1;
      p.shoulderX = [-1.4, -1.4]; p.elbowX = [-0.7 - 0.3 * k, -0.7 - 0.3 * k];
      break;
    }
    case "openBook": {
      // Hands and knees, one hand behind the head; rotate that elbow up to the ceiling, then back. Alternates.
      quadruped(p);
      const side = t < 0.5 ? 0 : 1;
      const k = wave((t * 2) % 1);
      p.shoulderX[side] = -0.4; p.elbowX[side] = -2.4; p.shoulderZ[side] = 0.4 + 1.0 * k;
      p.spineY = (side === 0 ? 1 : -1) * 0.95 * k;
      return p;
    }
    case "aSkip": {
      // A-skip: drive the knee up with a skip, opposite arm swinging high, light bouncy rhythm.
      const l = Math.max(0, s1), r = Math.max(0, -s1);
      p.hipX = [-1.5 * l, -1.5 * r]; p.kneeX = [1.75 * l + 0.05, 1.75 * r + 0.05];
      p.shoulderX = [1.1 * s1, -1.1 * s1]; p.elbowX = [-1.6, -1.6];
      p.spineX = 0.05;
      break;
    }
    case "repeatedSprint": {
      // A short, fast sprint effort on the spot, then a walking recovery.
      if (t < 0.45) {
        const s = Math.sin(TAU * t * 9), l = Math.max(0, s), r = Math.max(0, -s);
        p.hipX = [-1.3 * l + 0.3 * r, -1.3 * r + 0.3 * l]; p.kneeX = [1.6 * l + 0.4, 1.6 * r + 0.4];
        p.shoulderX = [1.0 * s, -1.0 * s]; p.elbowX = [-1.6, -1.6]; p.spineX = 0.3;
      } else {
        const s = Math.sin(TAU * t * 3), l = Math.max(0, s), r = Math.max(0, -s);
        p.hipX = [-0.35 * l, -0.35 * r]; p.kneeX = [0.45 * l, 0.45 * r];
        p.shoulderZ = [0.55, 0.55]; p.shoulderX = [0.25, 0.25]; p.elbowX = [-1.9, -1.9];
        p.chest = 1 + 0.03 * Math.abs(Math.sin(TAU * t * 2));
      }
      break;
    }
    case "reactionShuffle": {
      // Ready stance, then an explosive move left, right, forward and back, returning each time.
      crouch(p, 0.38);
      p.hipZ2 = [0.13, 0.13];
      p.shoulderX = [-0.55, -0.55]; p.shoulderZ = [0.3, 0.3]; p.elbowX = [-1.3, -1.3];
      const q = Math.floor(t * 4), x = (t * 4) % 1;
      const k = x < 0.35 ? 0 : x < 0.5 ? smooth((x - 0.35) / 0.15) : x < 0.65 ? 1 : 1 - smooth((x - 0.65) / 0.35);
      if (q === 0) { p.shiftX = 0.35 * k; p.hipZ2[0] += 0.25 * k; }
      if (q === 1) { p.shiftX = -0.35 * k; p.hipZ2[1] += 0.25 * k; }
      if (q === 2) { p.hipZ += 0.3 * k; p.hipX[0] -= 0.6 * k; p.kneeX[0] += 0.3 * k; p.spineX += 0.15 * k; }
      if (q === 3) { p.hipZ -= 0.3 * k; p.hipX[1] += 0.45 * k; p.kneeX[1] += 0.2 * k; }
      break;
    }
    case "backpedal": {
      // Run forward, stop, then backpedal under control with short steps and hips low.
      const fwd = t < 0.5, s = Math.sin(TAU * t * 8), l = Math.max(0, s), r = Math.max(0, -s);
      if (fwd) {
        p.hipX = [-1.0 * l + 0.3 * r, -1.0 * r + 0.3 * l]; p.kneeX = [1.3 * l + 0.3, 1.3 * r + 0.3];
        p.shoulderX = [0.8 * s, -0.8 * s]; p.elbowX = [-1.5, -1.5]; p.spineX = 0.25;
        p.hipZ = -0.25 + 0.5 * smooth(t / 0.5);
      } else {
        crouch(p, 0.3);
        p.hipX[0] += -0.4 * l; p.hipX[1] += -0.4 * r; p.kneeX[0] += 0.5 * l; p.kneeX[1] += 0.5 * r;
        p.shoulderX = [0.5 * s, -0.5 * s]; p.elbowX = [-1.4, -1.4];
        p.hipZ += 0.25 - 0.5 * smooth((t - 0.5) / 0.5);
      }
      break;
    }
    case "multiFootwork": {
      // Quick feet around a small square: forward, across, back and across again.
      const s = Math.sin(TAU * t * 16), l = Math.max(0, s), r = Math.max(0, -s);
      crouch(p, 0.25);
      p.hipX[0] += -0.5 * l; p.hipX[1] += -0.5 * r; p.kneeX[0] += 0.7 * l; p.kneeX[1] += 0.7 * r;
      p.shoulderX = [0.5 * s, -0.5 * s]; p.elbowX = [-1.4, -1.4];
      const C = [[-0.2, -0.15], [0.2, -0.15], [0.2, 0.15], [-0.2, 0.15]];
      const q = Math.floor(t * 4), k = smooth((t * 4) % 1), a = C[q], b = C[(q + 1) % 4];
      p.shiftX = a[0] + (b[0] - a[0]) * k; p.hipZ += a[1] + (b[1] - a[1]) * k;
      break;
    }
    case "bodyPosition": {
      // Low and wide, arms out, turning and shifting to hold position against an imaginary opponent.
      crouch(p, 0.45);
      p.hipZ2 = [0.2, 0.2];
      p.shoulderX = [-0.4, -0.4]; p.shoulderZ = [1.1, 1.1]; p.elbowX = [-0.4, -0.4];
      p.yaw = 0.6 * Math.sin(TAU * t);
      p.shiftX = 0.22 * Math.sin(TAU * t + Math.PI / 2);
      break;
    }
    case "crossCrawl": {
      // Lift one knee and touch it with the opposite hand, alternating sides.
      const side = t < 0.5 ? 0 : 1, other = side === 0 ? 1 : 0;
      const k = wave((t * 2) % 1);
      p.hipX[side] = -1.3 * k; p.kneeX[side] = 1.5 * k;
      p.shoulderX[other] = -0.75 * k; p.shoulderZ[other] = 0.12 - 0.35 * k; p.elbowX[other] = -0.15 - 1.0 * k;
      p.shoulderX[side] = 0.4 * k;
      p.spineY = (side === 0 ? -0.3 : 0.3) * k; p.spineX = 0.15 * k;
      break;
    }
    case "firstStep": {
      // Still in a ready stance, then an explosive first step and recovery: left, then right.
      const side = t < 0.5 ? 0 : 1, x = (t * 2) % 1, dir = side === 0 ? 1 : -1;
      crouch(p, 0.38 + 0.02 * Math.sin(TAU * x * 2));
      p.hipZ2 = [0.13, 0.13];
      p.shoulderX = [-0.55, -0.55]; p.shoulderZ = [0.3, 0.3]; p.elbowX = [-1.3, -1.3];
      const k = x < 0.45 ? 0 : x < 0.55 ? smooth((x - 0.45) / 0.1) : x < 0.7 ? 1 : 1 - smooth((x - 0.7) / 0.3);
      p.shiftX = dir * 0.38 * k;
      p.hipX[side] -= 0.5 * k; p.kneeX[side] += 0.4 * k; p.hipZ2[side] += 0.2 * k;
      p.spineX += 0.12 * k;
      p.shoulderX[side] = -0.55 + 0.9 * k; p.shoulderX[side === 0 ? 1 : 0] = -0.55 - 0.7 * k;
      break;
    }
    case "enduranceCircuit": {
      // A circuit: squats, then alternating lunges, then high knees.
      const seg = Math.floor(t * 3), local = ((t * 3) % 1) * CYCLE.enduranceCircuit / 3;
      return poseFor(seg === 0 ? "squat" : seg === 1 ? "lunge" : "highKnees", local, seated);
    }
    case "pushup": {
      // High plank to chest-near-floor, side-on to the viewer.
      const h = 0.62 - 0.36 * w;
      const pitch = Math.PI / 2 - Math.asin(Math.min(0.99, (h - FOOT) / (STAND_HIP - FOOT + SHOULDER_FROM_HIP)));
      const arm = armToFloor(h);
      p.floor = 1; p.yaw = Math.PI / 2; p.pitch = pitch;
      p.shoulderX = [-pitch + arm.phi, -pitch + arm.phi];
      p.elbowX = [-arm.bend, -arm.bend];
      p.shoulderZ = [0.15, 0.15];
      p.hipZ2 = [0.05, 0.05];
      return p;
    }
    case "plank": {
      const pitch = Math.PI / 2 - Math.asin(0.3 / (STAND_HIP - FOOT + SHOULDER_FROM_HIP));
      p.floor = 1; p.yaw = Math.PI / 2; p.pitch = pitch;
      p.shoulderX = [-pitch, -pitch];
      p.elbowX = [-Math.PI / 2, -Math.PI / 2];
      p.shoulderZ = [0.1, 0.1];
      p.chest = 1 + 0.015 * w;
      return p;
    }
    case "catCow": {
      p.floor = 1; p.yaw = Math.PI / 2; p.pitch = Math.PI / 2;
      p.hipX = [-Math.PI / 2, -Math.PI / 2];
      p.kneeX = [Math.PI / 2, Math.PI / 2];
      p.shoulderX = [-Math.PI / 2 - 0.05, -Math.PI / 2 - 0.05];
      p.elbowX = [0, 0];
      p.spineX = -0.3 * s1; // round (cat) and arch (cow)
      return p;
    }
    case "gluteBridge": {
      // Lying on the back, feet planted. As the hips lift the torso tilts down towards the shoulders
      // while the knee angle keeps the shins vertical, so the feet stay on the floor.
      const k = w, top = 0.42, start = 0.95;
      p.floor = 1; p.yaw = Math.PI / 2;
      p.pitch = -Math.PI / 2 - top * k;
      p.hipX = [-start * (1 - k), -start * (1 - k)];
      p.kneeX = [Math.PI / 2 + start * (1 - k) + top * k, Math.PI / 2 + start * (1 - k) + top * k];
      p.shoulderX = [0.15, 0.15];
      p.shoulderZ = [0.25, 0.25];
      p.elbowX = [0, 0];
      return p;
    }
  }

  if (!seated) {
    p.hipY = groundHip(p);
    if (move === "jumpingJacks") p.hipY += 0.06 * Math.abs(s1);
    if (move === "calfRaise") p.hipY += 0.07 * w;
    if (move === "highKnees" || move === "buttKicks") p.hipY += 0.04 * Math.abs(Math.sin(TAU * t * 2));
    if (move === "aSkip") p.hipY += 0.07 * Math.abs(Math.sin(TAU * t));
    if (move === "multiFootwork" || move === "repeatedSprint" && t < 0.45) p.hipY += 0.025 * Math.abs(Math.sin(TAU * t * 8));
    if (move === "skaterStep") p.hipY += 0.1 * Math.pow(Math.abs(Math.cos(TAU * t)), 2);
    if (move === "agilityLadder" || move === "boxingFootwork") p.hipY += 0.025 * Math.abs(Math.sin(TAU * t * 2));
  }
  return p;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp2 = (a: Pair, b: Pair, k: number): Pair => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

export function blendPose(a: Pose, b: Pose, k: number): Pose {
  return {
    hipY: lerp(a.hipY, b.hipY, k), hipZ: lerp(a.hipZ, b.hipZ, k), shiftX: lerp(a.shiftX, b.shiftX, k),
    pitch: lerp(a.pitch, b.pitch, k), yaw: lerp(a.yaw, b.yaw, k), floor: lerp(a.floor, b.floor, k),
    spineX: lerp(a.spineX, b.spineX, k), spineY: lerp(a.spineY, b.spineY, k), chest: lerp(a.chest, b.chest, k),
    shoulderX: lerp2(a.shoulderX, b.shoulderX, k), shoulderZ: lerp2(a.shoulderZ, b.shoulderZ, k),
    elbowX: lerp2(a.elbowX, b.elbowX, k), hipX: lerp2(a.hipX, b.hipX, k), hipZ2: lerp2(a.hipZ2, b.hipZ2, k),
    kneeX: lerp2(a.kneeX, b.kneeX, k),
  };
}

// ── Materials ────────────────────────────────────────────────────────────
// Pearl armour plates over a gunmetal frame, carbon details, brand-gold trim
// and lime "energy" lines that glow without needing post-processing.
function materials() {
  return {
    shell: new THREE.MeshPhysicalMaterial({ color: 0xeef1ea, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x23282a, roughness: 0.32, metalness: 0.9 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x0e1110, roughness: 0.55, metalness: 0.5 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9a55a, roughness: 0.28, metalness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x050706, roughness: 0.04, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.02 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xc8f31d, toneMapped: false }),
    core: new THREE.MeshBasicMaterial({ color: 0xc8f31d, toneMapped: false, transparent: true, opacity: 1 }),
  };
}
type Mats = ReturnType<typeof materials>;

const V2 = (r: number, y: number) => new THREE.Vector2(r, y);

// Smooth, muscle-like solid of revolution running from the joint (y=0) down to -len.
function muscle(len: number, radii: number[], mat: THREE.Material, squashZ = 1, segments = 28) {
  const ctrl = radii.map((r, i) => V2(r, -(len * i) / (radii.length - 1)));
  const pts = [V2(0, 0), ...new THREE.SplineCurve(ctrl).getPoints(20), V2(0, -len)];
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, segments), mat);
  m.scale.z = squashZ;
  m.castShadow = true;
  return m;
}

// Ring around the vertical (limb) axis.
function band(r: number, tube: number, mat: THREE.Material, y = 0, squashZ = 1) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 40), mat);
  m.rotation.x = Math.PI / 2;
  m.position.y = y;
  m.scale.y = squashZ; // torus local y becomes world z after rotation
  return m;
}

function sphere(r: number, mat: THREE.Material, sx = 1, sy = 1, sz = 1, opts?: { phiStart?: number; phiLength?: number; thetaStart?: number; thetaLength?: number }) {
  const g = new THREE.SphereGeometry(r, 32, 20, opts?.phiStart, opts?.phiLength, opts?.thetaStart, opts?.thetaLength);
  const m = new THREE.Mesh(g, mat);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

function rbox(w: number, h: number, d: number, radius: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat);
  m.castShadow = true;
  return m;
}

// Mechanical joint: gunmetal ball with a glowing ring.
function jointNode(r: number, mats: Mats, ringAxis: "x" | "y" | "z" = "x") {
  const g = new THREE.Group();
  g.add(sphere(r, mats.frame));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.12, 8, 32), mats.glow);
  if (ringAxis === "x") ring.rotation.y = Math.PI / 2;
  if (ringAxis === "y") ring.rotation.x = Math.PI / 2;
  g.add(ring);
  return g;
}

export class Trainer {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private hips = new THREE.Group();
  private box = new THREE.Box3();
  private spine = new THREE.Group();
  private chest = new THREE.Group();
  private sides: [Side, Side];
  private coreMat: THREE.MeshBasicMaterial;
  private coreHalo: THREE.Mesh;
  readonly chair: THREE.Group;

  constructor() {
    const M = materials();
    this.coreMat = M.core;
    this.root.add(this.body);
    this.body.add(this.hips);

    // ── Pelvis ──
    const briefs = sphere(0.165, M.shell, 1, 0.62, 0.72, { thetaStart: Math.PI * 0.45, thetaLength: Math.PI * 0.55 });
    briefs.position.y = 0.04;
    this.hips.add(briefs);
    const belt = band(0.128, 0.014, M.gold, 0.035, 0.8);
    this.hips.add(belt);
    const buckle = rbox(0.07, 0.04, 0.02, 0.008, M.frame);
    buckle.position.set(0, 0.035, 0.105);
    this.hips.add(buckle);
    const buckleGlow = rbox(0.04, 0.008, 0.005, 0.002, M.glow);
    buckleGlow.position.set(0, 0.035, 0.116);
    this.hips.add(buckleGlow);

    // ── Waist and abs ──
    this.hips.add(this.spine);
    const waist = muscle(0.26, [0.105, 0.098, 0.11, 0.13], M.carbon, 0.72);
    waist.rotation.x = Math.PI; // grow upwards from the hips
    waist.position.y = 0.0;
    this.spine.add(waist);
    for (let row = 0; row < 3; row++) {
      for (const s of [-1, 1]) {
        const ab = rbox(0.056, 0.05, 0.03, 0.012, M.shell);
        ab.position.set(0.033 * s, 0.07 + row * 0.058, 0.07 - row * 0.002);
        ab.rotation.y = 0.18 * s;
        this.spine.add(ab);
      }
    }
    const obliqueLine = (s: number) => {
      const l = rbox(0.008, 0.17, 0.008, 0.003, M.glow);
      l.position.set(0.098 * s, 0.13, 0.03);
      l.rotation.z = -0.12 * s;
      return l;
    };
    this.spine.add(obliqueLine(1), obliqueLine(-1));

    // ── Chest: V-taper ──
    this.chest.position.y = 0.24;
    this.spine.add(this.chest);
    const torsoPts = [V2(0, 0), ...new THREE.SplineCurve([V2(0.12, 0), V2(0.15, 0.1), V2(0.175, 0.22), V2(0.165, 0.3), V2(0.11, 0.36), V2(0.06, 0.375)]).getPoints(24), V2(0, 0.375)];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 36), M.frame);
    torso.scale.set(1.2, 1, 0.68);
    torso.castShadow = true;
    this.chest.add(torso);
    // Front chest plate with a centre groove to define the pecs.
    const chestPlate = sphere(0.17, M.shell, 1.22, 0.92, 0.82, { phiStart: 0, phiLength: Math.PI, thetaStart: Math.PI * 0.08, thetaLength: Math.PI * 0.58 });
    chestPlate.position.y = 0.2;
    this.chest.add(chestPlate);
    const groove = rbox(0.012, 0.15, 0.02, 0.004, M.carbon);
    groove.position.set(0, 0.25, 0.128);
    this.chest.add(groove);
    for (const s of [-1, 1]) {
      const lat = sphere(0.1, M.frame, 0.5, 1.25, 0.6);
      lat.position.set(0.15 * s, 0.17, -0.045);
      lat.rotation.z = 0.25 * s;
      this.chest.add(lat);
      const trap = sphere(0.072, M.shell, 1.35, 0.5, 0.85);
      trap.position.set(0.085 * s, 0.34, -0.025);
      trap.rotation.z = -0.35 * s;
      this.chest.add(trap);
      const sternLine = rbox(0.007, 0.1, 0.007, 0.003, M.glow);
      sternLine.position.set(0.11 * s, 0.11, 0.102);
      sternLine.rotation.z = 0.5 * s;
      this.chest.add(sternLine);
    }
    // Power core
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 10, 36), M.gold);
    coreRing.position.set(0, 0.17, 0.138);
    this.chest.add(coreRing);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.027, 32), M.core);
    core.position.set(0, 0.17, 0.14);
    this.chest.add(core);
    this.coreHalo = new THREE.Mesh(new THREE.CircleGeometry(0.06, 32), new THREE.MeshBasicMaterial({ color: 0xc8f31d, transparent: true, opacity: 0.18, toneMapped: false, depthWrite: false }));
    this.coreHalo.position.set(0, 0.17, 0.137);
    this.chest.add(this.coreHalo);
    // Back: carbon spine plate with glowing vents
    const backPlate = rbox(0.12, 0.26, 0.04, 0.015, M.carbon);
    backPlate.position.set(0, 0.2, -0.105);
    this.chest.add(backPlate);
    for (let i = 0; i < 3; i++) {
      const vent = rbox(0.07, 0.008, 0.005, 0.002, M.glow);
      vent.position.set(0, 0.14 + i * 0.05, -0.128);
      this.chest.add(vent);
    }
    const collar = band(0.07, 0.012, M.gold, 0.37, 0.85);
    this.chest.add(collar);

    // ── Neck and helmet ──
    const neck = muscle(0.1, [0.045, 0.05, 0.055], M.frame);
    neck.rotation.x = Math.PI;
    neck.position.y = 0.36;
    this.chest.add(neck);
    for (const s of [-1, 1]) {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 10), M.gold);
      piston.position.set(0.04 * s, 0.41, 0.015);
      piston.rotation.z = 0.25 * s;
      this.chest.add(piston);
    }
    const head = new THREE.Group();
    head.position.y = 0.5;
    this.chest.add(head);
    const helmet = sphere(0.108, M.shell, 0.92, 1.12, 1.02);
    head.add(helmet);
    const jaw = sphere(0.085, M.frame, 0.95, 0.7, 1.05);
    jaw.position.set(0, -0.06, 0.012);
    head.add(jaw);
    const visor = sphere(0.104, M.glass, 0.95, 0.62, 1.04, { phiStart: Math.PI * 0.12, phiLength: Math.PI * 0.76, thetaStart: Math.PI * 0.32, thetaLength: Math.PI * 0.3 });
    visor.position.set(0, 0.005, 0.008);
    head.add(visor);
    const eyeLine = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.005, 6, 48, Math.PI * 0.55), M.glow);
    eyeLine.rotation.set(Math.PI / 2, 0, Math.PI * 0.225 + Math.PI);
    eyeLine.scale.set(0.97, 1.06, 1);
    eyeLine.position.set(0, 0.012, 0.004);
    head.add(eyeLine);
    const crest = rbox(0.016, 0.03, 0.15, 0.008, M.gold);
    crest.position.set(0, 0.112, -0.035);
    head.add(crest);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 24), M.frame);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(0.098 * s, -0.005, -0.005);
      head.add(ear);
      const earGlow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 24), M.glow);
      earGlow.rotation.y = Math.PI / 2;
      earGlow.position.set(0.114 * s, -0.005, -0.005);
      head.add(earGlow);
    }

    // ── Limbs ──
    const makeSide = (s: 1 | -1): Side => {
      const shoulder = new THREE.Group();
      shoulder.position.set(0.215 * s, 0.31, 0);
      this.chest.add(shoulder);
      shoulder.add(jointNode(0.052, M, "x"));
      const pauldron = sphere(0.082, M.shell, 1.05, 0.95, 1, { thetaLength: Math.PI * 0.55 });
      pauldron.position.y = 0.012;
      pauldron.rotation.z = -0.25 * s;
      shoulder.add(pauldron);
      const pauldronTrim = band(0.074, 0.006, M.glow, -0.012);
      pauldronTrim.rotation.z = -0.25 * s;
      shoulder.add(pauldronTrim);
      shoulder.add(muscle(UPPER_ARM, [0.05, 0.058, 0.054, 0.04], M.shell, 0.95));
      const tricep = muscle(UPPER_ARM * 0.7, [0.03, 0.045, 0.03], M.frame);
      tricep.position.set(0, -0.04, -0.022);
      shoulder.add(tricep);

      const elbow = new THREE.Group();
      elbow.position.y = -UPPER_ARM;
      shoulder.add(elbow);
      elbow.add(jointNode(0.04, M, "x"));
      elbow.add(muscle(FOREARM, [0.046, 0.05, 0.04, 0.032], M.frame, 0.9));
      const forearmGuard = muscle(FOREARM * 0.75, [0.04, 0.047, 0.036], M.shell, 0.85);
      forearmGuard.position.set(0, -0.03, 0.006);
      elbow.add(forearmGuard);
      elbow.add(band(0.035, 0.008, M.gold, -FOREARM + 0.03, 0.9));
      elbow.add(band(0.037, 0.003, M.glow, -FOREARM + 0.05, 0.9));
      const hand = new THREE.Group();
      hand.position.y = -FOREARM - 0.045;
      hand.add(rbox(0.05, 0.075, 0.07, 0.018, M.frame));
      const knuckles = rbox(0.054, 0.03, 0.072, 0.012, M.shell);
      knuckles.position.y = -0.035;
      hand.add(knuckles);
      const thumb = rbox(0.02, 0.045, 0.022, 0.008, M.frame);
      thumb.position.set(-0.03 * s, -0.005, 0.025);
      thumb.rotation.z = 0.3 * s;
      hand.add(thumb);
      elbow.add(hand);

      const hip = new THREE.Group();
      hip.position.set(0.1 * s, -0.04, 0);
      this.hips.add(hip);
      hip.add(jointNode(0.062, M, "x"));
      hip.add(muscle(THIGH, [0.08, 0.095, 0.088, 0.07, 0.056], M.shell, 0.92));
      const hamstring = muscle(THIGH * 0.8, [0.05, 0.068, 0.045], M.frame);
      hamstring.position.set(0, -0.05, -0.03);
      hip.add(hamstring);
      const thighLine = rbox(0.007, THIGH * 0.62, 0.007, 0.003, M.glow);
      thighLine.position.set(0.081 * s, -THIGH * 0.45, 0.01);
      thighLine.rotation.z = 0.06 * s;
      hip.add(thighLine);

      const knee = new THREE.Group();
      knee.position.y = -THIGH;
      hip.add(knee);
      knee.add(jointNode(0.05, M, "x"));
      const kneecap = sphere(0.045, M.gold, 0.9, 1.1, 0.7, { thetaLength: Math.PI * 0.75 });
      kneecap.rotation.x = Math.PI / 2;
      kneecap.position.set(0, 0, 0.035);
      knee.add(kneecap);
      knee.add(muscle(SHIN, [0.052, 0.064, 0.056, 0.042, 0.034], M.frame, 0.95));
      const calf = muscle(SHIN * 0.6, [0.04, 0.062, 0.04], M.shell);
      calf.position.set(0, -0.04, -0.016);
      knee.add(calf);
      const shinGuard = rbox(0.05, SHIN * 0.62, 0.025, 0.012, M.shell);
      shinGuard.position.set(0, -SHIN * 0.45, 0.045);
      knee.add(shinGuard);
      const shinLine = rbox(0.006, SHIN * 0.5, 0.006, 0.003, M.glow);
      shinLine.position.set(0, -SHIN * 0.45, 0.059);
      knee.add(shinLine);

      // Athletic shoe
      const foot = new THREE.Group();
      foot.position.set(0, -SHIN - FOOT / 2 + 0.01, 0.045);
      const upper = rbox(0.095, FOOT * 0.9, 0.24, 0.025, M.shell);
      upper.position.y = 0.006;
      foot.add(upper);
      const sole = rbox(0.1, FOOT * 0.38, 0.25, 0.012, M.carbon);
      sole.position.y = -FOOT * 0.36;
      foot.add(sole);
      const soleLine = rbox(0.102, 0.005, 0.2, 0.002, M.glow);
      soleLine.position.set(0, -FOOT * 0.18, 0.01);
      foot.add(soleLine);
      const ankle = band(0.04, 0.008, M.gold, 0.03);
      ankle.position.z = -0.045;
      foot.add(ankle);
      foot.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
      knee.add(foot);
      return { shoulder, elbow, hip, knee };
    };
    this.sides = [makeSide(1), makeSide(-1)];

    // ── Chair for seated sessions (hidden otherwise) ──
    this.chair = new THREE.Group();
    const seat = rbox(0.46, 0.05, 0.44, 0.015, M.carbon);
    seat.position.set(0, SEAT_HIP - 0.1, -0.12);
    const back = rbox(0.46, 0.5, 0.04, 0.015, M.carbon);
    back.position.set(0, SEAT_HIP + 0.15, -0.34);
    this.chair.add(seat, back);
    for (const [x, z] of [[-0.2, 0.06], [0.2, 0.06], [-0.2, -0.32], [0.2, -0.32]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, SEAT_HIP - 0.12, 10), M.frame);
      leg.position.set(x, (SEAT_HIP - 0.12) / 2, z);
      this.chair.add(leg);
    }
    this.chair.visible = false;
    this.root.add(this.chair);

    this.apply(zero());
  }

  // Gentle pulse on the chest core; brighter while a step is running.
  animate(time: number, active: boolean) {
    const k = 0.5 + 0.5 * Math.sin(time * (active ? 4 : 1.6));
    this.coreMat.opacity = 0.75 + 0.25 * k;
    const s = 1 + (active ? 0.35 : 0.15) * k;
    this.coreHalo.scale.set(s, s, 1);
    (this.coreHalo.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.12 * k;
  }

  apply(p: Pose) {
    this.body.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    this.body.position.set(p.shiftX, 0, 0);
    this.hips.position.set(0, p.hipY, p.hipZ);
    this.spine.rotation.set(p.spineX, p.spineY, 0);
    this.chest.scale.set(p.chest, 1, p.chest);
    this.sides.forEach((side, i) => {
      const s = i === 0 ? 1 : -1;
      side.shoulder.rotation.set(p.shoulderX[i], 0, p.shoulderZ[i] * s, "ZXY");
      side.elbow.rotation.set(p.elbowX[i], 0, 0);
      side.hip.rotation.set(p.hipX[i], 0, p.hipZ2[i] * s, "ZXY");
      side.knee.rotation.set(p.kneeX[i], 0, 0);
    });
    // Floor work: rest the lowest point on the floor and keep the body centred on the stage.
    if (p.floor > 0.01) {
      this.root.updateMatrixWorld(true);
      this.box.setFromObject(this.body);
      const inv = this.root.matrixWorld.clone().invert();
      const min = this.box.min.clone().applyMatrix4(inv);
      const max = this.box.max.clone().applyMatrix4(inv);
      this.body.position.y -= min.y * p.floor;
      this.body.position.x -= ((min.x + max.x) / 2 - p.shiftX) * p.floor;
      this.body.position.z -= ((min.z + max.z) / 2) * p.floor;
    }
  }
}
