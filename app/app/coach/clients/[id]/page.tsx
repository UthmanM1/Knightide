import { notFound, redirect } from "next/navigation";
import PageTitle from "@/components/app/PageTitle";
import { AssignForm, ConfirmButton } from "@/components/coach/Actions";
import { getMember, fmtDate } from "@/lib/member";
import { getCoach } from "@/lib/coach";

export const metadata = { title: "Client | Knightide" };

type StepResult = { name: string; tracked: boolean; reps: number | null; heldSeconds: number | null; targetReps: number | null; targetHoldSeconds: number | null; trackingQualityPct: number | null; painReported: boolean };
const GUIDE: Record<string, string> = { human: "Human Trainer", ai: "AI Trainer", mixed: "Both" };

export default async function ClientPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { supabase, user } = await getMember();
  if (!(await getCoach(supabase, user))) redirect("/app/coach");
  const { data: link } = await supabase.from("coach_clients").select("id, client_id, invite_email, status, accepted_at").eq("id", params.id).eq("coach_id", user.id).maybeSingle();
  if (!link || link.status !== "active" || !link.client_id) notFound();

  const [programs, assignments, completions, profile] = await Promise.all([
    supabase.from("xr_programs").select("id, title").eq("coach_id", user.id).eq("is_archived", false).order("title"),
    supabase.from("xr_assignments").select("id, note, created_at, program:xr_programs(title)").eq("coach_id", user.id).eq("client_id", link.client_id).eq("is_archived", false).order("created_at", { ascending: false }),
    supabase.from("xr_completions").select("*").eq("user_id", link.client_id).order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("full_name, experience_level").eq("id", link.client_id).maybeSingle(),
  ]);

  return (
    <>
      <PageTitle title={profile.data?.full_name || link.invite_email} description={`Client since ${fmtDate(link.accepted_at)}${profile.data?.experience_level ? ` · ${profile.data.experience_level}` : ""}`} />

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <section>
          <h2 className="font-display text-2xl">Completed sessions</h2>
          {completions.data?.length ? (
            <ul className="mt-4 space-y-3">
              {completions.data.map((c) => {
                const steps = (c.step_results as StepResult[]) ?? [];
                const tracked = steps.filter((s) => s.tracked);
                return (
                  <li key={c.id} className="card">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg uppercase">{c.title}</h3>
                      <span className="text-xs text-mist-500">{fmtDate(c.created_at, true)}</span>
                    </div>
                    <p className="mt-1 text-sm text-mist-300">
                      {GUIDE[c.guidance]} · {Math.round(c.duration_seconds / 60)} min · {c.steps_completed}/{c.steps_total} steps{c.rpe ? ` · effort ${c.rpe}/10` : ""}
                    </p>
                    {c.pain && <p className="mt-2 text-sm font-semibold text-amber-400">Pain or discomfort reported</p>}
                    {c.note && <p className="mt-2 rounded-sm bg-ink-900 px-3 py-2 text-sm text-mist-100">&ldquo;{c.note}&rdquo;</p>}
                    {tracked.length > 0 && (
                      <ul className="mt-3 space-y-1 text-xs text-mist-400">
                        {tracked.map((s, i) => (
                          <li key={i} className="flex justify-between gap-2">
                            <span>{s.name}</span>
                            <span className="tabular-nums text-mist-200">
                              {s.reps !== null ? `${s.reps}${s.targetReps ? `/${s.targetReps}` : ""} reps` : `${s.heldSeconds ?? 0}s${s.targetHoldSeconds ? `/${s.targetHoldSeconds}s` : ""}`}
                              {s.trackingQualityPct !== null ? ` · ${s.trackingQualityPct}% tracked` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-mist-400">No completed sessions yet.</p>
          )}
          <p className="mt-4 text-xs text-mist-500">AI counts come from the client&apos;s camera on their device and may be inaccurate. You never receive video.</p>
        </section>

        <aside className="space-y-6">
          <div className="card">
            <h2 className="font-display text-lg uppercase">Assign a session</h2>
            <div className="mt-3"><AssignForm clientId={link.client_id} programs={programs.data ?? []} /></div>
          </div>
          <div className="card">
            <h2 className="font-display text-lg uppercase">Assigned</h2>
            {assignments.data?.length ? (
              <ul className="mt-3 space-y-3">
                {assignments.data.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-2 text-sm">
                    <span>
                      <span className="block text-mist-100">{(a.program as unknown as { title: string } | null)?.title ?? "Session"}</span>
                      <span className="block text-xs text-mist-500">{fmtDate(a.created_at)}{a.note ? ` · ${a.note}` : ""}</span>
                    </span>
                    <ConfirmButton url={`/api/coach/assignments/${a.id}`} label="Remove" confirmText="Remove this session from the client's list?" className="btn-secondary px-2 py-1 text-xs" />
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-mist-400">Nothing assigned yet.</p>}
          </div>
          <ConfirmButton url={`/api/coach/clients/${link.id}`} label="End coaching connection" confirmText="End this connection? They'll no longer see your sessions and you'll no longer see their results." redirectTo="/app/coach" />
        </aside>
      </div>
    </>
  );
}
