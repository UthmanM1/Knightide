import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCoach, hashInviteToken, newInviteToken } from "@/lib/coach";
import { isEmail, siteUrl } from "@/lib/site";
import { sendEmail } from "@/lib/email/send";
import { coachInviteEmail } from "@/lib/email/templates";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// POST { email } - invite a client. The invite is only linked to an account when they accept.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const coach = user ? await getCoach(supabase, user) : null;
  if (!user || !coach) return NextResponse.json({ error: "Coach access required" }, { status: 403 });

  const { email } = await request.json().catch(() => ({}));
  if (!isEmail(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (email.toLowerCase() === user.email?.toLowerCase()) return NextResponse.json({ error: "You can't invite yourself" }, { status: 400 });
  if (!(await rateLimit(`coach-invite:${user.id}`, 30, 86400)) || !(await rateLimit(`coach-invite-ip:${clientIp(request)}`, 60, 86400))) {
    return NextResponse.json({ error: "You've sent a lot of invites today. Try again tomorrow." }, { status: 429 });
  }

  const db = createAdminClient();
  const token = newInviteToken();
  const { error } = await db.from("coach_clients").insert({ coach_id: user.id, invite_email: email.toLowerCase(), invite_token_hash: hashInviteToken(token) });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "This person already has an invite or is your client." }, { status: 409 });
    return NextResponse.json({ error: "Could not create the invite" }, { status: 500 });
  }
  const mail = coachInviteEmail({ coachName: coach.full_name, acceptUrl: `${siteUrl()}/app/coach/accept?token=${encodeURIComponent(token)}` });
  const sent = await sendEmail(email, mail.subject, mail.html, mail.text);
  return NextResponse.json({ ok: true, emailed: sent.ok });
}
