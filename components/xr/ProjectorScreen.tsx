"use client";

import { useEffect, useRef, useState } from "react";
import type { XRSessionPlan } from "@/lib/xr/sessions";
import type { PlayerState, SessionEngine } from "./engine";
import ProjectorHud from "./ProjectorHud";
import { channelName, type ProjectorMessage } from "./projector";

type S = Pick<PlayerState, "stepIndex" | "remaining" | "paused" | "done">;

export default function ProjectorScreen({ channel }: { channel: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const engine = useRef<SessionEngine | null>(null);
  const bc = useRef<BroadcastChannel | null>(null);
  const [plan, setPlan] = useState<XRSessionPlan | null>(null);
  const [state, setState] = useState<S | null>(null);
  const [tracking, setTracking] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [lost, setLost] = useState(false);
  const [idle, setIdle] = useState(false);
  const havePlan = useRef(false);

  // Listen to the controlling window.
  useEffect(() => {
    if (!channel || typeof BroadcastChannel === "undefined") { setLost(true); return; }
    const c = new BroadcastChannel(channelName(channel));
    bc.current = c;
    c.onmessage = (e: MessageEvent<ProjectorMessage>) => {
      const m = e.data;
      if (m.type === "plan") { havePlan.current = true; setLost(false); setPlan(m.plan); }
      else if (m.type === "state") { setLost(false); setState(m.state); setTracking(m.tracking); engine.current?.follow(m.state); }
      else if (m.type === "bye") setLost(true);
    };
    c.postMessage({ type: "hello" } satisfies ProjectorMessage);
    const t = setTimeout(() => { if (!havePlan.current) setLost(true); }, 6000);
    return () => { clearTimeout(t); c.close(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel]);

  // Build the 3D trainer once the plan arrives. Voice stays on the laptop.
  useEffect(() => {
    if (!plan || !mount.current) return;
    setLost(false);
    let cancelled = false;
    import("./engine").then(({ SessionEngine }) => {
      if (cancelled || !mount.current) return;
      engine.current = new SessionEngine(mount.current, plan, { onUpdate: () => {}, voice: false, follower: true });
      engine.current.setPanelVisible(false);
      if (state) engine.current.follow(state);
    });
    return () => { cancelled = true; engine.current?.dispose(); engine.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  useEffect(() => {
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    // Clicker / keyboard on the projector window controls the session too.
    const onKey = (e: KeyboardEvent) => {
      const send = (action: "next" | "prev" | "pause") => bc.current?.postMessage({ type: "control", action } satisfies ProjectorMessage);
      if (["ArrowRight", "PageDown"].includes(e.key)) send("next");
      else if (["ArrowLeft", "PageUp"].includes(e.key)) send("prev");
      else if ([" ", "b", "B", "."].includes(e.key)) { e.preventDefault(); send("pause"); }
      else if (e.key === "f" || e.key === "F") toggleFull();
    };
    window.addEventListener("keydown", onKey);
    // Hide the cursor when the mouse is still.
    let t: ReturnType<typeof setTimeout>;
    const onMove = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 2500); };
    window.addEventListener("mousemove", onMove);
    onMove();
    return () => { document.removeEventListener("fullscreenchange", onFs); window.removeEventListener("keydown", onKey); window.removeEventListener("mousemove", onMove); clearTimeout(t); };
  }, []);

  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }

  return (
    <div className={`fixed inset-0 z-[200] bg-ink-950 ${idle && full ? "cursor-none" : ""}`}>
      <div ref={mount} className="absolute inset-0" aria-label="3D trainer" role="img" />
      {plan && <ProjectorHud plan={plan} state={state} tracking={tracking} />}
      {!full && plan && (
        <button type="button" onClick={toggleFull} className="btn-primary absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-8 py-4 text-lg">
          Click to go full screen
        </button>
      )}
      {!plan && (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
          <div className="max-w-md">
            <div className="text-sm font-semibold uppercase tracking-widest2 text-lime-400">Knightide projector</div>
            <p className="mt-4 text-lg text-mist-100">
              {lost ? "This screen isn't connected to a session. Start a session on your laptop and choose Send to second screen." : "Connecting to your session…"}
            </p>
          </div>
        </div>
      )}
      {lost && plan && (
        <div className="absolute inset-x-0 top-0 bg-amber-500 p-3 text-center text-sm font-semibold text-ink-950">The session on your laptop has ended or was closed.</div>
      )}
    </div>
  );
}
