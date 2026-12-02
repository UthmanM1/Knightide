import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { XRSessionPlan } from "@/lib/xr/sessions";
import { Trainer, poseFor, blendPose, type Pose } from "./trainer";

export type XRMode = "immersive-vr" | "immersive-ar";

// Must be called directly from a user's click or tap.
export function requestXRSession(mode: XRMode) {
  if (!navigator.xr) throw new Error("WebXR is not available in this browser.");
  return navigator.xr.requestSession(mode, {
    requiredFeatures: ["local-floor"],
    optionalFeatures: ["hand-tracking", "bounded-floor"],
  });
}

export type PlayerState = {
  stepIndex: number;
  remaining: number; // seconds left in current step
  paused: boolean;
  done: boolean;
  inXR: XRMode | null;
};

type Options = {
  onUpdate: (s: PlayerState) => void;
  /** Called whenever the active step changes or the session finishes (index = steps.length). */
  onStep?: (index: number, previous: number) => void;
  voice: boolean;
  /** Mirror another window's session (projector screen): never advances on its own. */
  follower?: boolean;
};

const TRAINER_Z = -2.4;
const PANEL_W = 1.0;
const PANEL_H = 0.62;
const CANVAS_W = 1024;
const CANVAS_H = Math.round((CANVAS_W * PANEL_H) / PANEL_W);
const BUTTONS = ["prev", "pause", "next", "exit"] as const;
type Button = (typeof BUTTONS)[number];
const BTN_Y = CANVAS_H - 120;
const BTN_H = 84;

