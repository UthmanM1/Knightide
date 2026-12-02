import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site";

// Stripe Customer Portal for the trainer subscription (card, receipts, cancel).
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { data: app } = await supabase.from("trainer_applications").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!app?.stripe_customer_id) return NextResponse.json({ error: "No trainer billing account found" }, { status: 404 });
  const portal = await stripe.billingPortal.sessions.create({ customer: app.stripe_customer_id, return_url: `${siteUrl()}/app/coach` });
  return NextResponse.json({ url: portal.url });
}
