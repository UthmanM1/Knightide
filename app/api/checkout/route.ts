import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail, siteUrl } from "@/lib/site";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { TRIAL_DAYS } from "@/lib/trial";
import { PAID_PLANS, ensureMemberRows, findStripeHistory, syncSubscription } from "@/lib/membership";

// POST { planId, email?, password? }  (paid plans: Flex or Complete)
// New visitors send email + password: we create the account (as Explorer), sign them in, then open
// Stripe Checkout. Members who already have a live subscription are recognised and sent to /welcome
// instead of checking out twice. Card details are only ever entered on Stripe's page.
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { planId, email, password } = body as { planId?: string; email?: string; password?: string };

  const priceId =
    planId === "complete" ? process.env.STRIPE_PRICE_COMPLETE : planId === "flex" ? process.env.STRIPE_PRICE_FLEX : null;
  if (!priceId) return NextResponse.json({ error: "Choose a plan" }, { status: 400 });

  if (!(await rateLimit(`checkout:${clientIp(request)}`, 15, 3600))) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const supabase = await createClient();
  const db = createAdminClient();
  let { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    if (!isEmail(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    if (typeof password !== "string" || password.length < 12) {
      return NextResponse.json({ error: "Password must be at least 12 characters" }, { status: 400 });
    }
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error || !created.data.user) {
      const exists = /already|registered|exists/i.test(created.error?.message ?? "");
      return NextResponse.json(
        { error: exists ? "An account with this email already exists. Sign in first, then choose your plan." : "Could not create your account. Please try again." },
        { status: exists ? 409 : 400 }
      );
    }
    // Every account starts as Explorer, so abandoning checkout still leaves a working free account.
    await ensureMemberRows(db, created.data.user.id);
    const signedIn = await supabase.auth.signInWithPassword({ email, password });
    user = signedIn.data.user ?? created.data.user;
  }

  await ensureMemberRows(db, user.id);
  const { data: ent } = await db.from("entitlements").select("active, plan_id").eq("user_id", user.id).maybeSingle();
  if (ent?.active && (PAID_PLANS as readonly string[]).includes(ent.plan_id ?? "")) {
    return NextResponse.json({ url: "/welcome", already: true });
  }

  // Stripe may already have a subscription for this person (for example a webhook that never arrived).
  // Recognise it instead of sending them through checkout again.
  const history = await findStripeHistory(user.id, user.email);
  if (history.live) {
    await syncSubscription(history.live, user.id);
    return NextResponse.json({ url: "/welcome", already: true });
  }

  const prior = history.customerId ? { stripe_customer_id: history.customerId } : null;
  // Free trial for first-time members only: anyone Stripe has seen subscribe before pays from day one.
  const trial = TRIAL_DAYS > 0 && !history.hadAny;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    payment_method_collection: "always",
    ...(prior?.stripe_customer_id ? { customer: prior.stripe_customer_id } : { customer_email: user.email! }),
    client_reference_id: user.id,
    metadata: { user_id: user.id, plan_id: planId! },
    subscription_data: {
      metadata: { user_id: user.id, plan_id: planId! },
      ...(trial ? { trial_period_days: TRIAL_DAYS, trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } } } : {}),
    },
    success_url: `${siteUrl()}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/access?plan=${planId}#join`,
  });

  return NextResponse.json({ url: session.url });
}
