import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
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
  private hips = new THREE.Group();
  private spine = new THREE.Group();
  private chest = new THREE.Group();
  private sides: [Side, Side];
  private coreMat: THREE.MeshBasicMaterial;
  private coreHalo: THREE.Mesh;
  readonly chair: THREE.Group;

  constructor() {
    const M = materials();
    this.coreMat = M.core;
    this.root.add(this.hips);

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
