import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, SUPPORT_EMAIL } from "@/lib/email/send";
import { trainerApprovedEmail, trainerRejectedEmail, trainerStaffEmail, trainerSubmittedEmail } from "@/lib/email/templates";
import { issueMemberKey, sendKeyEmail } from "@/lib/membership";
import { siteUrl } from "@/lib/site";
import { isTrainerSubscription } from "@/lib/trainer-plan";

// Human Trainer billing and verification. Trainers apply, pay £19/month, and coach tools unlock only
// once Knightide approves them AND their subscription is live. Every function is idempotent: the
// webhook and the success page may both run them.

const LIVE = ["active", "trialing", "past_due"];
export type Qualification = { title: string; awarding_body?: string; year?: string; reference?: string };

export type TrainerApplication = {
  id: string; user_id: string; full_name: string; email: string; status: string; disciplines: string[]; languages: string[];
  qualifications: Qualification[]; bio: string | null; trainer_id: string | null; stripe_customer_id: string | null;
  stripe_subscription_id: string | null; subscription_status: string | null;
};

/** Mirror a trainer subscription onto the application, and keep the trainer profile active only while it's paid. */
export async function syncTrainerSubscription(sub: Stripe.Subscription, userIdHint?: string | null) {
  const db = createAdminClient();
  let { data: app } = await db.from("trainer_applications").select("*").eq("stripe_subscription_id", sub.id).maybeSingle();
  const userId = sub.metadata?.user_id ?? userIdHint ?? app?.user_id ?? null;
  if (!app && userId) ({ data: app } = await db.from("trainer_applications").select("*").eq("user_id", userId).maybeSingle());
  if (!app) throw new Error(`No trainer application for subscription ${sub.id}`);

  // An older cancelled subscription mustn't overwrite a newer one.
  if (app.stripe_subscription_id && app.stripe_subscription_id !== sub.id && !LIVE.includes(sub.status)) return { app, firstPayment: false };

  const live = LIVE.includes(sub.status);
  const firstPayment = live && app.status === "pending_payment";
  const patch = {
    stripe_customer_id: sub.customer as string,
    stripe_subscription_id: sub.id,
    subscription_status: sub.status,
    current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
    cancel_at_period_end: sub.cancel_at_period_end,
    ...(firstPayment ? { status: "submitted" } : {}),
    updated_at: new Date().toISOString(),
  };
  const { data: updated, error } = await db.from("trainer_applications").update(patch).eq("id", app.id).select("*").single();
  if (error) throw error;

  if (updated.trainer_id) await db.from("trainers").update({ is_active: live && updated.status === "approved" }).eq("id", updated.trainer_id);

  if (firstPayment) {
    const coachUrl = `${siteUrl()}/app/coach`;
    const mine = trainerSubmittedEmail({ name: updated.full_name, coachUrl });
    const staff = trainerStaffEmail({ name: updated.full_name, email: updated.email, disciplines: updated.disciplines ?? [], reviewUrl: `${siteUrl()}/app/admin/trainers` });
    await Promise.all([
      sendEmail(updated.email, mine.subject, mine.html, mine.text).catch((e) => console.error("Trainer email failed:", e)),
      sendEmail(SUPPORT_EMAIL, staff.subject, staff.html, staff.text, updated.email).catch((e) => console.error("Staff email failed:", e)),
    ]);
    // Trainers sign in to the member area too, which needs a verified email: send their member key.
    const key = await issueMemberKey(db, updated.user_id).catch(() => null);
    if (key) await sendKeyEmail({ email: updated.email, key, planId: "explorer" }).catch((e) => console.error("Key email failed:", e));
  }
  return { app: updated as TrainerApplication, firstPayment };
}

