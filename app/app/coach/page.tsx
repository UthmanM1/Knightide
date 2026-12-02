import Link from "next/link";
import PageTitle from "@/components/app/PageTitle";
import { InviteForm } from "@/components/coach/Actions";
import { getMember, fmtDate } from "@/lib/member";
import { getCoach } from "@/lib/coach";
import { DISCIPLINE_LABEL } from "@/lib/xr/library";

export const metadata = { title: "Coach | Knightide" };

export default async function CoachHome() {
  const { supabase, user } = await getMember();
  const coach = await getCoach(supabase, user);

  if (!coach) {
    return (
      <>
        <PageTitle title="Coach tools" description="Build sessions, manage clients and see how their training is going." />
        <div className="card max-w-2xl">
          <h2 className="font-display text-xl uppercase">For verified Human Trainers</h2>
          <p className="mt-2 text-sm text-mist-300">
            Coach tools open once your trainer profile and qualifications have been verified by the Knightide team.
            Verified trainers can build XR and screen sessions with the 3D trainer and AI tracking, invite clients and see their results.
          </p>
          <Link href="/support" className="btn-primary mt-4 inline-flex">Apply to coach on Knightide</Link>
        </div>
      </>
    );
  }

  const [programs, clients, recent] = await Promise.all([
    supabase.from("xr_programs").select("id, title, discipline, level, steps, updated_at").eq("coach_id", user.id).eq("is_archived", false).order("updated_at", { ascending: false }),
    supabase.from("coach_clients").select("id, client_id, invite_email, status, created_at, accepted_at").eq("coach_id", user.id).neq("status", "ended").order("created_at", { ascending: false }),
    supabase.from("xr_completions").select("id, user_id, title, guidance, rpe, pain, steps_completed, steps_total, created_at").order("created_at", { ascending: false }).limit(10),
  ]);
  const emailFor = new Map((clients.data ?? []).filter((c) => c.client_id).map((c) => [c.client_id as string, c.invite_email]));

  return (
    <>
      <PageTitle title={`Coach · ${coach.full_name}`} description="Build sessions, manage clients and see how their training is going." />

      <section className="mb-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl">Your sessions</h2>
          <Link href="/app/coach/sessions/new" className="btn-primary">New session</Link>
        </div>
        {programs.data?.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {programs.data.map((p) => (
              <Link key={p.id} href={`/app/coach/sessions/${p.id}`} className="card hover:border-ink-500">
                <h3 className="font-display text-lg uppercase">{p.title}</h3>
                <p className="mt-1 text-xs text-amber-500">{[DISCIPLINE_LABEL[p.discipline] ?? p.discipline, p.level, `${Array.isArray(p.steps) ? p.steps.length : 0} steps`].join(" · ")}</p>
                <p className="mt-2 text-xs text-mist-500">Updated {fmtDate(p.updated_at)}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-mist-400">No sessions yet. Create one from the exercise library.</p>
        )}
      </section>

      <section className="mb-10">
        <h2 className="font-display text-2xl">Clients</h2>
        <div className="card mt-4"><InviteForm /></div>
        {clients.data?.length ? (
          <ul className="mt-4 divide-y divide-ink-700 rounded-md border border-ink-700">
            {clients.data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="text-sm text-mist-100">{c.invite_email}</div>
                  <div className="text-xs text-mist-500">{c.status === "active" ? `Client since ${fmtDate(c.accepted_at)}` : `Invited ${fmtDate(c.created_at)}, waiting to accept`}</div>
                </div>
                {c.status === "active" && c.client_id ? (
                  <Link href={`/app/coach/clients/${c.id}`} className="btn-secondary">Open</Link>
                ) : (
                  <span className="text-xs font-semibold text-amber-500">Invited</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-mist-400">Invite your first client by email. They accept from their Knightide account.</p>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl">Recent client activity</h2>
        {recent.data?.length ? (
          <ul className="mt-4 divide-y divide-ink-700 rounded-md border border-ink-700">
            {recent.data.filter((r) => r.user_id !== user.id).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="text-mist-100">{emailFor.get(r.user_id) ?? "Client"} · {r.title}</span>
                <span className="text-xs text-mist-400">
                  {r.steps_completed}/{r.steps_total} steps{r.rpe ? ` · effort ${r.rpe}/10` : ""}{r.pain ? " · " : ""}{r.pain && <span className="text-amber-400">pain reported</span>} · {fmtDate(r.created_at, true)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-mist-400">When clients finish sessions, their results appear here.</p>
        )}
      </section>
    </>
  );
}
