import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptKey, encryptKey, generateKey, hashKey } from "@/lib/keys";
import { createEmailLink } from "@/lib/auth-links";
import { sendEmail } from "@/lib/email/send";
import { welcomeEmail } from "@/lib/email/templates";
import { isTrainerSubscription } from "@/lib/trainer-plan";

// One place for "who is a member and on what plan", shared by sign-up, checkout, the success page
// and the Stripe webhook. Every function is idempotent, so running it twice (for example the
// success page and the webhook at the same moment) is safe.

export const PAID_PLANS = ["complete", "flex"] as const;
export const PLAN_LABEL: Record<string, string> = { explorer: "Explorer", complete: "Complete", flex: "Flex" };
const LIVE_STATUSES = ["active", "trialing", "past_due"];

type Db = ReturnType<typeof createAdminClient>;

/** Every account starts as an Explorer member (free, verified later). Never downgrades an existing plan. */
export async function ensureMemberRows(db: Db, userId: string) {
  await db.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
  await db.from("entitlements").upsert(
    { user_id: userId, plan_id: "explorer", active: true, verified: false },
    { onConflict: "user_id", ignoreDuplicates: true }
  );
}

/** The member's pending one-time key, creating one if needed. Returns null once the account is verified. */
export async function issueMemberKey(db: Db, userId: string): Promise<string | null> {
  const { data: ent } = await db.from("entitlements").select("verified").eq("user_id", userId).maybeSingle();
  if (ent?.verified) return null;
  const { data: existing } = await db
    .from("member_keys")
    .select("key_encrypted")
    .eq("user_id", userId)
    .eq("used", false)
    .not("key_encrypted", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing?.key_encrypted) return decryptKey(existing.key_encrypted);
  const key = generateKey();
  const { error } = await db.from("member_keys").insert({ user_id: userId, key_hash: hashKey(key), key_encrypted: encryptKey(key) });
  if (error) throw error;
  return key;
}

/** Email the member their key and a one-click verification link. */
export async function sendKeyEmail(opts: {
  email: string; key: string; planId: string; trialEnds?: string | null; price?: string | null; receiptUrl?: string | null;
}) {
  const verifyUrl = await createEmailLink(opts.email, "magiclink", "/onboarding");
  const mail = welcomeEmail({
    planName: PLAN_LABEL[opts.planId] ?? "member",
    key: opts.key,
    verifyUrl,
    explorer: opts.planId === "explorer",
    trialEnds: opts.trialEnds ?? null,
    price: opts.price ?? null,
    receiptUrl: opts.receiptUrl ?? null,
  });
  return sendEmail(opts.email, mail.subject, mail.html, mail.text);
}

/** Plan for a subscription: from its current price (so Customer Portal plan switches count), else checkout metadata. */
export function planFromSubscription(sub: Stripe.Subscription): string | null {
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (priceId && priceId === process.env.STRIPE_PRICE_COMPLETE) return "complete";
  if (priceId && priceId === process.env.STRIPE_PRICE_FLEX) return "flex";
  const meta = sub.metadata?.plan_id;
  return meta === "complete" || meta === "flex" ? meta : null;
}

