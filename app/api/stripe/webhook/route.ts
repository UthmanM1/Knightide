import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send";
import { paymentFailedEmail } from "@/lib/email/templates";
import { provisionCheckout, syncSubscription } from "@/lib/membership";
import { siteUrl } from "@/lib/site";
import { isTrainerSubscription, provisionTrainerCheckout, syncTrainerSubscription } from "@/lib/trainers";

// Member plans and trainer subscriptions are kept apart.
const syncAny = (sub: Stripe.Subscription) => (isTrainerSubscription(sub) ? syncTrainerSubscription(sub) : syncSubscription(sub));

// Stripe webhook: keeps memberships in step with Stripe. Checkout and the success page also confirm
// subscriptions directly (lib/membership.ts), so a delayed webhook never blocks a new member.
// Signature verified; every event id is logged once (idempotent); if processing
// fails the log row is removed and we return 500 so Stripe retries.

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.kind === "trainer") await provisionTrainerCheckout(session);
      else await provisionCheckout(session);
      break;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      await syncAny(event.data.object as Stripe.Subscription);
      break;
    }

    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      if (invoice.subscription) await syncAny(await stripe.subscriptions.retrieve(invoice.subscription as string));
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const sub = invoice.subscription ? await stripe.subscriptions.retrieve(invoice.subscription as string) : null;
      if (sub) await syncAny(sub);
      if (invoice.customer && invoice.customer_email) {
        const back = sub && isTrainerSubscription(sub) ? "/app/coach" : "/app/membership";
        const portal = await stripe.billingPortal.sessions.create({ customer: invoice.customer as string, return_url: `${siteUrl()}${back}` });
        const mail = paymentFailedEmail(portal.url);
        await sendEmail(invoice.customer_email, mail.subject, mail.html, mail.text);
      }
      break;
    }
  }
}

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    return NextResponse.json({ error: `Signature verification failed: ${(err as Error).message}` }, { status: 400 });
  }

  const db = createAdminClient();
  const { error: logError } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (logError) {
    if (logError.code === "23505") return NextResponse.json({ received: true, duplicate: true });
    return NextResponse.json({ error: "Could not log event" }, { status: 500 });
  }

  try {
    await handle(event);
  } catch (err) {
    console.error(`Webhook ${event.type} failed:`, err);
    await db.from("stripe_events").delete().eq("id", event.id); // let Stripe retry
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
