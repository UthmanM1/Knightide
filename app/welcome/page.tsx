import Link from "next/link";
import { redirect } from "next/navigation";
import { Pill } from "@/components/Bits";
import { Check, Key, Shield } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { findStripeHistory, issueMemberKey, PLAN_LABEL, syncSubscription } from "@/lib/membership";
import { CopyKeyButton } from "@/components/SuccessActions";
import { ResendVerificationButton, VerifyKeyForm } from "@/components/VerifyActions";

export const metadata = { title: "Your member key | Knightide", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Step 2 of joining, for every plan: show the one-time member key and verify it right here.
export default async function WelcomePage() {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect("/access?next=/welcome");

  const db = createAdminClient();
  // If Stripe has a live subscription the webhook never delivered, apply it now.
  const { data: current } = await db.from("entitlements").select("plan_id").eq("user_id", user.id).maybeSingle();
  if (!current?.plan_id || current.plan_id === "explorer") {
    try {
      const history = await findStripeHistory(user.id, user.email);
      if (history.live) await syncSubscription(history.live, user.id);
    } catch (e) { console.error("Stripe lookup failed:", e); }
  }
  const [{ data: ent }, { data: profile }, { data: sub }] = await Promise.all([
    db.from("entitlements").select("plan_id, verified").eq("user_id", user.id).maybeSingle(),
    db.from("profiles").select("onboarding_completed_at").eq("id", user.id).maybeSingle(),
    db.from("subscriptions").select("status, current_period_end").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (ent?.verified) redirect(profile?.onboarding_completed_at ? "/app/dashboard" : "/onboarding");

  const key = await issueMemberKey(db, user.id);
  const plan = PLAN_LABEL[ent?.plan_id ?? "explorer"] ?? "Explorer";
  const trialEnds = sub?.status === "trialing" && sub.current_period_end
    ? new Date(sub.current_period_end).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <>
      <section className="section pb-8 pt-12 sm:pt-16">
        <div className="section-inner max-w-2xl">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-lime-500 text-ink-950"><Check className="h-6 w-6" /></span>
          <div className="mt-4"><Pill>{trialEnds ? "Free trial started" : `${plan} account created`}</Pill></div>
          <h1 className="mt-4 text-4xl sm:text-5xl">Welcome to Knightide {plan}</h1>
          <p className="mt-4 text-base text-mist-300">
            {trialEnds
              ? <>Your free trial runs until {trialEnds}. Cancel before then from Membership and you won&apos;t be charged. </>
              : plan === "Explorer" ? <>Your free account is ready. You can upgrade to Flex or Complete any time. </> : null}
            Verify your account with your member key to continue.
          </p>
        </div>
      </section>

      <section className="section pt-0">
        <div className="section-inner grid max-w-4xl gap-6 md:grid-cols-2">
          <div className="card border-lime-500/60">
            <span className="eyebrow">Step 1 · Your member key</span>
            {key ? (
              <>
                <div className="mt-3 font-display text-3xl tracking-wide" data-testid="member-key">{key}</div>
                <p className="mt-3 text-sm text-mist-400">We&apos;ve also emailed it to {user.email}. It works once.</p>
                <div className="mt-4 flex flex-wrap gap-3"><CopyKeyButton value={key} /></div>
              </>
            ) : (
              <p className="mt-3 text-sm text-mist-400">Your key couldn&apos;t be shown. Use the email option below.</p>
            )}
          </div>
          <div className="card">
            <span className="eyebrow">Step 2 · Verify</span>
            <Key className="mt-3 h-5 w-5 text-lime-500" />
            <p className="mt-2 text-sm text-mist-400">Enter your key (format KND-XXXX-XXXX) to verify and continue to setup.</p>
            <VerifyKeyForm />
          </div>
        </div>
        <div className="section-inner mt-6 max-w-4xl">
          <div className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg uppercase">Prefer email?</h2>
              <p className="mt-1 text-sm text-mist-400">We&apos;ll send your key and a one-click verification link to {user.email}.</p>
            </div>
            <ResendVerificationButton />
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs text-mist-500">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            Knightide Support will never ask for your password or full key. Next: a short setup, then your dashboard. <Link href="/support" className="text-lime-500">Need help?</Link>
          </p>
        </div>
      </section>
    </>
  );
}