/** Mirror a Stripe subscription into the database. A paid plan that ends drops the member back to Explorer. */
export async function syncSubscription(sub: Stripe.Subscription, userIdHint?: string | null) {
  // Trainer subscriptions are handled in lib/trainers.ts and never touch the member plan.
  if (isTrainerSubscription(sub)) throw new Error(`Subscription ${sub.id} is a trainer subscription`);
  const db = createAdminClient();
  let userId = sub.metadata?.user_id ?? userIdHint ?? null;
  if (!userId) {
    const { data } = await db.from("subscriptions").select("user_id").eq("stripe_subscription_id", sub.id).maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) throw new Error(`No user for subscription ${sub.id}`);

  const { data: before } = await db.from("subscriptions").select("id").eq("stripe_subscription_id", sub.id).maybeSingle();
  const planId = planFromSubscription(sub);
  const live = LIVE_STATUSES.includes(sub.status);

  await ensureMemberRows(db, userId);
  const { error } = await db.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: sub.customer as string,
      stripe_subscription_id: sub.id,
      ...(planId ? { plan_id: planId } : {}),
      status: sub.status,
      current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
      cancel_at_period_end: sub.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" }
  );
  if (error) throw error;

  // Only change the plan if this is the member's newest subscription (an old cancelled one mustn't downgrade a new one).
  const { data: newest } = await db.from("subscriptions").select("stripe_subscription_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!newest || newest.stripe_subscription_id === sub.id) {
    const { error: entError } = await db.from("entitlements").update({
      plan_id: live && planId ? planId : "explorer",
      active: true,
      updated_at: new Date().toISOString(),
    }).eq("user_id", userId);
    if (entError) throw entError;
  }
  return { userId, planId, live, isNew: !before, status: sub.status };
}

const fmtDay = (unix: number) => new Date(unix * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/**
 * Turn a completed Checkout session into a membership. Called by the webhook AND directly by the
 * success page and checkout, so a late or failing webhook never leaves a member stuck.
 */
export async function provisionCheckout(sessionOrId: string | Stripe.Checkout.Session) {
  const session = typeof sessionOrId === "string" ? await stripe.checkout.sessions.retrieve(sessionOrId) : sessionOrId;
  if (session.metadata?.kind === "trainer") return null; // trainer sign-up, see lib/trainers.ts
  if (session.mode !== "subscription" || !session.subscription || session.status !== "complete") return null;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return null;
  const userId = session.metadata?.user_id ?? session.client_reference_id;
  if (!userId) throw new Error("Checkout session has no user");

  const sub = await stripe.subscriptions.retrieve(session.subscription as string);
  const result = await syncSubscription(sub, userId);

  // First time we see this subscription: send the key (if still unverified) with the trial details.
  if (result.isNew) {
    const db = createAdminClient();
    const email = session.customer_details?.email ?? session.customer_email;
    const key = await issueMemberKey(db, userId);
    if (email && key) {
      const price = sub.items?.data?.[0]?.price;
      await sendKeyEmail({
        email,
        key,
        planId: result.planId ?? "complete",
        trialEnds: sub.status === "trialing" && sub.trial_end ? fmtDay(sub.trial_end) : null,
        price: price?.unit_amount != null ? new Intl.NumberFormat("en-GB", { style: "currency", currency: (price.currency ?? "gbp").toUpperCase() }).format(price.unit_amount / 100) : null,
      }).catch((e) => console.error("Key email failed:", e));
    }
  }
  return { ...result, subscription: sub };
}

/**
 * A live subscription Stripe already has for this person (matched by their saved customer or email),
 * so a member whose webhook went missing is recognised instead of being sent to checkout again.
 */
export async function findStripeHistory(userId: string, email: string | undefined) {
  const db = createAdminClient();
  const { data: known } = await db.from("subscriptions").select("stripe_customer_id").eq("user_id", userId);
  const customers = new Set((known ?? []).map((r) => r.stripe_customer_id).filter(Boolean));
  if (email) {
    const found = await stripe.customers.list({ email, limit: 10 });
    found.data.forEach((c) => customers.add(c.id));
  }
  let live: Stripe.Subscription | null = null;
  let hadAny = false;
  for (const customer of customers) {
    const all = await stripe.subscriptions.list({ customer, status: "all", limit: 20 });
    const subs = all.data.filter((s) => !isTrainerSubscription(s)); // member plans only
    if (subs.length) hadAny = true;
    const l = subs.find((s) => LIVE_STATUSES.includes(s.status));
    if (l && !live) live = l;
  }
  return { live, hadAny, customerId: [...customers][0] ?? null };
}
