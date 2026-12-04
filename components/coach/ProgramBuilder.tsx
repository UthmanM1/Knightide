"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DISCIPLINE_LABEL, LIBRARY, LIBRARY_DISCIPLINES, isComingSoon, type LibraryExercise } from "@/lib/xr/library";
import { REST_ID, type Guidance, type Step } from "@/lib/xr/sessions";

type Draft = {
  title: string;
  summary: string;
  discipline: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  seated: boolean;
  space: string;
  recommendedGuidance: Guidance;
  steps: Step[];
};

const input = "w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-mist-100";
const TRACKING_LABEL: Record<LibraryExercise["tracking"], string> = { camera: "AI counts it", self: "Self-counted", demo: "Demo only" };

function stepFor(e: LibraryExercise): Step {
  return {
    exerciseId: e.id, name: e.name, move: e.move, seconds: e.defaultSeconds, cue: e.cue,
    ...(e.tracking === "camera" && e.target.reps ? { reps: e.target.reps } : {}),
    ...(e.tracking === "camera" && e.target.holdSeconds ? { holdSeconds: e.target.holdSeconds } : {}),
  };
}
const restStep = (): Step => ({ exerciseId: REST_ID, name: "Rest", move: "rest", seconds: 20, cue: "Breathe easy. Shake out your arms and legs." });

