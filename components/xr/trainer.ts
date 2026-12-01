import * as THREE from "three";
import type { Move } from "@/lib/xr/sessions";

// A simple articulated 3D trainer built from primitives and animated procedurally,
// so no motion-capture assets are needed. The figure faces +Z (towards the user).

const THIGH = 0.45;
const SHIN = 0.45;
const FOOT = 0.06;
const UPPER_ARM = 0.3;
const FOREARM = 0.28;
const STAND_HIP = THIGH + SHIN + FOOT;
const SEAT_HIP = 0.5;

type Side = { shoulder: THREE.Group; elbow: THREE.Group; hip: THREE.Group; knee: THREE.Group };

export type Pose = {
  hipY: number;
  hipZ: number;
  spineX: number; // forward lean
  spineY: number; // twist
  chest: number; // breathing scale
  // per side: [left(+x), right(-x)]
  shoulderX: [number, number]; // negative = arm forward/up
  shoulderZ: [number, number]; // abduction, positive = outward
  elbowX: [number, number];
  hipX: [number, number]; // negative = thigh forward
  hipZ2: [number, number]; // leg abduction
  kneeX: [number, number]; // positive = knee bend
};

const zero = (): Pose => ({
  hipY: STAND_HIP, hipZ: 0, spineX: 0, spineY: 0, chest: 1,
  shoulderX: [0, 0], shoulderZ: [0.12, 0.12], elbowX: [-0.15, -0.15],
  hipX: [0, 0], hipZ2: [0.04, 0.04], kneeX: [0, 0],
});

const TAU = Math.PI * 2;
const wave = (t: number) => (1 - Math.cos(TAU * t)) / 2; // 0 -> 1 -> 0 over one cycle

// Seconds per repetition for each move.
export const CYCLE: Record<Move, number> = {
  breathe: 6, march: 1.2, armCircles: 1.6, squat: 3.2, jumpingJacks: 1.2, lunge: 5,
  torsoTwist: 3.2, reachUp: 4, seatedArmRaise: 4, seatedMarch: 1.4, rest: 5,
};

export const isSeatedMove = (m: Move) => m === "seatedArmRaise" || m === "seatedMarch";

// Hip height that keeps the lowest foot on the floor.
function groundHip(p: Pose) {
  const leg = (i: 0 | 1) => {
    const thigh = -p.hipX[i];
    const shin = thigh - p.kneeX[i];
    return THIGH * Math.cos(thigh) * Math.cos(p.hipZ2[i]) + SHIN * Math.cos(shin) * Math.cos(p.hipZ2[i]) + FOOT;
  };
  return Math.max(leg(0), leg(1));
}

export function poseFor(move: Move, time: number, seated: boolean): Pose {
  const p = zero();
  const t = (time / CYCLE[move]) % 1;
  const w = wave(t);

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
      if (move === "rest") p.spineY = 0.08 * Math.sin(TAU * t);
      break;
    }
    case "march":
    case "seatedMarch": {
      const s = Math.sin(TAU * t);
      const l = Math.max(0, s), r = Math.max(0, -s);
      const lift = move === "march" ? 1.2 : 0.35;
      p.hipX = [p.hipX[0] - lift * l, p.hipX[1] - lift * r];
      if (move === "march") p.kneeX = [1.4 * l, 1.4 * r];
      p.shoulderX = [0.5 * s, -0.5 * s];
      p.elbowX = [-0.6, -0.6];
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
      p.spineY = (seated ? 0.45 : 0.6) * Math.sin(TAU * t);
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
  }

  if (!seated) {
    p.hipY = groundHip(p);
    if (move === "jumpingJacks") p.hipY += 0.06 * Math.abs(Math.sin(TAU * t));
  }
  return p;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp2 = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

export function blendPose(a: Pose, b: Pose, k: number): Pose {
  return {
    hipY: lerp(a.hipY, b.hipY, k), hipZ: lerp(a.hipZ, b.hipZ, k), spineX: lerp(a.spineX, b.spineX, k),
    spineY: lerp(a.spineY, b.spineY, k), chest: lerp(a.chest, b.chest, k),
    shoulderX: lerp2(a.shoulderX, b.shoulderX, k), shoulderZ: lerp2(a.shoulderZ, b.shoulderZ, k),
    elbowX: lerp2(a.elbowX, b.elbowX, k), hipX: lerp2(a.hipX, b.hipX, k), hipZ2: lerp2(a.hipZ2, b.hipZ2, k),
    kneeX: lerp2(a.kneeX, b.kneeX, k),
  };
}

