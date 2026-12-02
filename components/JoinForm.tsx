"use client";

import { useState } from "react";
import { Lock } from "@/components/icons";
import { TRIAL_DAYS, trialEndDate } from "@/lib/trial";

type PlanId = "explorer" | "flex" | "complete";

const PLANS: { id: PlanId; name: string; price: string; amount: string; blurb: string; features: string[] }[] = [
  { id: "explorer", name: "Explorer", price: "Free", amount: "£0", blurb: "Try Knightide with a free member account.", features: ["Member dashboard and settings", "Starter XR sessions with the 3D trainer and AI Trainer", "Devices, safety and accessibility tools"] },
  { id: "flex", name: "Flex", price: "£12 / month", amount: "£12", blurb: "Guided fundamentals.", features: ["Everything in Explorer", "Every XR session, in every discipline", "AI Trainer camera rep counting and hold timing", "Session history and check-ins"] },
  { id: "complete", name: "Complete", price: "£29 / month", amount: "£29", blurb: "The full connected membership.", features: ["Everything in Flex", "Verified Human Trainers and messaging (rolling out now)", "Event broadcasts and replays (coming soon)", "Any browser and supported VR/AR headsets"] },
];

const input = "w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-500";

// Joining: choose a plan, create the account, then /welcome shows the member key.
export default function JoinForm({ defaultPlan = "complete", signedInEmail = null }: { defaultPlan?: PlanId; signedInEmail?: string | null }) {
  const [planId, setPlanId] = useState<PlanId>(defaultPlan);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const plan = PLANS.find((p) => p.id === planId)!;
  const paid = planId !== "explorer";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!paid && signedInEmail) {
        window.location.href = "/welcome";
        return;
      }
      const res = await fetch(paid ? "/api/checkout" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      window.location.href = data.url ?? data.next ?? "/welcome";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const cta = busy
    ? paid ? "Opening secure checkout…" : "Creating your account…"
    : !paid ? (signedInEmail ? "Continue" : "Create free account")
    : TRIAL_DAYS ? `Start ${TRIAL_DAYS}-day free trial` : "Continue to secure checkout";

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-4 md:grid-cols-3" role="radiogroup" aria-label="Choose a plan">
        {PLANS.map((p) => (
          <label key={p.id} className={`card flex cursor-pointer flex-col ${planId === p.id ? "border-lime-500" : "hover:border-ink-500"}`}>
            <input type="radio" name="plan" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} className="sr-only" />
            <div className="flex items-center justify-between">
              <span className="font-display text-xl uppercase">{p.name}</span>
              <span aria-hidden className={`h-4 w-4 rounded-full border-2 ${planId === p.id ? "border-lime-500 bg-lime-500" : "border-ink-500"}`} />
            </div>
            <span className="mt-1 font-display text-2xl text-amber-500">{p.price}</span>
            {p.id !== "explorer" && TRIAL_DAYS > 0 && <span className="text-xs font-semibold text-lime-400">{TRIAL_DAYS} days free for new members</span>}
            <span className="mt-2 text-sm text-mist-400">{p.blurb}</span>
            <ul className="mt-3 space-y-1.5 text-xs text-mist-300">
              {p.features.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
          </label>
        ))}
      </div>

      <div className="card space-y-4 self-start">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl uppercase">{plan.name}</h3>
          <Lock className="h-5 w-5 text-amber-500" />
        </div>
        {signedInEmail ? (
          <p className="text-sm text-mist-300">Signed in as <strong className="text-mist-100">{signedInEmail}</strong></p>
        ) : (
          <>
            <div>
              <label htmlFor="join-email" className="mb-1 block text-xs font-semibold text-mist-400">Email</label>
              <input id="join-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={input} />
            </div>
            <div>
              <label htmlFor="join-password" className="mb-1 block text-xs font-semibold text-mist-400">Create a password</label>
              <input id="join-password" type="password" autoComplete="new-password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 12 characters" className={input} />
            </div>
          </>
        )}
        <div className="flex items-center justify-between border-t border-ink-700 pt-4">
          <span className="text-sm font-semibold text-mist-300">Due today</span>
          <span className="font-display text-2xl text-amber-500">{paid && !TRIAL_DAYS ? plan.amount : "£0"}</span>
        </div>
        {paid && TRIAL_DAYS > 0 && (
          <p className="rounded-sm bg-ink-900 px-3 py-2 text-xs text-mist-300">
            {TRIAL_DAYS}-day free trial for new members, then {plan.amount}/month from {trialEndDate()}. Cancel before then and you won&apos;t be charged. Your card is entered on Stripe&apos;s secure page.
          </p>
        )}
        {!paid && <p className="rounded-sm bg-ink-900 px-3 py-2 text-xs text-mist-300">No card needed. Upgrade to Flex or Complete any time.</p>}
        {error && <p role="alert" className="text-xs text-danger-text">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2">{cta}</button>
        <p className="text-xs text-mist-500">
          Next you&apos;ll get your one-time member key on screen and by email, verify, then set up your training. By continuing you agree to the Membership, payment and safety terms and the Privacy notice.
        </p>
      </div>
    </form>
  );
}