const fmt = (x: number) => { const s = Math.ceil(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// Runs a guided session: 3D trainer, floating instruction panel, safe floor area, timer,
// and input from mouse/touch (screen), controllers, hands or gaze-and-pinch (XR).
export class SessionEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private env = new THREE.Group();
  private trainer = new Trainer();
  private panel: THREE.Mesh;
  private panelHidden = false;
  private panelCanvas: HTMLCanvasElement;
  private panelTex: THREE.CanvasTexture;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private controllers: THREE.Group[] = [];
  private envMap: THREE.Texture | null = null;

  private stepIndex = 0;
  private stepElapsed = 0;
  private moveTime = 0;
  private paused = true;
  private done = false;
  private started = false;
  private fromPose: Pose | null = null;
  private blend = 1;
  private lastPose: Pose;
  private inXR: XRMode | null = null;
  private lastUpdate = -1;
  private lastPanelKey = "";
  private disposed = false;
  private trackingText: string | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(private container: HTMLElement, private plan: XRSessionPlan, private opts: Options) {
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 500;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType("local-floor");
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = "none";

    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.05, 100);
    this.camera.position.set(0.75, 1.45, -0.35);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(-0.25, 1.0, TRAINER_Z + 0.35);
    this.controls.enableDamping = true;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 6;
    this.controls.maxPolarAngle = Math.PI * 0.55;
    this.controls.update();

    this.buildEnvironment();
    this.trainer.root.position.set(0, 0, TRAINER_Z);
    this.trainer.chair.visible = plan.seated;
    this.scene.add(this.trainer.root);

    // Instruction panel, angled towards the user.
    this.panelCanvas = document.createElement("canvas");
    this.panelCanvas.width = CANVAS_W;
    this.panelCanvas.height = CANVAS_H;
    this.panelTex = new THREE.CanvasTexture(this.panelCanvas);
    this.panelTex.colorSpace = THREE.SRGBColorSpace;
    this.panel = new THREE.Mesh(
      new THREE.PlaneGeometry(PANEL_W, PANEL_H),
      new THREE.MeshBasicMaterial({ map: this.panelTex, transparent: true, side: THREE.DoubleSide })
    );
    this.panel.position.set(-1.05, 1.4, -1.7);
    this.panel.lookAt(0, 1.5, 0);
    this.scene.add(this.panel);

    this.lastPose = poseFor(this.step.move, 0, plan.seated);
    this.trainer.apply(this.lastPose);
    this.drawPanel(true);

    this.setupControllers();
    this.renderer.domElement.addEventListener("click", this.onClick);
    window.addEventListener("resize", this.onResize);
    // Layout changes (side by side, swapping views) resize the stage without a window resize.
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(container);
    }
    document.addEventListener("visibilitychange", this.onVisibility);
    this.renderer.setAnimationLoop(this.tick);
    this.emit(true);
  }

  private get step() {
    return this.plan.steps[this.stepIndex];
  }

  private buildEnvironment() {
    this.scene.background = new THREE.Color(0x07090a);
    this.scene.fog = new THREE.Fog(0x07090a, 8, 22);
    // Studio reflections so the armour reads as glossy and metallic.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.55;

    this.scene.add(new THREE.HemisphereLight(0xf4f6f0, 0x1a1f17, 0.35));
    const sun = new THREE.DirectionalLight(0xfff6e8, 2.2);
    sun.position.set(1.5, 4.5, 1.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -3; sun.shadow.camera.right = 3; sun.shadow.camera.top = 3; sun.shadow.camera.bottom = -3;
    this.scene.add(sun);
    // Rim lights in brand colours outline the silhouette.
    const rimLime = new THREE.DirectionalLight(0xc8f31d, 1.6);
    rimLime.position.set(-2.5, 2.2, TRAINER_Z - 3);
    this.scene.add(rimLime);
    const rimGold = new THREE.DirectionalLight(0xd9a55a, 1.3);
    rimGold.position.set(2.5, 1.8, TRAINER_Z - 2.5);
    this.scene.add(rimGold);

    // Floor, grid and stage: hidden in AR so the real room shows through.
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: 0x0c100c, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.env.add(floor);
    const grid = new THREE.GridHelper(24, 48, 0x262c22, 0x1a1f17);
    grid.position.y = 0.001;
    this.env.add(grid);
    const stage = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshStandardMaterial({ color: 0x12160f, roughness: 0.8 }));
    stage.rotation.x = -Math.PI / 2;
    stage.position.set(0, 0.002, TRAINER_Z);
    stage.receiveShadow = true;
    this.env.add(stage);
    const stageGlow = new THREE.Mesh(new THREE.RingGeometry(0.88, 0.9, 96), new THREE.MeshBasicMaterial({ color: 0xc8f31d, toneMapped: false, side: THREE.DoubleSide }));
    stageGlow.rotation.x = -Math.PI / 2;
    stageGlow.position.set(0, 0.004, TRAINER_Z);
    this.env.add(stageGlow);
    const stageInner = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.605, 96), new THREE.MeshBasicMaterial({ color: 0xd9a55a, transparent: true, opacity: 0.6, toneMapped: false, side: THREE.DoubleSide }));
    stageInner.rotation.x = -Math.PI / 2;
    stageInner.position.set(0, 0.004, TRAINER_Z);
    this.env.add(stageInner);
    this.scene.add(this.env);

    // Shadow catcher so the trainer still grounds in AR.
    const catcher = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.ShadowMaterial({ opacity: 0.35 }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.set(0, 0.003, TRAINER_Z);
    catcher.receiveShadow = true;
    this.scene.add(catcher);

    // Safe training area around the user (1 m radius).
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 64),
      new THREE.MeshBasicMaterial({ color: 0xc8f31d, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    this.scene.add(ring);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.96, 64),
      new THREE.MeshBasicMaterial({ color: 0xc8f31d, transparent: true, opacity: 0.05, side: THREE.DoubleSide })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.003;
    this.scene.add(disc);
  }

  private setupControllers() {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
    for (let i = 0; i < 2; i++) {
      const c = this.renderer.xr.getController(i);
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xc8f31d, transparent: true, opacity: 0.8 }));
      line.scale.z = 3;
      c.add(line);
      c.addEventListener("connected", (e) => {
        // Gaze-and-pinch (Vision Pro) and screen taps have no visible ray.
        const src = (e as unknown as { data: XRInputSource }).data;
        line.visible = src.targetRayMode === "tracked-pointer";
      });
      c.addEventListener("select", () => {
        this.raycaster.setFromXRController(c);
        this.hitPanel();
      });
      this.scene.add(c);
      this.controllers.push(c);
    }
  }

  private hitPanel() {
    const hit = this.raycaster.intersectObject(this.panel)[0];
    if (!hit?.uv) return false;
    const x = hit.uv.x * CANVAS_W;
    const y = (1 - hit.uv.y) * CANVAS_H;
    if (y < BTN_Y || y > BTN_Y + BTN_H) return false;
    const b = this.buttonRects().find((r) => x >= r.x && x <= r.x + r.w);
    if (b) this.press(b.id);
    return !!b;
  }

  private onClick = (e: MouseEvent) => {
    if (this.inXR) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    this.hitPanel();
  };

  private onResize = () => {
    if (this.inXR) return;
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onVisibility = () => {
    if (document.hidden) this.pause();
  };

  press(id: Button) {
    if (id === "prev") this.prev();
    else if (id === "next") this.next();
    else if (id === "pause") this.togglePause();
    else if (id === "exit") this.exitXR();
  }

  togglePause() {
    if (this.done) return this.restart();
    if (this.paused) this.resume();
    else this.pause();
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    window.speechSynthesis?.cancel();
    this.emit(true);
  }

  resume() {
    this.paused = false;
    if (!this.started) {
      this.started = true;
      this.announce();
    }
    this.emit(true);
  }

  next() {
    if (this.stepIndex < this.plan.steps.length - 1) this.goTo(this.stepIndex + 1);
    else this.finish();
  }

  prev() {
    if (this.stepElapsed > 3 || this.stepIndex === 0) this.goTo(this.stepIndex);
    else this.goTo(this.stepIndex - 1);
  }

  /** Hide the floating in-scene panel (big-screen views show their own large overlay). In XR it always shows. */
  setPanelVisible(on: boolean) {
    this.panelHidden = !on;
    this.panel.visible = on || this.inXR !== null;
  }

  /** Follow the controlling window's state (used by the projector screen). */
  follow(s: Pick<PlayerState, "stepIndex" | "remaining" | "paused" | "done">) {
    if (s.stepIndex !== this.stepIndex && s.stepIndex >= 0 && s.stepIndex < this.plan.steps.length) this.goTo(s.stepIndex);
    const elapsed = Math.max(0, this.step.seconds - s.remaining);
    if (Math.abs(elapsed - this.stepElapsed) > 0.6) this.stepElapsed = elapsed;
    if (!this.started && !s.paused) this.started = true;
    this.paused = s.paused;
    this.done = s.done;
    this.emit(true);
  }

  restart() {
    this.done = false;
    this.goTo(0);
    this.resume();
  }

  private goTo(i: number) {
    const previous = this.stepIndex;
    this.fromPose = this.lastPose;
    this.blend = 0;
    this.stepIndex = i;
    this.stepElapsed = 0;
    this.moveTime = 0;
    this.done = false;
    if (!this.paused) this.announce();
    this.trackingText = null;
    this.opts.onStep?.(i, previous);
    this.emit(true);
  }

  private finish() {
    this.opts.onStep?.(this.plan.steps.length, this.stepIndex);
    this.done = true;
    this.paused = true;
    this.stepElapsed = this.step.seconds;
    this.say("Session complete. Well done.");
    this.emit(true);
  }

  private announce() {
    this.say(`${this.step.name}. ${this.step.cue}`);
  }

  private say(text: string) {
    if (!this.opts.voice || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }

  /** Live AI Trainer readout shown on the panel (e.g. "Reps 6 / 12"). */
  setTrackingText(text: string | null) {
    if (text === this.trackingText) return;
    this.trackingText = text;
    this.drawPanel(true);
  }

  /** Speak a short coaching cue (respects the spoken-cues setting). */
  cue(text: string) {
    this.say(text);
  }

  setVoice(on: boolean) {
    this.opts.voice = on;
    if (!on) window.speechSynthesis?.cancel();
  }

  async enterXR(mode: XRMode, existing?: XRSession) {
    const session = existing ?? (await requestXRSession(mode));
    const ar = mode === "immersive-ar";
    this.env.visible = !ar;
    this.scene.background = ar ? null : new THREE.Color(0x07090a);
    this.scene.fog = ar ? null : new THREE.Fog(0x07090a, 8, 22);
    session.addEventListener("visibilitychange", () => {
      if (session.visibilityState !== "visible") this.pause();
    });
    session.addEventListener("end", () => {
      this.inXR = null;
      this.panel.visible = !this.panelHidden;
      this.env.visible = true;
      this.scene.background = new THREE.Color(0x07090a);
      this.scene.fog = new THREE.Fog(0x07090a, 8, 22);
      this.pause();
      this.onResize();
      this.emit(true);
    });
    await this.renderer.xr.setSession(session);
    this.inXR = mode;
    this.panel.visible = true;
    this.emit(true);
  }

  exitXR() {
    const s = this.renderer.xr.getSession();
    if (s) s.end();
    else this.pause();
  }

  private emit(force = false) {
    const remaining = Math.max(0, this.step.seconds - this.stepElapsed);
    const sec = Math.ceil(remaining);
    if (!force && sec === this.lastUpdate) return;
    this.lastUpdate = sec;
    this.opts.onUpdate({ stepIndex: this.stepIndex, remaining, paused: this.paused, done: this.done, inXR: this.inXR });
    this.drawPanel();
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    if (!this.paused && !this.done) {
      this.stepElapsed += dt;
      this.moveTime += dt;
      if (this.stepElapsed >= this.step.seconds) {
        if (this.opts.follower) this.stepElapsed = this.step.seconds; // wait for the controlling window
        else this.next();
      }
    } else {
      this.moveTime += dt * 0.25; // slow idle motion while paused
    }

    const target = poseFor(this.paused && !this.started ? "breathe" : this.step.move, this.moveTime, this.plan.seated);
    let pose = target;
    if (this.fromPose && this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / 0.6);
      const k = this.blend * this.blend * (3 - 2 * this.blend);
      pose = blendPose(this.fromPose, target, k);
    }
    this.lastPose = pose;
    this.trainer.apply(pose);
    this.trainer.animate(this.clock.elapsedTime, !this.paused && !this.done);

    // Keep the panel facing the user's head in XR.
    if (this.inXR) {
      const head = this.renderer.xr.getCamera().position;
      this.panel.lookAt(head.x, this.panel.position.y, head.z);
    } else {
      this.controls.update();
    }

    this.emit();
    this.renderer.render(this.scene, this.camera);
  };

  private buttonRects() {
    const pad = 40, gap = 20;
    const w = (CANVAS_W - pad * 2 - gap * (BUTTONS.length - 1)) / BUTTONS.length;
    return BUTTONS.map((id, i) => ({ id, x: pad + i * (w + gap), w }));
  }

  private drawPanel(force = false) {
    const remaining = Math.max(0, this.step.seconds - this.stepElapsed);
    const key = `${this.stepIndex}|${Math.ceil(remaining)}|${this.paused}|${this.done}|${this.inXR}`;
    if (!force && key === this.lastPanelKey) return;
    this.lastPanelKey = key;

    const ctx = this.panelCanvas.getContext("2d")!;
    const W = CANVAS_W, H = CANVAS_H;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(12,16,12,0.92)";
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 28);
    ctx.fill();
    ctx.strokeStyle = "#262c22";
    ctx.lineWidth = 4;
    ctx.stroke();

    const font = (size: number, weight = 600) => `${weight} ${size}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = "#d9a55a";
    ctx.font = font(26, 700);
    ctx.fillText(`${this.plan.title.toUpperCase()} · STEP ${this.stepIndex + 1} OF ${this.plan.steps.length}`, 40, 60);

    ctx.fillStyle = "#f4f6f0";
    ctx.font = font(60, 700);
    ctx.fillText(this.done ? "Session complete" : this.step.name, 40, 135);

    ctx.fillStyle = "#c8f31d";
    ctx.font = font(84, 700);
    const timer = this.done ? "Done" : fmt(remaining);
    ctx.fillText(timer, W - 40 - ctx.measureText(timer).width, 140);

    ctx.fillStyle = "#c9d0c1";
    ctx.font = font(32, 400);
    const cue = this.done ? "Great work. Press Restart to go again, or Exit." : this.paused && !this.started ? `Press Start when you're ready. ${this.step.cue}` : this.step.cue;
    wrap(ctx, cue, W - 80).slice(0, this.trackingText ? 2 : 3).forEach((l, i) => ctx.fillText(l, 40, 200 + i * 44));
    if (this.trackingText && !this.done) {
      ctx.fillStyle = "#c8f31d";
      ctx.font = font(34, 700);
      ctx.fillText(this.trackingText, 40, 300);
    }

    // Progress bar
    const total = this.plan.steps.reduce((n, s) => n + s.seconds, 0);
    const doneSec = this.plan.steps.slice(0, this.stepIndex).reduce((n, s) => n + s.seconds, 0) + this.stepElapsed;
    ctx.fillStyle = "#262c22";
    ctx.fillRect(40, BTN_Y - 50, W - 80, 10);
    ctx.fillStyle = "#c8f31d";
    ctx.fillRect(40, BTN_Y - 50, (W - 80) * Math.min(1, doneSec / total), 10);

    const labels: Record<Button, string> = {
      prev: "◀ Back",
      pause: this.done ? "Restart" : this.paused ? (this.started ? "Resume" : "Start") : "Pause",
      next: "Next ▶",
      exit: this.inXR ? "Exit XR" : "Stop",
    };
    for (const b of this.buttonRects()) {
      const primary = b.id === "pause";
      ctx.fillStyle = primary ? "#c8f31d" : "#1a1f17";
      ctx.beginPath();
      ctx.roundRect(b.x, BTN_Y, b.w, BTN_H, 14);
      ctx.fill();
      ctx.fillStyle = primary ? "#07090a" : "#f4f6f0";
      ctx.font = font(32, 700);
      const t = labels[b.id];
      ctx.fillText(t, b.x + (b.w - ctx.measureText(t).width) / 2, BTN_Y + 54);
    }
    this.panelTex.needsUpdate = true;
  }

  dispose() {
    this.disposed = true;
    window.speechSynthesis?.cancel();
    this.renderer.xr.getSession()?.end().catch(() => {});
    this.renderer.setAnimationLoop(null);
    this.renderer.domElement.removeEventListener("click", this.onClick);
    window.removeEventListener("resize", this.onResize);
    this.resizeObserver?.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.controls.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    this.panelTex.dispose();
    this.envMap?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
