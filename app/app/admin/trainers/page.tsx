import { notFound } from "next/navigation";
import PageTitle from "@/components/app/PageTitle";
import { ReviewButtons } from "@/components/trainers/TrainerActions";
import { getMember, fmtDate } from "@/lib/member";
import { isAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { DISCIPLINE_LABEL } from "@/lib/xr/library";
import type { Qualification } from "@/lib/trainers";

export const metadata = { title: "Trainer applications | Knightide" };
export const dynamic = "force-dynamic";

const ORDER: Record<string, number> = { submitted: 0, approved: 1, pending_payment: 2, rejected: 3 };
const LABEL: Record<string, string> = { submitted: "Awaiting review", approved: "Approved", pending_payment: "Not paid yet", rejected: "Rejected" };

// Knightide staff review Human Trainer applications here. Approving creates the verified trainer
// profile; rejecting cancels the subscription and refunds the latest payment.
export default async function TrainerApplications() {
  const { user } = await getMember();
  if (!isAdmin(user)) notFound();
  const { data } = await createAdminClient().from("trainer_applications").select("*").order("created_at", { ascending: false }).limit(200);
  const apps = (data ?? []).sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9));
  const waiting = apps.filter((a) => a.status === "submitted").length;

  return (
    <>
      <PageTitle title="Trainer applications" description={`${waiting} waiting for review. Check each qualification and insurance before approving.`} />
      {!apps.length && <p className="text-sm text-mist-400">No applications yet.</p>}
      <div className="space-y-4">
        {apps.map((a) => (
          <article key={a.id} className={`card ${a.status === "submitted" ? "border-lime-500/60" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl uppercase">{a.full_name}</h2>
              <span className={`text-xs font-semibold uppercase tracking-widest2 ${a.status === "submitted" ? "text-lime-400" : "text-amber-500"}`}>{LABEL[a.status] ?? a.status}</span>
            </div>
            <p className="mt-1 text-sm text-mist-400">
              {[a.email, a.phone, [a.city, a.country].filter(Boolean).join(", "), a.experience_years != null ? `${a.experience_years} yrs coaching` : null].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-1 text-xs text-mist-500">
              Applied {fmtDate(a.created_at)} · Subscription: {a.subscription_status ?? "none"}{a.website ? ` · ${a.website}` : ""}
            </p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs uppercase tracking-widest2 text-mist-500">Disciplines</dt><dd className="mt-1 text-mist-100">{(a.disciplines ?? []).map((d: string) => DISCIPLINE_LABEL[d] ?? d).join(", ")}</dd></div>
              <div><dt className="text-xs uppercase tracking-widest2 text-mist-500">Languages</dt><dd className="mt-1 text-mist-100">{(a.languages ?? []).join(", ") || "Not given"}</dd></div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-widest2 text-mist-500">Qualifications</dt>
                <dd className="mt-1">
                  <ul className="space-y-1 text-mist-100">
                    {((a.qualifications ?? []) as Qualification[]).map((q, i) => (
                      <li key={i}>{q.title}{q.awarding_body ? `, ${q.awarding_body}` : ""}{q.year ? ` (${q.year})` : ""}{q.reference ? ` · No. ${q.reference}` : ""}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div><dt className="text-xs uppercase tracking-widest2 text-mist-500">Insurance</dt><dd className="mt-1 text-mist-100">{a.insured ? `Yes${a.insurer ? `, ${a.insurer}` : ""}` : "No"}</dd></div>
              {a.bio && <div className="sm:col-span-2"><dt className="text-xs uppercase tracking-widest2 text-mist-500">Bio</dt><dd className="mt-1 whitespace-pre-line text-mist-300">{a.bio}</dd></div>}
            </dl>
            {a.review_note && <p className="mt-3 text-xs text-mist-500">Note sent: {a.review_note}</p>}
            {a.status === "submitted" && <ReviewButtons id={a.id} />}
            {a.status === "approved" && (
              <details className="mt-4 text-sm text-mist-400"><summary className="cursor-pointer">Remove trainer</summary><ReviewButtons id={a.id} /></details>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
