import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/site";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { ensureMemberRows, issueMemberKey, sendKeyEmail } from "@/lib/membership";

// Free Explorer account: created immediately, gets a one-time member key (shown on /welcome and
// emailed), then verify -> onboarding -> member area with Explorer access.
export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  if (!isEmail(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (typeof password !== "string" || password.length < 12) {
    return NextResponse.json({ error: "Password must be at least 12 characters" }, { status: 400 });
  }
  if (!(await rateLimit(`register:${clientIp(request)}`, 8, 3600)) || !(await rateLimit(`register-email:${email.toLowerCase()}`, 3, 3600))) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const db = createAdminClient();
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error || !created.data.user) {
    const exists = /already|registered|exists/i.test(created.error?.message ?? "");
    return NextResponse.json(
      { error: exists ? "An account with this email already exists. Sign in instead." : "Could not create your account." },
      { status: exists ? 409 : 400 }
    );
  }
  const id = created.data.user.id;
  await ensureMemberRows(db, id);
  try {
    const key = await issueMemberKey(db, id);
    if (key) await sendKeyEmail({ email, key, planId: "explorer" });
  } catch (e) {
    console.error("Explorer key email failed:", e);
  }

  await (await createClient()).auth.signInWithPassword({ email, password });
  return NextResponse.json({ ok: true, next: "/welcome" });
}
