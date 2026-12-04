"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { totalSeconds, type Guidance, type XRSessionPlan } from "@/lib/xr/sessions";
import { DISCIPLINE_LABEL, getExercise, isComingSoon } from "@/lib/xr/library";
import type { PlayerState, SessionEngine, XRMode } from "./engine";
import type { AIState, AITrainer, StepResult } from "./aiTrainer";
import CameraMirror from "./CameraMirror";
import ProjectorHud from "./ProjectorHud";
import { channelName, newChannelId, openProjectorWindow, type ProjectorMessage } from "./projector";

const XR_OPTIONS: XRSessionInit = { requiredFeatures: ["local-floor"], optionalFeatures: ["hand-tracking", "bounded-floor"] };

type Support = { vr: boolean; ar: boolean; checked: boolean };

function useXRSupport(): Support {
  const [s, setS] = useState<Support>({ vr: false, ar: false, checked: false });
  useEffect(() => {
    const xr = typeof navigator !== "undefined" ? navigator.xr : undefined;
    if (!xr || !window.isSecureContext) { setS({ vr: false, ar: false, checked: true }); return; }
    Promise.all([
      xr.isSessionSupported("immersive-vr").catch(() => false),
      xr.isSessionSupported("immersive-ar").catch(() => false),
    ]).then(([vr, ar]) => setS({ vr, ar, checked: true }));
  }, []);
  return s;
}

