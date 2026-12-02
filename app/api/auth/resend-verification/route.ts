import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createEmailLink } from "@/lib/auth-links";
import { sendEmail } from "@/lib/email/send";
import { verifyEmail } from "@/lib/email/templates";
import { issueMemberKey, sendKeyEmail } from "@/lib/membership";
import { rateLimit } from "@/lib/rate-limit";

// POST { session_id? }: email the member their key and a verification link.
export async function POST(request: Request) {
  const { session_id } = await request.json().catch(() => ({}));
  const db = createAdminClient();

  let userId: string | null = (await (await createClient()).auth.getUser()).data.user?.id ?? null;
  if (!userId && typeof session_id === "string") {
    try {
      const s = await stripe.checkout.sessions.retrieve(session_id);
      if (s.status === "complete") userId = s.metadata?.user_id ?? null;
    } catch {}
  }
  if (!userId) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  if (!(await rateLimit(`resend:${userId}`, 3, 3600))) {
    return NextResponse.json({ error: "You've requested this a few times already. Please wait an hour or check your spam folder." }, { status: 429 });
  }

  const { data: u } = await db.auth.admin.getUserById(userId);
  const email = u?.user?.email;
  if (!email) return NextResponse.json({ error: "Account not found" }, { status: 404 });

  // Send the member key (creating one if they never got it) with a one-click verification link.
  const key = await issueMemberKey(db, userId);
  const { data: ent } = await db.from("entitlements").select("plan_id").eq("user_id", userId).maybeSingle();
  let sent: { ok: boolean };
  if (key) sent = await sendKeyEmail({ email, key, planId: ent?.plan_id ?? "explorer" });
  else {
    const mail = verifyEmail(await createEmailLink(email, "magiclink", "/onboarding"));
    sent = await sendEmail(email, mail.subject, mail.html, mail.text);
  }
  if (!sent.ok) return NextResponse.json({ error: "We couldn't send the email right now. Please try again shortly." }, { status: 502 });
  return NextResponse.json({ sent: true });
}
