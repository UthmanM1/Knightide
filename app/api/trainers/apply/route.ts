import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail, siteUrl } from "@/lib/site";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { ensureMemberRows } from "@/lib/membership";
import { TRAINER_PRICE_ID, isTrainerSubscription } from "@/lib/trainer-plan";
import { syncTrainerSubscription } from "@/lib/trainers";
import { DISCIPLINE_LABEL } from "@/lib/xr/library";

// POST: a Human Trainer application. Saves the profile and qualifications, creates the account if
// needed, then opens Stripe Checkout for the £19/month trainer subscription. Card details are only
// ever entered on Stripe's page. Coach tools unlock after Knightide verifies the application.

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number, len: number) =>
  Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, max) : [];

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (!(await rateLimit(`trainer-apply:${clientIp(request)}`, 10, 3600))) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const fullName = str(body.fullName, 120);
  const disciplines = list(body.disciplines, 12, 40).filter((d) => d in DISCIPLINE_LABEL);
  const languages = list(body.languages, 10, 40);
  const qualifications = (Array.isArray(body.qualifications) ? body.qualifications : [])
    .map((q) => ({ title: str(q?.title, 160), awarding_body: str(q?.awarding_body, 160), year: str(q?.year, 4), reference: str(q?.reference, 80) }))
    .filter((q) => q.title)
    .slice(0, 8);
  const years = Number(body.experienceYears);
  const insured = body.insured === true;

  if (fullName.length < 2) return NextResponse.json({ error: "Enter your full name" }, { status: 400 });
  if (!disciplines.length) return NextResponse.json({ error: "Choose at least one discipline you coach" }, { status: 400 });
  if (!qualifications.length) return NextResponse.json({ error: "Add at least one coaching qualification" }, { status: 400 });
  if (!insured) return NextResponse.json({ error: "Knightide trainers need professional liability insurance" }, { status: 400 });
  if (body.agree !== true) return NextResponse.json({ error: "Please accept the trainer terms" }, { status: 400 });

  const supabase = await createClient();
  const db = createAdminClient();
  let { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const email = body.email, password = body.password;
    if (!isEmail(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    if (typeof password !== "string" || password.length < 12) return NextResponse.json({ error: "Password must be at least 12 characters" }, { status: 400 });
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error || !created.data.user) {
      const exists = /already|registered|exists/i.test(created.error?.message ?? "");
      return NextResponse.json(
        { error: exists ? "An account with this email already exists. Sign in first, then apply." : "Could not create your account. Please try again." },
        { status: exists ? 409 : 400 }
      );
    }
    await ensureMemberRows(db, created.data.user.id);
    const signedIn = await supabase.auth.signInWithPassword({ email, password });
    user = signedIn.data.user ?? created.data.user;
  }
  await ensureMemberRows(db, user.id);

  const { data: existing } = await db.from("trainer_applications").select("id, status, stripe_customer_id, stripe_subscription_id").eq("user_id", user.id).maybeSingle();
  if (existing && (existing.status === "submitted" || existing.status === "approved")) {
    return NextResponse.json({ url: "/app/coach", already: true });
  }

  const profile = {
    user_id: user.id,
    full_name: fullName,
    email: user.email!,
    phone: str(body.phone, 40) || null,
    city: str(body.city, 80) || null,
    country: str(body.country, 80) || null,
    disciplines,
    languages,
    experience_years: Number.isFinite(years) ? Math.max(0, Math.min(70, Math.round(years))) : null,
    qualifications,
    insured,
    insurer: str(body.insurer, 120) || null,
    bio: str(body.bio, 1200) || null,
    website: str(body.website, 200) || null,
    status: "pending_payment",
    review_note: null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("trainer_applications").upsert(profile, { onConflict: "user_id" });
  if (error) {
    console.error("Trainer application save failed:", error);
    return NextResponse.json({ error: "Could not save your application. Please try again." }, { status: 500 });
  }

  // Already paying (for example the webhook hasn't arrived yet)? Recognise it instead of charging twice.
  const customers = await stripe.customers.list({ email: user.email!, limit: 10 });
  const customerId = existing?.stripe_customer_id ?? customers.data[0]?.id ?? null;
  for (const c of customers.data) {
    const subs = await stripe.subscriptions.list({ customer: c.id, status: "all", limit: 20 });
    const live = subs.data.find((s) => isTrainerSubscription(s) && ["active", "trialing", "past_due"].includes(s.status));
    if (live) {
      await syncTrainerSubscription(live, user.id);
      return NextResponse.json({ url: "/app/coach", already: true });
    }
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: TRAINER_PRICE_ID, quantity: 1 }],
    ...(customerId ? { customer: customerId } : { customer_email: user.email! }),
    client_reference_id: user.id,
    metadata: { kind: "trainer", user_id: user.id },
    subscription_data: { metadata: { kind: "trainer", user_id: user.id } },
    success_url: `${siteUrl()}/trainers/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/trainers?cancelled=1#apply`,
  });
  return NextResponse.json({ url: session.url });
}