export default function ProgramBuilder({ programId, initial }: { programId?: string; initial?: Draft }) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(
    initial ?? { title: "", summary: "", discipline: "general_fitness", level: "Beginner", seated: false, space: "", recommendedGuidance: "mixed", steps: [] }
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIBRARY.filter((e) => !isComingSoon(e.discipline) && (filter === "all" || e.discipline === filter) && (!q || e.name.toLowerCase().includes(q) || e.category.includes(q)));
  }, [query, filter]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD((x) => ({ ...x, [k]: v })); setSaved(false); };
  const setStep = (i: number, patch: Partial<Step>) => set("steps", d.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= d.steps.length) return;
    const next = [...d.steps];
    [next[i], next[j]] = [next[j], next[i]];
    set("steps", next);
  };
  const total = d.steps.reduce((n, s) => n + (Number(s.seconds) || 0), 0);

  async function save() {
    setBusy(true); setError(null);
    const res = await fetch(programId ? `/api/coach/programs/${programId}` : "/api/coach/programs", {
      method: programId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(d),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setError(data.error ?? "Couldn't save. Please try again.");
    setSaved(true);
    if (!programId && data.id) router.replace(`/app/coach/sessions/${data.id}`);
    router.refresh();
  }

  async function archive() {
    if (!programId || !confirm("Archive this session? Clients won't see it any more; past results are kept.")) return;
    const res = await fetch(`/api/coach/programs/${programId}`, { method: "DELETE" });
    if (res.ok) { router.push("/app/coach"); router.refresh(); }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div className="card space-y-4">
          <div>
            <label htmlFor="pb-title" className="mb-1 block text-xs font-semibold text-mist-400">Title</label>
            <input id="pb-title" maxLength={80} value={d.title} onChange={(e) => set("title", e.target.value)} className={input} placeholder="e.g. Week 1: footwork and guard" />
          </div>
          <div>
            <label htmlFor="pb-summary" className="mb-1 block text-xs font-semibold text-mist-400">Summary for your client</label>
            <textarea id="pb-summary" maxLength={400} rows={2} value={d.summary} onChange={(e) => set("summary", e.target.value)} className={input} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pb-disc" className="mb-1 block text-xs font-semibold text-mist-400">Discipline</label>
              <select id="pb-disc" value={d.discipline} onChange={(e) => set("discipline", e.target.value)} className={input}>
                {LIBRARY_DISCIPLINES.map((x) => <option key={x} value={x} disabled={isComingSoon(x)}>{DISCIPLINE_LABEL[x] ?? x}{isComingSoon(x) ? " (coming soon)" : ""}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pb-level" className="mb-1 block text-xs font-semibold text-mist-400">Level</label>
              <select id="pb-level" value={d.level} onChange={(e) => set("level", e.target.value as Draft["level"])} className={input}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </div>
            <div>
              <label htmlFor="pb-guid" className="mb-1 block text-xs font-semibold text-mist-400">Recommended guidance</label>
              <select id="pb-guid" value={d.recommendedGuidance} onChange={(e) => set("recommendedGuidance", e.target.value as Guidance)} className={input}>
                <option value="human">Human Trainer</option><option value="ai">AI Trainer</option><option value="mixed">Both</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label htmlFor="pb-space" className="mb-1 block text-xs font-semibold text-mist-400">Space needed</label>
              <input id="pb-space" maxLength={120} value={d.space} onChange={(e) => set("space", e.target.value)} className={input} placeholder="e.g. 2 m × 2 m clear floor" />
            </div>
            <label className="flex items-center gap-2 pb-2 text-sm text-mist-300">
              <input type="checkbox" checked={d.seated} onChange={(e) => set("seated", e.target.checked)} className="h-4 w-4 accent-lime-500" /> Seated session
            </label>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl uppercase">Steps</h2>
            <span className="text-sm text-mist-400">{d.steps.length} steps · {Math.floor(total / 60)} min {total % 60}s</span>
          </div>
          {d.steps.length === 0 && <p className="mt-3 text-sm text-mist-400">Add exercises from the library.</p>}
          <ol className="mt-3 space-y-3">
            {d.steps.map((s, i) => {
              const ex = LIBRARY.find((e) => e.id === s.exerciseId);
              return (
                <li key={i} className="card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs text-mist-500">{i + 1}.</span> <span className="font-semibold text-mist-100">{s.name}</span>
                      {ex && <span className="ml-2 text-xs text-amber-500">{TRACKING_LABEL[ex.tracking]}</span>}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="btn-secondary px-2 py-1 text-xs" aria-label={`Move ${s.name} up`}>↑</button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === d.steps.length - 1} className="btn-secondary px-2 py-1 text-xs" aria-label={`Move ${s.name} down`}>↓</button>
                      <button type="button" onClick={() => set("steps", d.steps.filter((_, j) => j !== i))} className="btn-secondary px-2 py-1 text-xs" aria-label={`Remove ${s.name}`}>Remove</button>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="text-xs text-mist-400">Time (seconds)
                      <input type="number" min={5} max={900} value={s.seconds} onChange={(e) => setStep(i, { seconds: Number(e.target.value) })} className={`${input} mt-1`} />
                    </label>
                    {ex?.tracking === "camera" && ex.target.reps !== undefined && (
                      <label className="text-xs text-mist-400">Rep target
                        <input type="number" min={1} max={200} value={s.reps ?? ""} onChange={(e) => setStep(i, { reps: e.target.value ? Number(e.target.value) : undefined })} className={`${input} mt-1`} />
                      </label>
                    )}
                    {ex?.tracking === "camera" && ex.target.holdSeconds !== undefined && (
                      <label className="text-xs text-mist-400">Hold target (seconds)
                        <input type="number" min={5} max={600} value={s.holdSeconds ?? ""} onChange={(e) => setStep(i, { holdSeconds: e.target.value ? Number(e.target.value) : undefined })} className={`${input} mt-1`} />
                      </label>
                    )}
                  </div>
                  <label className="mt-3 block text-xs text-mist-400">Your cue
                    <textarea maxLength={240} rows={2} value={s.cue} onChange={(e) => setStep(i, { cue: e.target.value })} className={`${input} mt-1`} />
                  </label>
                </li>
              );
            })}
          </ol>
          <button type="button" onClick={() => set("steps", [...d.steps, restStep()])} className="btn-secondary mt-3">Add rest</button>
        </div>

        {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={busy} className="btn-primary">{busy ? "Saving…" : programId ? "Save changes" : "Save session"}</button>
          {saved && <span className="text-sm text-lime-400">Saved</span>}
          {programId && <button type="button" onClick={archive} className="btn-secondary">Archive</button>}
        </div>
      </div>

      <aside className="card h-fit xl:sticky xl:top-28">
        <h2 className="font-display text-xl uppercase">Exercise library</h2>
        <p className="mt-1 text-xs text-mist-400">The 3D trainer demonstrates every exercise. &quot;AI counts it&quot; exercises are counted or timed from the client&apos;s camera when they choose AI Trainer or Both.</p>
        <input aria-label="Search exercises" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className={`${input} mt-3`} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["all", ...LIBRARY_DISCIPLINES].map((x) => (
            isComingSoon(x) ? (
              <span key={x} aria-disabled="true" title="Coming soon" className="cursor-not-allowed rounded-full border border-ink-700 px-2.5 py-0.5 text-xs text-mist-500">
                {DISCIPLINE_LABEL[x] ?? x} · Coming soon
              </span>
            ) : (
            <button key={x} type="button" onClick={() => setFilter(x)} aria-pressed={filter === x}
              className={`rounded-full border px-2.5 py-0.5 text-xs ${filter === x ? "border-lime-500 text-lime-400" : "border-ink-600 text-mist-400"}`}>
              {x === "all" ? "All" : DISCIPLINE_LABEL[x] ?? x}
            </button>
            )
          ))}
        </div>
        <ul className="mt-3 max-h-[55vh] space-y-1 overflow-y-auto pr-1">
          {results.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => set("steps", [...d.steps, stepFor(e)])} className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-2 text-left hover:bg-ink-800">
                <span>
                  <span className="block text-sm text-mist-100">{e.name}</span>
                  <span className="block text-xs text-mist-500">{DISCIPLINE_LABEL[e.discipline]} · {e.difficulty}</span>
                </span>
                <span className="shrink-0 text-xs text-amber-500">{TRACKING_LABEL[e.tracking]}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