export class Trainer {
  readonly root = new THREE.Group();
  private hips = new THREE.Group();
  private spine = new THREE.Group();
  private chest = new THREE.Group();
  private sides: [Side, Side];
  readonly chair: THREE.Group;

  constructor() {
    const body = new THREE.MeshStandardMaterial({ color: 0xc9d0c1, roughness: 0.45, metalness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x262c22, roughness: 0.7, metalness: 0.1 });
    const joint = new THREE.MeshStandardMaterial({ color: 0xc8f31d, emissive: 0x5a7a00, emissiveIntensity: 0.6, roughness: 0.4 });

    const limb = (len: number, r: number, mat = body) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 6, 12), mat);
      m.position.y = -len / 2;
      m.castShadow = true;
      return m;
    };
    const ball = (r: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), joint);
      m.castShadow = true;
      return m;
    };

    this.root.add(this.hips);
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.17), dark);
    pelvis.castShadow = true;
    this.hips.add(pelvis);

    this.hips.add(this.spine);
    const abdomen = limb(0.22, 0.11, dark);
    abdomen.position.y = 0.12;
    this.spine.add(abdomen);
    this.chest.position.y = 0.24;
    this.spine.add(this.chest);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.16, 6, 14), body);
    torso.scale.set(1.15, 1, 0.75);
    torso.position.y = 0.14;
    torso.castShadow = true;
    this.chest.add(torso);
    const neck = limb(0.1, 0.045);
    neck.position.y = 0.4;
    this.chest.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), body);
    head.scale.set(0.9, 1.08, 0.95);
    head.position.y = 0.47;
    head.castShadow = true;
    this.chest.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.05), joint);
    visor.position.set(0, 0.49, 0.085);
    this.chest.add(visor);

    const makeSide = (s: 1 | -1): Side => {
      const shoulder = new THREE.Group();
      shoulder.position.set(0.21 * s, 0.3, 0);
      shoulder.add(ball(0.055));
      shoulder.add(limb(UPPER_ARM, 0.045));
      this.chest.add(shoulder);
      const elbow = new THREE.Group();
      elbow.position.y = -UPPER_ARM;
      elbow.add(ball(0.045));
      elbow.add(limb(FOREARM, 0.038));
      const hand = ball(0.045);
      hand.position.y = -FOREARM - 0.03;
      elbow.add(hand);
      shoulder.add(elbow);

      const hip = new THREE.Group();
      hip.position.set(0.1 * s, -0.04, 0);
      hip.add(ball(0.065));
      hip.add(limb(THIGH, 0.065));
      this.hips.add(hip);
      const knee = new THREE.Group();
      knee.position.y = -THIGH;
      knee.add(ball(0.055));
      knee.add(limb(SHIN, 0.05));
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, FOOT, 0.24), dark);
      foot.position.set(0, -SHIN - FOOT / 2 + 0.01, 0.05);
      foot.castShadow = true;
      knee.add(foot);
      hip.add(knee);
      return { shoulder, elbow, hip, knee };
    };
    this.sides = [makeSide(1), makeSide(-1)];

    // Chair for seated sessions (hidden otherwise).
    this.chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), dark);
    seat.position.set(0, SEAT_HIP - 0.1, -0.12);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.04), dark);
    back.position.set(0, SEAT_HIP + 0.15, -0.34);
    this.chair.add(seat, back);
    for (const [x, z] of [[-0.2, 0.06], [0.2, 0.06], [-0.2, -0.32], [0.2, -0.32]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, SEAT_HIP - 0.12, 0.04), dark);
      leg.position.set(x, (SEAT_HIP - 0.12) / 2, z);
      this.chair.add(leg);
    }
    this.chair.visible = false;
    this.root.add(this.chair);

    this.apply(zero());
  }

  apply(p: Pose) {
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
  }
}
