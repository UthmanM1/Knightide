"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { totalSeconds, type XRSessionPlan } from "@/lib/xr/sessions";
import type { PlayerState, SessionEngine, XRMode } from "./engine";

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

const mins = (s: number) => `${Math.round(s / 60)} min`;

export default function XRPlayer({ sessions, signedIn }: { sessions: XRSessionPlan[]; signedIn: boolean }) {
  const support = useXRSupport();
  const [plan, setPlan] = useState<XRSessionPlan>(sessions[0]);
  const [ack, setAck] = useState(false);
  const [voice, setVoice] = useState(true);
  const [active, setActive] = useState(false);
  const [state, setState] = useState<PlayerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mount = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const engine = useRef<SessionEngine | null>(null);
  const pendingXR = useRef<{ mode: XRMode; session: XRSession } | null>(null);

  // Create the 3D engine once the player is shown.
  useEffect(() => {
    if (!active || !mount.current) return;
    frame.current?.scrollIntoView({ block: "start" });
    let cancelled = false;
    import("./engine").then(async ({ SessionEngine }) => {
      if (cancelled || !mount.current) return;
      const e = new SessionEngine(mount.current, plan, { onUpdate: setState, voice });
      engine.current = e;
      const pending = pendingXR.current;
      pendingXR.current = null;
      if (pending) {
        try { await e.enterXR(pending.mode, pending.session); } catch (err) { setError(err instanceof Error ? err.message : "Could not start XR."); }
      }
    });
    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
    };
    // plan/voice are read once at start; voice changes are pushed via setVoice below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => { engine.current?.setVoice(voice); }, [voice]);
  useEffect(() => { import("./engine"); }, []);

  // Keyboard shortcuts in screen mode.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === " ") { e.preventDefault(); engine.current?.togglePause(); }
      if (e.key === "ArrowRight") engine.current?.next();
      if (e.key === "ArrowLeft") engine.current?.prev();
      if (e.key === "Escape") stop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  async function start(mode: XRMode | null) {
    setError(null);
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
        try { await engine.current.enterXR(mode, session); } catch (err) { setError(err instanceof Error ? err.message : "Could not start XR."); }
      }
      return;
    }
    pendingXR.current = mode && session ? { mode, session } : null;
    setActive(true);
  }

  function stop() {
    setActive(false);
    setState(null);
  }

  const step = state ? plan.steps[state.stepIndex] : plan.steps[0];

  if (!active) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 className="font-display text-2xl">Choose a session</h2>
          <div className="mt-4 grid gap-3">
            {sessions.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setPlan(s)}
                aria-pressed={plan.slug === s.slug}
                className={`card text-left transition ${plan.slug === s.slug ? "border-lime-500" : "hover:border-ink-500"}`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg uppercase">{s.title}</h3>
                  <span className="text-xs font-semibold text-amber-500">{[mins(totalSeconds(s)), s.level, `${s.impact} impact`, s.seated ? "Seated" : "Standing"].join(" · ")}</span>
                </div>
                <p className="mt-2 text-sm text-mist-400">{s.summary}</p>
                <p className="mt-2 text-xs text-mist-500">Space: {s.space}</p>
              </button>
            ))}
          </div>
          {!signedIn && (
            <p className="mt-4 text-sm text-mist-400">
              This is a free demo. <Link href="/access#subscribe" className="font-semibold text-lime-500 hover:text-lime-400">Become a member</Link> for every session, Human Trainers and progress tracking.
            </p>
          )}
        </div>

        <div className="card h-fit">
          <h2 className="font-display text-xl uppercase">Before you start</h2>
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
            {support.vr && (
              <button type="button" disabled={!ack} onClick={() => start("immersive-vr")} className="btn-primary w-full disabled:opacity-50">Enter VR</button>
            )}
            {support.ar && (
              <button type="button" disabled={!ack} onClick={() => start("immersive-ar")} className="btn-secondary w-full disabled:opacity-50">Enter AR (see your room)</button>
            )}
            <button type="button" disabled={!ack} onClick={() => start(null)} className={`${support.vr ? "btn-secondary" : "btn-primary"} w-full disabled:opacity-50`}>
              Start on screen
            </button>
          </div>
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

  return (
    <div>
      <div ref={frame} className="relative scroll-mt-28 overflow-hidden rounded-md border border-ink-600 bg-ink-950">
        <div ref={mount} className="h-[62vh] min-h-[360px] w-full" aria-label={`3D trainer demonstrating ${step.name}`} role="img" />
        {state?.inXR && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-950/80 text-center text-sm text-mist-300">
            Session running in your headset. Use the panel in front of you to pause or exit.
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div aria-live="polite">
          <div className="text-xs font-semibold uppercase tracking-widest2 text-amber-500">
            {plan.title} · Step {(state?.stepIndex ?? 0) + 1} of {plan.steps.length}
          </div>
          <div className="mt-1 font-display text-2xl uppercase">{state?.done ? "Session complete" : step.name}</div>
          <p className="mt-1 max-w-xl text-sm text-mist-400">{state?.done ? "Great work." : step.cue}</p>
        </div>
        <div className="font-display text-5xl text-lime-500 tabular-nums" aria-label="Time remaining in this step">
          {state ? `${Math.floor(Math.ceil(state.remaining) / 60)}:${String(Math.ceil(state.remaining) % 60).padStart(2, "0")}` : "0:00"}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => engine.current?.prev()} className="btn-secondary">Back</button>
        <button type="button" onClick={() => engine.current?.togglePause()} className="btn-primary">
          {state?.done ? "Restart" : state?.paused ? "Start / Resume" : "Pause"}
        </button>
        <button type="button" onClick={() => engine.current?.next()} className="btn-secondary">Next</button>
        {support.vr && !state?.inXR && <button type="button" onClick={() => start("immersive-vr")} className="btn-secondary">Enter VR</button>}
        {support.ar && !state?.inXR && <button type="button" onClick={() => start("immersive-ar")} className="btn-secondary">Enter AR</button>}
        <button type="button" onClick={stop} className="btn-secondary">End session</button>
      </div>
      <p className="mt-3 text-xs text-mist-500">
        Drag to look around the trainer. Keyboard: Space to pause, arrow keys for back and next, Esc to end. Simulated demonstration. May be inaccurate. Not medical advice.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-danger-text">{error}</p>}
    </div>
  );
}
