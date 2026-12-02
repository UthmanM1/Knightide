import PageTitle from "@/components/app/PageTitle";
import { BillingButton } from "@/components/app/Actions";
import { stripe } from "@/lib/stripe";
import UpgradeButton from "@/components/membership/UpgradeButton";
import { fmtDate, fmtMoney, getMember, PLAN_NAMES } from "@/lib/member";
import { TRIAL_DAYS } from "@/lib/trial";
import { findStripeHistory, syncSubscription } from "@/lib/membership";

const FEATURE_NAMES: Record<string, string> = { training: "the training library", events: "events", communication: "Communication" };

export const metadata = { title: "Membership | Knightide" };

export default async function MembershipPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ upgrade?: string }> }) {
  const searchParams = await searchParamsPromise;
  const { supabase, user } = await getMember();
  let { data: ent } = await supabase.from("entitlements").select("plan_id").eq("user_id", user.id).maybeSingle();
  if (!ent?.plan_id || ent.plan_id === "explorer") {
    // Pick up a subscription whose webhook never arrived.
    try {
      const history = await findStripeHistory(user.id, user.email);
      if (history.live) { const r = await syncSubscription(history.live, user.id); ent = { plan_id: r.planId ?? "explorer" }; }
    } catch (e) { console.error("Stripe lookup failed:", e); }
  }
  const explorer = !ent?.plan_id || ent.plan_id === "explorer";
  const { data: sub } = await supabase.from("subscriptions").select("plan_id, status, current_period_end, cancel_at_period_end, stripe_customer_id").order("created_at", { ascending: false }).limit(1).maybeSingle();

  let invoices: { id: string; created: number; amount_paid: number; currency: string; status: string | null; number: string | null; hosted_invoice_url?: string | null }[] = [];
  let historyError = false;
  if (sub?.stripe_customer_id) {
    try { invoices = (await stripe.invoices.list({ customer: sub.stripe_customer_id, limit: 12 })).data; } catch { historyError = true; }
  }
  const status = sub?.status === "past_due" ? "Payment overdue" : sub?.cancel_at_period_end ? "Ending" : sub?.status === "active" ? "Active" : sub?.status === "trialing" ? "Free trial" : sub?.status ?? "No plan";

  return (
    <>
      <PageTitle title="Membership" description="Your plan, billing date and payment history." />
      {explorer && (
        <div className="card mb-6 border-lime-500/60">
          {searchParams.upgrade && FEATURE_NAMES[searchParams.upgrade] && (
            <p role="status" className="mb-4 rounded-sm bg-ink-900 px-3 py-2 text-sm text-mist-100">
              {FEATURE_NAMES[searchParams.upgrade][0].toUpperCase() + FEATURE_NAMES[searchParams.upgrade].slice(1)} {searchParams.upgrade === "events" ? "are" : "is"} part of Flex and Complete.
            </p>
          )}
          <div className="eyebrow">Current plan</div>
          <h2 className="mt-1 font-display text-2xl">Explorer (free)</h2>
          <p className="mt-2 text-sm text-mist-300">Upgrade for every XR session across all disciplines{TRIAL_DAYS ? ` and more. New members get ${TRIAL_DAYS} days free` : ""}.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-sm border border-ink-600 p-4">
              <div className="font-display text-xl uppercase">Flex <span className="text-amber-500">£12/mo</span></div>
              <p className="mt-1 text-xs text-mist-400">Every XR session and discipline, AI Trainer rep counting, session history.</p>
              <div className="mt-3"><UpgradeButton planId="flex" label={TRIAL_DAYS ? `Try Flex free for ${TRIAL_DAYS} days` : "Choose Flex"} className="btn-secondary" /></div>
            </div>
            <div className="rounded-sm border border-lime-500/60 p-4">
              <div className="font-display text-xl uppercase">Complete <span className="text-amber-500">£29/mo</span></div>
              <p className="mt-1 text-xs text-mist-400">Everything in Flex, plus a verified Human Trainer, trainer-assigned sessions and first access to events.</p>
              <div className="mt-3"><UpgradeButton planId="complete" label={TRIAL_DAYS ? `Try Complete free for ${TRIAL_DAYS} days` : "Choose Complete"} /></div>
            </div>
          </div>
        </div>
      )}
      {sub && <div className="card border-amber-500/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><div className="eyebrow">Current plan</div><h2 className="mt-1 font-display text-2xl">{PLAN_NAMES[sub?.plan_id ?? ""] ?? "-"} monthly</h2></div>
          <span className="rounded-full border border-ink-500 px-3 py-1 text-xs font-semibold uppercase text-mist-100">{status}</span>
        </div>
        <p className="mt-4 text-sm text-mist-300">
          {sub?.cancel_at_period_end ? "Renewal is turned off. You keep access until " : sub?.status === "trialing" ? "Free trial ends and first payment is taken on " : "Next billing date: "}<strong className="text-mist-100">{fmtDate(sub?.current_period_end)}</strong>.
        </p>
        <div className="mt-5 flex flex-wrap gap-3"><BillingButton label="Change plan or turn off renewal" /></div>
        <p className="mt-3 text-xs text-mist-500">Opens Stripe's secure billing portal. Access continues to the end of the period you've paid for.</p>
      </div>}
      <h2 className="mt-10 font-display text-2xl">Payment history</h2>
      <div className="mt-4 overflow-x-auto rounded-md border border-ink-600">
        {historyError ? <p className="p-5 text-sm text-mist-400">We couldn't load your payment history right now. Try again shortly.</p> : invoices.length === 0 ? <p className="p-5 text-sm text-mist-400">No payments yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-mist-500"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Receipt</th></tr></thead>
            <tbody className="divide-y divide-ink-700">
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td className="px-4 py-3 text-mist-300">{fmtDate(new Date(i.created * 1000).toISOString())}</td>
                  <td className="px-4 py-3 text-mist-100">{fmtMoney(i.amount_paid, i.currency)}</td>
                  <td className="px-4 py-3 capitalize text-mist-300">{i.status}</td>
                  <td className="px-4 py-3">{i.hosted_invoice_url ? <a className="text-lime-500 hover:text-lime-400" href={i.hosted_invoice_url} target="_blank" rel="noopener noreferrer">{i.number ?? "View"}</a> : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
