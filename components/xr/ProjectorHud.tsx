"use client";

import type { XRSessionPlan } from "@/lib/xr/sessions";
import type { PlayerState } from "./engine";

const clock = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, "0")}`;

// Big-screen overlay for projectors and TVs: large type readable from the back of a room.
export default function ProjectorHud({ plan, state, tracking }: {
  plan: XRSessionPlan; state: Pick<PlayerState, "stepIndex" | "remaining" | "paused" | "done"> | null; tracking: string | null;
}) {
  const i = Math.min(state?.stepIndex ?? 0, plan.steps.length - 1);
  const step = plan.steps[i];
  const next = plan.steps[i + 1];
  const total = plan.steps.reduce((n, s) => n + s.seconds, 0) || 1;
  const done = plan.steps.slice(0, i).reduce((n, s) => n + s.seconds, 0) + (step.seconds - (state?.remaining ?? step.seconds));
  const pct = state?.done ? 100 : Math.min(100, Math.round((done / total) * 100));

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-[3vmin] text-mist-100">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-[2vmin] font-semibold uppercase tracking-widest2 text-lime-400">Knightide · {plan.title}</div>
          <div className="mt-[0.5vmin] text-[1.8vmin] font-semibold uppercase tracking-widest2 text-amber-400">
            {state?.done ? "Session complete" : `Step ${i + 1} of ${plan.steps.length}`}
          </div>
        </div>
        {state?.paused && !state.done && (
          <div className="rounded-full bg-amber-500 px-[2vmin] py-[0.8vmin] text-[2vmin] font-bold uppercase tracking-widest2 text-ink-950">Paused</div>
        )}
      </div>

      <div className="flex items-end justify-between gap-[4vmin]">
        <div className="max-w-[60%] rounded-md bg-ink-950/70 p-[2.5vmin] backdrop-blur">
          <div className="font-display text-[7vmin] uppercase leading-none">{state?.done ? "Great work" : step.name}</div>
          {!state?.done && <p className="mt-[1.5vmin] text-[2.4vmin] leading-snug text-mist-300">{step.cue}</p>}
          {tracking && !state?.done && <div className="mt-[1.5vmin] font-display text-[5vmin] tabular-nums text-lime-400">{tracking}</div>}
          {next && !state?.done && <div className="mt-[1.5vmin] text-[2vmin] uppercase tracking-widest2 text-mist-500">Next: {next.name}</div>}
        </div>
        <div className="rounded-md bg-ink-950/70 px-[3vmin] py-[1.5vmin] text-right backdrop-blur">
          <div className="font-display text-[13vmin] leading-none tabular-nums text-lime-400">{state?.done ? "0:00" : clock(state?.remaining ?? step.seconds)}</div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[0.8vmin] bg-ink-800">
        <div className="h-full bg-lime-500 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