/** Turn a completed trainer Checkout session into a submitted application (webhook and success page). */
export async function provisionTrainerCheckout(sessionOrId: string | Stripe.Checkout.Session) {
  const session = typeof sessionOrId === "string" ? await stripe.checkout.sessions.retrieve(sessionOrId) : sessionOrId;
  if (session.metadata?.kind !== "trainer") return null;
  if (session.mode !== "subscription" || !session.subscription || session.status !== "complete") return null;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return null;
  const userId = session.metadata?.user_id ?? session.client_reference_id;
  const sub = await stripe.subscriptions.retrieve(session.subscription as string);
  const { app } = await syncTrainerSubscription(sub, userId);
  return { app, subscription: sub };
}

/** Approve: create (or refresh) the verified trainer profile. Tools unlock while the subscription is live. */
export async function approveApplication(id: string, note: string | null) {
  const db = createAdminClient();
  const { data: app, error } = await db.from("trainer_applications").select("*").eq("id", id).single();
  if (error || !app) throw new Error("Application not found");
  const live = LIVE.includes(app.subscription_status ?? "");
  const profile = {
    full_name: app.full_name,
    email: app.email,
    disciplines: app.disciplines ?? [],
    languages: app.languages ?? [],
    qualifications: (app.qualifications ?? []).map((q: Qualification) => ({ ...q, verified: true })),
    bio: app.bio,
    is_verified: true,
    is_active: live,
    user_id: app.user_id,
  };
  let trainerId = app.trainer_id as string | null;
  if (!trainerId) {
    const { data: existing } = await db.from("trainers").select("id").eq("user_id", app.user_id).maybeSingle();
    trainerId = existing?.id ?? null;
  }
  if (trainerId) {
    const { error: e } = await db.from("trainers").update(profile).eq("id", trainerId);
    if (e) throw e;
  } else {
    const { data: created, error: e } = await db.from("trainers").insert(profile).select("id").single();
    if (e) throw e;
    trainerId = created.id;
  }
  await db.from("trainer_applications").update({
    status: "approved", review_note: note, reviewed_at: new Date().toISOString(), trainer_id: trainerId, updated_at: new Date().toISOString(),
  }).eq("id", id);
  const mail = trainerApprovedEmail({ name: app.full_name, coachUrl: `${siteUrl()}/app/coach`, note });
  await sendEmail(app.email, mail.subject, mail.html, mail.text).catch((e) => console.error("Approval email failed:", e));
  return { trainerId, live };
}

/** Reject: cancel the subscription now and refund the first payment in full, as promised on the sign-up page. */
export async function rejectApplication(id: string, note: string | null) {
  const db = createAdminClient();
  const { data: app, error } = await db.from("trainer_applications").select("*").eq("id", id).single();
  if (error || !app) throw new Error("Application not found");
  let refunded = false;
  if (app.stripe_subscription_id) {
    const sub = await stripe.subscriptions.retrieve(app.stripe_subscription_id, { expand: ["latest_invoice"] });
    const invoice = sub.latest_invoice as Stripe.Invoice | null;
    if (LIVE.includes(sub.status)) await stripe.subscriptions.cancel(sub.id);
    if (invoice?.paid && invoice.payment_intent && (invoice.amount_paid ?? 0) > 0) {
      await stripe.refunds.create({ payment_intent: invoice.payment_intent as string, reason: "requested_by_customer" }, { idempotencyKey: `trainer-reject-${invoice.id}` })
        .then(() => { refunded = true; })
        .catch((e) => { if (/already been refunded/i.test(String(e?.message))) refunded = true; else throw e; });
    }
  }
  if (app.trainer_id) await db.from("trainers").update({ is_active: false, is_verified: false }).eq("id", app.trainer_id);
  await db.from("trainer_applications").update({
    status: "rejected", review_note: note, reviewed_at: new Date().toISOString(), subscription_status: app.stripe_subscription_id ? "canceled" : app.subscription_status, updated_at: new Date().toISOString(),
  }).eq("id", id);
  const mail = trainerRejectedEmail({ name: app.full_name, note, refunded });
  await sendEmail(app.email, mail.subject, mail.html, mail.text).catch((e) => console.error("Rejection email failed:", e));
  return { refunded };
}

export { isTrainerSubscription };
