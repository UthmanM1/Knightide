import Link from "next/link";
import PageTitle from "@/components/app/PageTitle";
import QRCode from "qrcode";
import { ClubLinkActions, InviteForm } from "@/components/coach/Actions";
import { siteUrl } from "@/lib/site";
import { getMember, fmtDate } from "@/lib/member";
import { getCoach } from "@/lib/coach";
import { DISCIPLINE_LABEL } from "@/lib/xr/library";
import { TRAINER_PRICE_LABEL } from "@/lib/trainer-plan";
import { TrainerBillingButton } from "@/components/trainers/TrainerActions";

export const metadata = { title: "Coach | Knightide" };

export default async function CoachHome() {
  const { supabase, user } = await getMember();
  const coach = await getCoach(supabase, user);

  if (!coach) {
    const { data: app } = await supabase
      .from("trainer_applications")
      .select("status, review_note, subscription_status, current_period_end, cancel_at_period_end, created_at")
      .eq("user_id", user.id)
      .maybeSingle();
    const live = ["active", "trialing", "past_due"].includes(app?.subscription_status ?? "");
    const status = !app ? "none" : app.status === "approved" && !live ? "lapsed" : app.status;
    const copy: Record<string, { title: string; body: string }> = {
      none: { title: "Coach on Knightide", body: `Verified Human Trainers can build XR and screen sessions with the 3D trainer and AI tracking, invite clients and see their results. ${TRAINER_PRICE_LABEL}, cancel any time.` },
      pending_payment: { title: "Finish your application", body: "Your details are saved, but your subscription payment wasn't completed, so we haven't received your application yet." },
      submitted: { title: "Application under review", body: "Thanks. We're checking your qualifications and insurance, usually within 2 working days. We'll email you as soon as your coach tools are open." },
      rejected: { title: "Application not approved", body: "We weren't able to verify your application. Your subscription was cancelled and your payment refunded. You can apply again with updated details." },
      lapsed: { title: "Subscription ended", body: "You're a verified trainer, but your trainer subscription isn't active, so coach tools are paused. Restart it to pick up where you left off." },
    };
    const c = copy[status] ?? copy.none;
    return (
      <>
        <PageTitle title="Coach tools" description="Build sessions, manage clients and see how their training is going." />
        <div className="card max-w-2xl">
          {app && <div className="text-xs font-semibold uppercase tracking-widest2 text-amber-500">Applied {fmtDate(app.created_at)}</div>}
          <h2 className="mt-1 font-display text-xl uppercase">{c.title}</h2>
          <p className="mt-2 text-sm text-mist-300">{c.body}</p>
          {app?.review_note && (status === "rejected" || status === "submitted") && <p className="mt-3 rounded-sm bg-ink-900 px-3 py-2 text-sm text-mist-100">{app.review_note}</p>}
          {app?.cancel_at_period_end && live && app.current_period_end && <p className="mt-3 text-sm text-amber-400">Your subscription ends on {fmtDate(app.current_period_end)}.</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {(status === "none" || status === "pending_payment" || status === "rejected") && (
              <Link href="/trainers#apply" className="btn-primary">{status === "none" ? "Apply to coach" : status === "rejected" ? "Apply again" : "Complete payment"}</Link>
            )}
            {status === "lapsed" && <Link href="/trainers#apply" className="btn-primary">Restart subscription</Link>}
            {app && live && <TrainerBillingButton />}
          </div>
        </div>
      </>
    );
  }

  const [programs, clients, recent, billing, clubCode, clubMembers] = await Promise.all([
    supabase.from("xr_programs").select("id, title, discipline, level, steps, updated_at").eq("coach_id", user.id).eq("is_archived", false).order("updated_at", { ascending: false }),
    supabase.from("coach_clients").select("id, client_id, invite_email, status, created_at, accepted_at").eq("coach_id", user.id).neq("status", "ended").order("created_at", { ascending: false }),
    supabase.from("xr_completions").select("id, user_id, title, guidance, rpe, pain, steps_completed, steps_total, created_at").order("created_at", { ascending: false }).limit(10),
    supabase.from("trainer_applications").select("stripe_customer_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("club_codes").select("code, trial_days, max_uses, uses, expires_at").eq("coach_id", user.id).eq("is_active", true).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("club_members").select("id", { count: "exact", head: true }).eq("coach_id", user.id).gt("trial_ends_at", new Date().toISOString()),
  ]);
  const club = clubCode.data;
  const clubUrl = club ? `${siteUrl()}/club/${club.code}` : null;
  const clubQr = clubUrl ? await QRCode.toString(clubUrl, { type: "svg", margin: 1, color: { dark: "#0b0d10", light: "#ffffff" } }) : null;
  const emailFor = new Map((clients.data ?? []).filter((c) => c.client_id).map((c) => [c.client_id as string, c.invite_email]));

  return (
    <>
      <PageTitle title={`Coach · ${coach.full_name}`} description="Build sessions, manage clients and see how their training is going." />
      {billing.data?.stripe_customer_id && <div className="-mt-2 mb-6"><TrainerBillingButton className="text-xs font-semibold text-mist-400 underline hover:text-mist-100" label="Manage trainer subscription" /></div>}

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
        <h2 className="font-display text-2xl">Club trial link</h2>
        <p className="mt-2 max-w-2xl text-sm text-mist-400">
          One link or QR code for your whole club. Members who join get every session free for {club?.trial_days ?? 14} days and are connected to you, so
          anything you assign appears in their XR sessions and you see how it went. Share it in your members&apos; group chat or put the QR code on the gym wall.
        </p>
        <div className="card mt-4">
          {club && clubUrl ? (
            <div className="grid gap-5 sm:grid-cols-[160px_1fr] sm:items-center">
              <div className="w-40 rounded-sm bg-white p-2 [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label="QR code for your club link" dangerouslySetInnerHTML={{ __html: clubQr ?? "" }} />
              <div>
                <div className="break-all font-mono text-sm text-mist-100">{clubUrl}</div>
                <p className="mt-1 text-xs text-mist-500">
                  {club.uses} of {club.max_uses} places used · {clubMembers.count ?? 0} on a trial now · link works until {fmtDate(club.expires_at)}
                </p>
                <div className="mt-4"><ClubLinkActions url={clubUrl} /></div>
              </div>
            </div>
          ) : (
            <ClubLinkActions url={null} />
          )}
        </div>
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