const mins = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;
const clock = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, "0")}`;

export type SessionGroup = { title: string; description?: string; sessions: XRSessionPlan[] };

const GUIDANCE: { id: Guidance; label: string; body: string }[] = [
  { id: "human", label: "Human Trainer", body: "Follow your trainer's plan and cues. No camera. Your trainer sees how it went." },
  { id: "ai", label: "AI Trainer", body: "Your camera tracks your movement on this device to count reps, time holds and give form cues." },
  { id: "mixed", label: "Both", body: "Your trainer's plan with AI tracking. Your trainer sees your counts and check-in, never video." },
];

const CAMERA_MESSAGES: Record<string, string> = {
  permission_denied: "Camera permission was denied. Allow camera access in your browser settings, or switch to Human Trainer.",
  no_camera: "No camera found on this device.",
  camera_in_use: "Your camera is being used by another app.",
  model_load_failed: "The AI Trainer couldn't load on this device.",
};

function CompletionForm({ plan, guidance, results, durationSeconds, signedIn, painFlagged, onClose }: {
  plan: XRSessionPlan; guidance: Guidance; results: StepResult[]; durationSeconds: number; signedIn: boolean; painFlagged: boolean; onClose: () => void;
}) {
  const [rpe, setRpe] = useState(5);
  const [pain, setPain] = useState(painFlagged);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const tracked = results.filter((r) => r.tracked);
  const fromTrainer = plan.source?.kind === "program";

  async function save() {
    setState("saving"); setError(null);
    const src = plan.source;
    const res = await fetch("/api/xr/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: plan.title, guidance, durationSeconds, rpe, pain, note,
        stepsTotal: plan.steps.length, stepsCompleted: results.length,
        stepResults: results,
        ...(src?.kind === "program" ? { programId: src.programId, assignmentId: src.assignmentId } : { starterSlug: plan.slug }),
      }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const data = res ? await res.json().catch(() => ({})) : {};
      setError(data.error ?? "Couldn't save. Check your connection and try again.");
      setState("idle");
      return;
    }
    setState("saved");
  }

  return (
    <div className="card mt-6">
      <h2 className="font-display text-2xl uppercase">Session complete</h2>
      <p className="mt-1 text-sm text-mist-400">{plan.title} · {mins(durationSeconds)} · {results.length} of {plan.steps.length} steps</p>
      {tracked.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-widest2 text-amber-500">AI Trainer results</h3>
          <ul className="mt-2 space-y-1 text-sm text-mist-300">
            {tracked.map((r, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2">
                <span>{r.name}</span>
                <span className="tabular-nums text-mist-100">
                  {r.reps !== null ? `${r.reps}${r.target.reps ? ` / ${r.target.reps}` : ""} reps` : r.heldSeconds !== null ? `${r.heldSeconds}s${r.target.holdSeconds ? ` / ${r.target.holdSeconds}s` : ""} held` : ""}
                  {r.trackingQualityPct !== null ? ` · ${r.trackingQualityPct}% tracked` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mist-500">Counts come from the camera and may be inaccurate. Thresholds haven&apos;t been validated against real camera data yet.</p>
        </div>
      )}
      {signedIn ? (
        state === "saved" ? (
          <p className="mt-5 text-sm text-lime-400">Saved{fromTrainer ? ". Your trainer can see it." : "."}</p>
        ) : (
          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="rpe" className="text-sm font-medium text-mist-100">How hard was it? <span className="text-lime-400">{rpe}/10</span></label>
              <input id="rpe" type="range" min={1} max={10} value={rpe} onChange={(e) => setRpe(Number(e.target.value))} className="mt-2 w-full accent-lime-500" />
              <div className="flex justify-between text-xs text-mist-500"><span>Very easy</span><span>Maximum effort</span></div>
            </div>
            <label className="flex items-center gap-3 text-sm text-mist-100">
              <input type="checkbox" checked={pain} onChange={(e) => setPain(e.target.checked)} className="h-4 w-4 accent-lime-500" />
              I felt pain or discomfort
            </label>
            {pain && <p className="text-xs text-amber-400">If pain continues, stop training and speak to a qualified health professional.</p>}
            <div>
              <label htmlFor="note" className="text-sm font-medium text-mist-100">Note {fromTrainer ? "for your trainer " : ""}(optional)</label>
              <textarea id="note" maxLength={600} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-mist-100" />
            </div>
            {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={save} disabled={state === "saving"} className="btn-primary">{state === "saving" ? "Saving…" : "Save session"}</button>
              <button type="button" onClick={onClose} className="btn-secondary">Skip</button>
            </div>
          </div>
        )
      ) : (
        <p className="mt-4 text-sm text-mist-400"><Link href="/access#join" className="font-semibold text-lime-500 hover:text-lime-400">Become a member</Link> to save your sessions and share them with a Human Trainer.</p>
      )}
      {(state === "saved" || !signedIn) && <button type="button" onClick={onClose} className="btn-secondary mt-4">Back to sessions</button>}
    </div>
  );
}

export default function XRPlayer({ groups, signedIn, initialGuidance = "mixed", hasCoach = false, initialSlug }: {
  groups: SessionGroup[]; signedIn: boolean; initialGuidance?: Guidance; hasCoach?: boolean; initialSlug?: string;
}) {
  const support = useXRSupport();
  const all = useMemo(() => groups.flatMap((g) => g.sessions), [groups]);
  const [plan, setPlan] = useState<XRSessionPlan>(() => all.find((s) => s.slug === initialSlug && !isComingSoon(s.discipline)) ?? all.find((s) => !isComingSoon(s.discipline)) ?? all[0]);
  const [guidance, setGuidanceState] = useState<Guidance>(initialGuidance);
  const [cameraOk, setCameraOk] = useState(false);
  const [ack, setAck] = useState(false);
  const [voice, setVoice] = useState(true);
  const [discipline, setDiscipline] = useState<string>("all");
  const [active, setActive] = useState(false);
  const [state, setState] = useState<PlayerState | null>(null);
  const [ai, setAiState] = useState<AIState | null>(null);
  const [painNotice, setPainNotice] = useState(false);
  const [view, setView] = useState<"split" | "me" | "trainer">("split");
  const [projector, setProjector] = useState(false); // this window is full screen on a projector/TV
  const [secondScreen, setSecondScreen] = useState(false); // a projector window is connected
  const [trackingText, setTrackingText] = useState<string | null>(null);
  const screenChannel = useRef<BroadcastChannel | null>(null);
  const [hideVideo, setHideVideo] = useState(false);
  const [finished, setFinished] = useState<{ results: StepResult[]; durationSeconds: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mount = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const engine = useRef<SessionEngine | null>(null);
  const trainer = useRef<AITrainer | null>(null);
  const results = useRef<StepResult[]>([]);
  const startedAt = useRef<number | null>(null);
  const advancedFor = useRef<number>(-1);
  const pendingXR = useRef<{ mode: XRMode; session: XRSession } | null>(null);
  const painFlagged = useRef(false);
  const stepIndexRef = useRef(0);

  const usesCamera = guidance !== "human";
  const disciplines = useMemo(() => Array.from(new Set(all.map((s) => s.discipline).filter(Boolean))) as string[], [all]);

  function setGuidance(g: Guidance) {
    setGuidanceState(g);
    if (signedIn) fetch("/api/xr/guidance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guidance: g }) }).catch(() => {});
  }

  // Create the 3D engine (and the AI Trainer) once the player is shown.
  useEffect(() => {
    if (!active || !mount.current) return;
    frame.current?.scrollIntoView({ block: "start" });
    let cancelled = false;
    results.current = [];
    startedAt.current = null;
    advancedFor.current = -1;
    painFlagged.current = false;
    const xrStart = pendingXR.current;
    setView(window.matchMedia("(min-width: 1024px)").matches ? "split" : "me");

    (async () => {
      const [{ SessionEngine }, aiMod] = await Promise.all([import("./engine"), usesCamera && !xrStart ? import("./aiTrainer") : Promise.resolve(null)]);
      if (cancelled || !mount.current) return;
      if (aiMod) {
        const t = new aiMod.AITrainer();
        trainer.current = t;
        t.subscribe(setAiState);
        t.startCamera();
        t.beginStep(plan.steps[0]);
      }
      const e = new SessionEngine(mount.current, plan, {
        onUpdate: setState,
        voice,
        onStep: (index, previous) => {
          const t = trainer.current;
          const r = t ? t.endStep() : { exerciseId: plan.steps[previous]?.exerciseId ?? null, name: plan.steps[previous]?.name ?? "", tracked: false, reps: null, heldSeconds: null, target: {}, targetMet: false, trackingQualityPct: null, painReported: false };
          if (r && previous < plan.steps.length) results.current[previous] = r;
          if (index < plan.steps.length) t?.beginStep(plan.steps[index]);
          else {
            const secs = startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : 0;
            t?.stopCamera();
            setFinished({ results: results.current.filter(Boolean), durationSeconds: secs });
          }
        },
      });
      engine.current = e;
      pendingXR.current = null;
      if (xrStart) {
        try { await e.enterXR(xrStart.mode, xrStart.session); } catch (err) { setError(err instanceof Error ? err.message : "Could not start XR."); }
      }
    })();

    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
      trainer.current?.dispose();
      trainer.current = null;
      setAiState(null);
    };
    // plan, guidance and voice are read once at start; voice changes are pushed via setVoice below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => { engine.current?.setVoice(voice); }, [voice]);
  useEffect(() => { import("./engine"); }, []);

  // Keep the AI Trainer in step with pause/resume, and note when the session first starts.
  useEffect(() => {
    if (!state) return;
    stepIndexRef.current = state.stepIndex;
    if (!state.paused && startedAt.current === null) startedAt.current = Date.now();
    if (state.paused) trainer.current?.pause();
    else trainer.current?.resume();
  }, [state?.paused, state]);

  // Show the live count on the panel, speak new cues, and move on when the target is reached.
  const step = state ? plan.steps[Math.min(state.stepIndex, plan.steps.length - 1)] : plan.steps[0];
  useEffect(() => {
    const e = engine.current;
    if (!e || !state || !ai) return;
    let text: string | null = null;
    if (ai.tracking) {
      if (step.reps) text = `Reps ${ai.reps} / ${step.reps}`;
      else if (step.holdSeconds) text = `Held ${ai.heldSeconds}s / ${step.holdSeconds}s`;
      else text = `Reps ${ai.reps}`;
    }
    e.setTrackingText(text);
    setTrackingText(text);
    const done = (step.reps && ai.reps >= step.reps) || (step.holdSeconds && ai.heldSeconds >= step.holdSeconds);
    if (done && !state.paused && advancedFor.current !== state.stepIndex) {
      const idx = state.stepIndex;
      advancedFor.current = idx;
      e.cue("Target reached. Nice work.");
      setTimeout(() => { if (stepIndexRef.current === idx) engine.current?.next(); }, 900);
    }
  }, [ai, state, step]);

  const lastCue = useRef<string | null>(null);
  useEffect(() => {
    if (ai?.cue && ai.cue !== lastCue.current) {
      lastCue.current = ai.cue;
      engine.current?.cue(ai.cue);
    }
  }, [ai?.cue]);

  // Keyboard shortcuts in screen mode.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      // Presentation clickers send PageDown/PageUp and B or "." (blank screen) as well as arrows.
      if (e.key === " " || e.key === "b" || e.key === "B" || e.key === ".") { e.preventDefault(); engine.current?.togglePause(); }
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); engine.current?.next(); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); engine.current?.prev(); }
      if (e.key === "f" || e.key === "F") toggleProjector();
      if (e.key === "Escape" && !document.fullscreenElement) endSession();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  async function start(mode: XRMode | null) {
    setError(null);
    if (isComingSoon(plan.discipline)) return;
    let session: XRSession | undefined;
    if (mode) {
      // Request the headset session straight from the click; browsers refuse it otherwise.
      try {
        if (!navigator.xr) throw new Error("WebXR is not available in this browser.");
        session = await navigator.xr.requestSession(mode, XR_OPTIONS);
      } catch (err) {
        setError(err instanceof Error ? `Could not start ${mode === "immersive-ar" ? "AR" : "VR"}: ${err.message}` : "Could not start XR.");
        return;
      }
    }
    if (active && engine.current) {
      if (mode && session) {
        trainer.current?.stopCamera(); // the camera can't be used while in the headset
        try { await engine.current.enterXR(mode, session); } catch (err) { setError(err instanceof Error ? err.message : "Could not start XR."); }
      }
      return;
    }
    pendingXR.current = mode && session ? { mode, session } : null;
    setFinished(null);
    setActive(true);
  }

  // Projector mode: this window goes full screen with large, room-readable text.
  function toggleProjector() {
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    frame.current?.requestFullscreen().catch(() => setError("Full screen isn't available in this browser."));
  }
  useEffect(() => {
    const onFs = () => {
      const on = !!document.fullscreenElement && document.fullscreenElement === frame.current;
      setProjector(on);
      engine.current?.setPanelVisible(!on);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Second screen: open a projector window and keep it in step over a same-device channel.
  async function sendToSecondScreen() {
    if (typeof BroadcastChannel === "undefined") { setError("Second screen isn't supported in this browser. Use Projector mode instead."); return; }
    screenChannel.current?.close();
    const id = newChannelId();
    const c = new BroadcastChannel(channelName(id));
    screenChannel.current = c;
    c.onmessage = (e: MessageEvent<ProjectorMessage>) => {
      const m = e.data;
      if (m.type === "hello") {
        c.postMessage({ type: "plan", plan } satisfies ProjectorMessage);
        setSecondScreen(true);
      } else if (m.type === "control") {
        if (m.action === "next") engine.current?.next();
        else if (m.action === "prev") engine.current?.prev();
        else engine.current?.togglePause();
      }
    };
    const w = await openProjectorWindow(id);
    if (!w) setError("Your browser blocked the new window. Allow pop-ups for Knightide and try again.");
  }
  function stopSecondScreen() {
    screenChannel.current?.postMessage({ type: "bye" } satisfies ProjectorMessage);
    screenChannel.current?.close();
    screenChannel.current = null;
    setSecondScreen(false);
  }
  useEffect(() => {
    if (!secondScreen || !state) return;
    screenChannel.current?.postMessage({ type: "state", state: { stepIndex: state.stepIndex, remaining: state.remaining, paused: state.paused, done: state.done }, tracking: trackingText } satisfies ProjectorMessage);
  }, [secondScreen, state, trackingText]);
  useEffect(() => () => { screenChannel.current?.postMessage({ type: "bye" }); screenChannel.current?.close(); }, []);
  useEffect(() => { if (!active) stopSecondScreen(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [active]);

  function stop() {
    setActive(false);
    setState(null);
    setPainNotice(false);
  }

  // Ending early still offers the check-in if any training happened.
  function endSession() {
    if (startedAt.current !== null) {
      const idx = stepIndexRef.current;
      const r = trainer.current?.endStep();
      if (r) results.current[idx] = r;
      else if (plan.steps[idx]) results.current[idx] = { exerciseId: plan.steps[idx].exerciseId ?? null, name: plan.steps[idx].name, tracked: false, reps: null, heldSeconds: null, target: {}, targetMet: false, trackingQualityPct: null, painReported: false };
      trainer.current?.stopCamera();
      setFinished({ results: results.current.filter(Boolean), durationSeconds: Math.round((Date.now() - startedAt.current) / 1000) });
      return;
    }
    stop();
  }

  function reportPain() {
    painFlagged.current = true;
    trainer.current?.reportPain();
    engine.current?.pause();
    setPainNotice(true);
  }

  const locked = isComingSoon(plan.discipline);
  const canStart = !locked && ack && (!usesCamera || cameraOk);
  const visible = discipline === "all" ? null : discipline;

  if (finished) {
    return (
      <CompletionForm
        plan={plan} guidance={guidance} results={finished.results} durationSeconds={finished.durationSeconds}
        signedIn={signedIn} painFlagged={painFlagged.current}
        onClose={() => { setFinished(null); stop(); }}
      />
    );
  }

  if (!active) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          {disciplines.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter by discipline">
              {["all", ...disciplines].map((d) => (
                <button key={d} type="button" onClick={() => setDiscipline(d)} aria-pressed={discipline === d}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${discipline === d ? "border-lime-500 text-lime-400" : "border-ink-600 text-mist-400 hover:text-mist-100"}`}>
                  {d === "all" ? "All" : DISCIPLINE_LABEL[d] ?? d}
                </button>
              ))}
            </div>
          )}
          {groups.map((g) => {
            const list = g.sessions.filter((s) => !visible || s.discipline === visible);
            if (!list.length) return null;
            return (
              <section key={g.title} className="mb-8">
                <h2 className="font-display text-2xl">{g.title}</h2>
                {g.description && <p className="mt-1 text-sm text-mist-400">{g.description}</p>}
                <div className="mt-4 grid gap-3">
                  {list.map((s) => {
                    const coachNote = s.source?.kind === "program" ? s.source.coachNote : null;
                    if (isComingSoon(s.discipline)) {
                      return (
                        <div key={s.slug} aria-disabled="true" className="card cursor-not-allowed text-left opacity-60">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-display text-lg uppercase">{s.title}</h3>
                            <span className="rounded-full border border-amber-500 px-2.5 py-0.5 text-xs font-semibold text-amber-500">Locked · Coming soon</span>
                          </div>
                          <p className="mt-2 text-sm text-mist-400">{DISCIPLINE_LABEL[s.discipline ?? ""] ?? "This"} training is coming soon. We&apos;re building it as its own sport.</p>
                        </div>
                      );
                    }
                    return (
                      <button key={s.slug} type="button" onClick={() => setPlan(s)} aria-pressed={plan.slug === s.slug}
                        className={`card text-left transition ${plan.slug === s.slug ? "border-lime-500" : "hover:border-ink-500"}`}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-lg uppercase">{s.title}</h3>
                          <span className="text-xs font-semibold text-amber-500">
                            {[mins(totalSeconds(s)), s.discipline ? DISCIPLINE_LABEL[s.discipline] : null, s.level, s.impact ? `${s.impact} impact` : null, s.seated ? "Seated" : null].filter(Boolean).join(" · ")}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-mist-400">{s.summary}</p>
                        {coachNote && <p className="mt-2 text-sm text-mist-200">Trainer note: {coachNote}</p>}
                        <p className="mt-2 text-xs text-mist-500">Space: {s.space}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {!signedIn && (
            <p className="text-sm text-mist-400">
              This is a free demo. <Link href="/access#join" className="font-semibold text-lime-500 hover:text-lime-400">Become a member</Link> for every session, Human Trainers and progress tracking.
            </p>
          )}
        </div>

        <div className="card h-fit lg:sticky lg:top-28">
          <h2 className="font-display text-xl uppercase">Who guides this session?</h2>
          <div className="mt-3 grid gap-2" role="radiogroup" aria-label="Guidance">
            {GUIDANCE.map((g) => (
              <label key={g.id} className={`flex cursor-pointer gap-3 rounded-sm border p-3 ${guidance === g.id ? "border-lime-500 bg-ink-900" : "border-ink-600"}`}>
                <input type="radio" name="guidance" value={g.id} checked={guidance === g.id} onChange={() => setGuidance(g.id)} className="mt-1 accent-lime-500" />
                <span>
                  <span className="block text-sm font-semibold text-mist-100">{g.label}</span>
                  <span className="block text-xs text-mist-400">{g.body}</span>
                </span>
              </label>
            ))}
          </div>
          {guidance !== "ai" && !hasCoach && (
            <p className="mt-3 text-xs text-mist-400">
              You&apos;re not connected to a Human Trainer yet, so you&apos;ll follow the 3D trainer&apos;s cues. {signedIn && <Link href="/app/training" className="font-semibold text-lime-500 hover:text-lime-400">Find a trainer</Link>}
            </p>
          )}
          {usesCamera && (
            <label className="mt-4 flex items-start gap-3 text-sm text-mist-100">
              <input type="checkbox" checked={cameraOk} onChange={(e) => setCameraOk(e.target.checked)} className="mt-1 h-4 w-4 accent-lime-500" />
              <span>
                Use my camera for movement tracking.
                <span className="block text-xs text-mist-400">Pose detection runs on this device. Video is never recorded, stored or sent; only counts and timings are saved. Works in screen sessions, not inside a headset.</span>
              </span>
            </label>
          )}

          <h2 className="mt-6 font-display text-xl uppercase">Before you start</h2>
          <ul className="mt-3 space-y-2 text-sm text-mist-300">
            <li>Clear {plan.space.toLowerCase()}. Move pets, furniture and cables away.</li>
            <li>In a headset, set up your boundary and keep the lime ring around you clear.</li>
            <li>Stop if you feel pain, dizziness or discomfort. Take off the headset straight away if you feel unwell.</li>
            <li>The 3D trainer is a simulated demonstration. It may be inaccurate and is not medical advice.</li>
          </ul>
          <label className="mt-4 flex items-start gap-3 text-sm text-mist-100">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1 h-4 w-4 accent-lime-500" />
            I&apos;ve cleared my space and I&apos;ll train within my limits.
          </label>
          <label className="mt-3 flex items-center gap-3 text-sm text-mist-300">
            <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} className="h-4 w-4 accent-lime-500" />
            Spoken cues
          </label>

          <div className="mt-5 flex flex-col gap-3">
            {locked && <p className="text-sm text-amber-500">This training is locked and coming soon.</p>}
            <button type="button" disabled={!canStart} onClick={() => start(null)} className="btn-primary w-full disabled:opacity-50">
              Start on screen{usesCamera ? " with AI tracking" : ""}
            </button>
            {support.vr && <button type="button" disabled={!ack || locked} onClick={() => start("immersive-vr")} className="btn-secondary w-full disabled:opacity-50">Enter VR</button>}
            {support.ar && <button type="button" disabled={!ack || locked} onClick={() => start("immersive-ar")} className="btn-secondary w-full disabled:opacity-50">Enter AR (see your room)</button>}
          </div>
          {usesCamera && !cameraOk && <p className="mt-2 text-xs text-mist-500">Tick the camera box to start with AI tracking, or choose Human Trainer.</p>}
          {support.checked && !support.vr && !support.ar && (
            <p className="mt-3 text-xs text-mist-500">
              No headset detected in this browser. To train in XR, open this page in the Meta Quest Browser, Safari on Apple Vision Pro or Chrome on Android XR.
            </p>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-danger-text">{error}</p>}
        </div>
      </div>
    );
  }

  const ex = step.exerciseId ? getExercise(step.exerciseId) : undefined;
  const cam = ai?.camera;
  const camMessage = cam?.state === "error" ? CAMERA_MESSAGES[cam.reason] ?? cam.message
    : cam?.state === "starting" ? (cam.step === "camera" ? "Waiting for camera permission…" : "Loading the AI Trainer…")
    : cam?.state === "interrupted" ? "Camera paused." : null;

  const mirror = !!ai && !!trainer.current;
  // Panes keep the same DOM nodes in every view (the 3D canvas lives in one of them); only classes change.
  const pip = "absolute bottom-3 right-3 z-10 h-44 w-32 overflow-hidden rounded-md border border-ink-500 shadow-2xl sm:h-60 sm:w-44 lg:h-72 lg:w-56";
  const stageH = projector ? "h-screen" : "h-[62vh] min-h-[360px]";
  const trainerPane = !mirror || projector ? `relative w-full ${stageH}`
    : view === "split" ? "relative h-[38vh] min-h-[240px] overflow-hidden rounded-md border border-ink-600 lg:h-[62vh] lg:min-h-[420px]"
    : view === "me" ? pip
    : `relative w-full ${stageH}`;
  const mePane = projector ? pip
    : view === "split" ? "relative h-[46vh] min-h-[300px] overflow-hidden rounded-md border border-ink-600 lg:h-[62vh] lg:min-h-[420px]"
    : view === "me" ? `relative w-full ${stageH}`
    : pip;
  const stage = projector ? "relative bg-ink-950"
    : !mirror ? "relative overflow-hidden rounded-md border border-ink-600 bg-ink-950"
    : view === "split" ? "relative grid gap-3 lg:grid-cols-2"
    : "relative overflow-hidden rounded-md border border-ink-600 bg-ink-950";

  return (
    <div>
      <div ref={frame} className={`scroll-mt-28 ${stage}`}>
        <div className={`${trainerPane} bg-ink-950`}>
          <div ref={mount} className="h-full w-full" aria-label={`3D trainer demonstrating ${step.name}`} role="img" />
          {projector && <ProjectorHud plan={plan} state={state} tracking={trackingText} />}
          {projector && (
            <button type="button" onClick={toggleProjector} className="absolute right-4 top-4 z-20 rounded-full bg-ink-950/80 px-4 py-2 text-sm font-semibold text-mist-100 opacity-40 hover:opacity-100">Exit projector mode (Esc)</button>
          )}
          {mirror && !projector && view !== "trainer" && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-ink-950/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest2 text-amber-400 backdrop-blur sm:text-xs">Trainer</span>
          )}
          {state?.inXR && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink-950/80 p-6 text-center text-sm text-mist-300">
              Session running in your headset. Use the panel in front of you to pause or exit.
            </div>
          )}
        </div>
        {mirror && ai && trainer.current && (
          <div className={mePane}>
            <CameraMirror trainer={trainer.current} ai={ai} step={step} hideVideo={hideVideo} compact={projector || view === "trainer"} insetRight={!projector && view === "me"} message={camMessage} />
          </div>
        )}
        {painNotice && (
          <div role="alert" className="absolute inset-x-4 top-4 z-20 rounded-sm border border-amber-500 bg-ink-900/95 p-4 text-sm text-mist-100">
            <p className="font-semibold">Session paused.</p>
            <p className="mt-1 text-mist-300">Stop the movement that hurt. If pain is sharp or doesn&apos;t ease, end the session and seek advice from a qualified health professional.</p>
            <div className="mt-3 flex gap-3">
              <button type="button" className="btn-secondary" onClick={() => setPainNotice(false)}>Continue carefully</button>
              <button type="button" className="btn-primary" onClick={() => engine.current?.next() }>Skip this exercise</button>
            </div>
          </div>
        )}
      </div>

      {ai && (
        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Camera view">
          <div className="flex overflow-hidden rounded-full border border-ink-600" role="group" aria-label="Layout">
            {([["split", "Side by side"], ["me", "Me big"], ["trainer", "Trainer big"]] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id}
                className={`px-3 py-1.5 text-xs font-semibold ${view === id ? "bg-lime-500 text-ink-950" : "text-mist-300 hover:text-mist-100"}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setHideVideo((h) => !h)} aria-pressed={hideVideo}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${hideVideo ? "border-lime-500 text-lime-400" : "border-ink-600 text-mist-300 hover:text-mist-100"}`}>
            {hideVideo ? "Show my video" : "Skeleton only"}
          </button>
          <button type="button" onClick={reportPain} className="rounded-full border border-ink-600 px-3 py-1.5 text-xs font-semibold text-mist-300 hover:text-mist-100">I feel pain</button>
          <span className="text-xs text-mist-500">{ex?.camera ?? "Your video stays on this device. Nothing is recorded or sent."}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div aria-live="polite">
          <div className="text-xs font-semibold uppercase tracking-widest2 text-amber-500">
            {plan.title} · Step {(state?.stepIndex ?? 0) + 1} of {plan.steps.length} · {GUIDANCE.find((g) => g.id === guidance)?.label}
          </div>
          <div className="mt-1 font-display text-2xl uppercase">{state?.done ? "Session complete" : step.name}</div>
          <p className="mt-1 max-w-xl text-sm text-mist-400">{state?.done ? "Great work." : step.cue}</p>
        </div>
        <div className="font-display text-5xl text-lime-500 tabular-nums" aria-label="Time remaining in this step">{state ? clock(state.remaining) : "0:00"}</div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => engine.current?.prev()} className="btn-secondary">Back</button>
        <button type="button" onClick={() => engine.current?.togglePause()} className="btn-primary">
          {state?.done ? "Restart" : state?.paused ? "Start / Resume" : "Pause"}
        </button>
        <button type="button" onClick={() => engine.current?.next()} className="btn-secondary">Next</button>
        {!ai && <button type="button" onClick={reportPain} className="btn-secondary">I feel pain</button>}
        {support.vr && !state?.inXR && <button type="button" onClick={() => start("immersive-vr")} className="btn-secondary">Enter VR</button>}
        {support.ar && !state?.inXR && <button type="button" onClick={() => start("immersive-ar")} className="btn-secondary">Enter AR</button>}
        {!state?.inXR && <button type="button" onClick={toggleProjector} className="btn-secondary">Projector mode</button>}
        {!state?.inXR && (secondScreen
          ? <button type="button" onClick={stopSecondScreen} className="btn-secondary">Stop second screen</button>
          : <button type="button" onClick={sendToSecondScreen} className="btn-secondary">Send to second screen</button>)}
        <button type="button" onClick={endSession} className="btn-secondary">End session</button>
      </div>
      {secondScreen && <p className="mt-3 text-sm text-lime-400">Second screen connected. Control the session here or with a clicker on either screen.</p>}
      <p className="mt-3 text-xs text-mist-500">
        Drag to look around the trainer. Keyboard or presentation clicker: Space or B to pause, arrows or Page Up/Down for back and next, F for projector mode, Esc to end. Simulated demonstration. May be inaccurate. Not medical advice.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-danger-text">{error}</p>}
    </div>
  );
}
