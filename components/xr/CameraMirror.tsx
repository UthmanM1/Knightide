"use client";

import { useEffect, useRef, useState } from "react";
import type { Step } from "@/lib/xr/sessions";
import { SKELETON, type AIState, type AITrainer } from "./aiTrainer";

// The member's mirror: their own camera feed, flipped like a mirror, with the tracked skeleton
// drawn over it and the live count on top. Frames stay on this device: the <video> only plays the
// local stream and nothing is recorded, stored or sent.

const JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
const LIME = "#c8f31d";
const AMBER = "#e3b877";

const QUALITY: Record<string, string> = {
  out_of_frame: "Step back so your whole body is in view",
  low_light: "Too dark to track. Add some light",
  lost: "Tracking lost. Move back into view",
  poor_connection: "Tracking is struggling. Close other apps",
};

export default function CameraMirror({ trainer, ai, step, hideVideo, compact = false, message, insetRight = false }: {
  trainer: AITrainer; ai: AIState; step: Step; hideVideo: boolean; compact?: boolean; message?: string | null;
  /** Leave room on the right for the trainer picture-in-picture. */
  insetRight?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const warn = useRef(false);
  const showGuide = useRef(true);
  const [flash, setFlash] = useState(false);
  const lastReps = useRef(0);

  const running = ai.camera.state === "running";
  const stream = running ? trainer.mediaStream : null;
  const quality = ai.quality && QUALITY[ai.quality] ? QUALITY[ai.quality] : null;
  warn.current = !!quality;
  showGuide.current = running && ai.tracking && (!ai.live || ai.quality === "out_of_frame" || ai.quality === "lost");

  // Play the local camera stream in the mirror.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (v.srcObject !== stream) v.srcObject = stream;
    if (stream) v.play().catch(() => {});
  }, [stream]);

  // Pulse the frame on every new rep.
  useEffect(() => {
    if (ai.reps > lastReps.current) {
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 450);
      lastReps.current = ai.reps;
      return () => clearTimeout(t);
    }
    lastReps.current = ai.reps;
  }, [ai.reps]);

  // Draw the skeleton over the video, matching how the video is fitted (object-contain).
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = canvas.current, b = box.current;
      const ctx = c?.getContext("2d");
      if (!c || !b || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = b.clientWidth, ch = b.clientHeight;
      if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) {
        c.width = Math.round(cw * dpr);
        c.height = Math.round(ch * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const v = video.current;
      const aspect = v && v.videoWidth ? v.videoWidth / v.videoHeight : trainer.latestAspect || 4 / 3;
      // object-contain: the whole camera frame is shown (head to feet), centred.
      const dw = Math.min(cw, ch * aspect), dh = dw / aspect;
      const ox = (cw - dw) / 2, oy = (ch - dh) / 2;
      const px = (x: number) => ox + (1 - x) * dw; // mirrored
      const py = (y: number) => oy + y * dh;

      if (showGuide.current) {
        // Framing guide: where to stand so the whole body is visible.
        const gh = dh * 0.86, gw = Math.min(dw * 0.5, gh * 0.42);
        const gx = (cw - gw) / 2, gy = oy + (dh - gh) / 2;
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.roundRect(gx, gy, gw, gh, 24);
        ctx.stroke();
        ctx.restore();
      }

      const pose = trainer.latestPose;
      if (!pose) return;
      const color = warn.current ? AMBER : LIME;
      const scale = compact ? 0.6 : 1;
      ctx.lineCap = "round";
      ctx.shadowColor = color;
      ctx.shadowBlur = 12 * scale;
      ctx.strokeStyle = color;
      ctx.lineWidth = 5 * scale;
      for (const [a, bIdx] of SKELETON) {
        const p = pose[a], q = pose[bIdx];
        if (!p || !q || p.visibility < 0.5 || q.visibility < 0.5) continue;
        ctx.beginPath();
        ctx.moveTo(px(p.x), py(p.y));
        ctx.lineTo(px(q.x), py(q.y));
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      for (const i of JOINTS) {
        const p = pose[i];
        if (!p || p.visibility < 0.5) continue;
        ctx.beginPath();
        ctx.arc(px(p.x), py(p.y), 6 * scale, 0, Math.PI * 2);
        ctx.fillStyle = "#07090a";
        ctx.fill();
        ctx.lineWidth = 2.5 * scale;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [trainer, compact]);

  const holdPct = step.holdSeconds ? Math.min(100, Math.round((ai.heldSeconds / step.holdSeconds) * 100)) : 0;
  const status = !running ? "Camera off" : !ai.tracking ? "Mirror" : ai.live ? "Tracking" : "Get in position";

  return (
    <div
      ref={box}
      className={`relative h-full w-full overflow-hidden bg-ink-950 transition-shadow duration-300 ${flash ? "shadow-[inset_0_0_0_4px_#c8f31d]" : ""}`}
      role="img"
      aria-label="Your camera mirror with your tracked movement drawn over it"
    >
      <video
        ref={video}
        muted
        playsInline
        autoPlay
        className={`absolute inset-0 h-full w-full -scale-x-100 object-contain transition-opacity ${hideVideo || !stream ? "opacity-0" : "opacity-100"}`}
      />
      {hideVideo && stream && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#1a1f17_0%,#07090a_75%)]" />}
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Status and privacy */}
      <div className={`absolute left-3 top-3 flex items-center gap-2 rounded-full bg-ink-950/75 px-3 py-1 font-semibold uppercase tracking-widest2 backdrop-blur ${compact ? "text-[10px]" : "text-xs"}`}>
        <span className={`h-2 w-2 rounded-full ${running && ai.live ? "animate-pulse bg-lime-400" : running ? "bg-amber-400" : "bg-mist-500"}`} />
        <span className={running && ai.live ? "text-lime-400" : "text-mist-100"}>{status}</span>
      </div>
      {!compact && running && (
        <div className="absolute right-3 top-3 rounded-full bg-ink-950/75 px-3 py-1 text-[11px] text-mist-300 backdrop-blur">
          On this device only
        </div>
      )}

      {/* Starting, errors and position hints */}
      {(message || (!running && !message)) && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <p className={`max-w-xs text-mist-100 ${compact ? "text-xs" : "text-sm"}`}>{message ?? "Starting camera…"}</p>
        </div>
      )}
      {running && ai.tracking && (quality || !ai.live) && !compact && (
        <div className="absolute inset-x-0 top-14 flex justify-center px-4">
          <p className={`rounded-full px-4 py-1.5 text-sm font-medium backdrop-blur ${quality ? "bg-amber-500/90 text-ink-950" : "bg-ink-950/75 text-mist-100"}`}>
            {quality ?? "Stand inside the frame so the camera sees your whole body"}
          </p>
        </div>
      )}

      {/* Live count */}
      {running && ai.tracking && (
        <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 via-ink-950/50 to-transparent ${compact ? "p-2" : "p-4 pt-10"} ${insetRight ? "pr-40 sm:pr-52 lg:pr-64" : ""}`}>
          {ai.cue && !compact && (
            <p className="mb-3 inline-block rounded-sm bg-ink-950/80 px-3 py-1.5 text-sm text-mist-100 backdrop-blur" aria-live="polite">{ai.cue}</p>
          )}
          {step.holdSeconds ? (
            <div>
              <div className={`font-display tabular-nums text-lime-400 ${compact ? "text-2xl" : "text-5xl"}`} aria-live="polite">
                {ai.heldSeconds}s<span className="text-mist-400"> / {step.holdSeconds}s</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-700">
                <div className="h-full rounded-full bg-lime-400 transition-[width] duration-300" style={{ width: `${holdPct}%` }} />
              </div>
            </div>
          ) : (
            <div className={`font-display tabular-nums ${compact ? "text-2xl" : "text-6xl"} ${flash ? "text-white" : "text-lime-400"}`} aria-live="polite">
              {ai.reps}
              {step.reps ? <span className="text-mist-400"> / {step.reps}</span> : null}
              <span className={`ml-2 font-sans font-semibold uppercase tracking-widest2 text-mist-300 ${compact ? "text-[10px]" : "text-sm"}`}>reps</span>
            </div>
          )}
        </div>
      )}
      {running && !ai.tracking && !compact && (
        <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 to-transparent p-4 pt-10 ${insetRight ? "pr-40 sm:pr-52 lg:pr-64" : ""}`}>
          <p className="text-sm text-mist-100">Check your form against the trainer. This exercise isn&apos;t counted by the camera.</p>
        </div>
      )}
    </div>
  );
}
