import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CLUB_COOKIE, isClubCode } from "@/lib/club";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const ERRORS: Record<string, [string, number]> = {
  club_code_invalid: ["This club link has expired or been turned off. Ask your coach for a new one.", 404],
  club_code_own: ["This is your own club link.", 400],
  club_code_full: ["This club link has reached its limit. Ask your coach for a new one.", 409],
};

// POST { code } - the signed-in member joins a coach's club: free full-library trial + connected to the coach.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { code } = await request.json().catch(() => ({}));
  if (!isClubCode(code)) return NextResponse.json({ error: "This club link isn't valid." }, { status: 400 });
  if (!(await rateLimit(`club-join:${user.id}`, 10, 3600)) || !(await rateLimit(`club-join-ip:${clientIp(request)}`, 30, 3600))) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  const db = createAdminClient();
  const { data, error } = await db.rpc("redeem_club_code", { p_code: code.toUpperCase(), p_user: user.id }).single<{ coach_id: string; trial_ends_at: string }>();
  if (error || !data) {
    const known = Object.keys(ERRORS).find((k) => error?.message?.includes(k));
    const [msg, status] = known ? ERRORS[known] : ["Could not join the club", 500];
    return NextResponse.json({ error: msg }, { status });
  }

  // Connect them to the coach, the same as an accepted invite (reusing a pending invite to the same email).
  const email = user.email.toLowerCase();
  const open = () => db.from("coach_clients").select("id, status").eq("coach_id", data.coach_id).in("status", ["invited", "active"]).limit(1);
  const byClient = await open().eq("client_id", user.id).maybeSingle();
  const existing = byClient.data ?? (await open().eq("invite_email", email).maybeSingle()).data;
  if (!existing) {
    await db.from("coach_clients").insert({ coach_id: data.coach_id, client_id: user.id, invite_email: email, status: "active", accepted_at: new Date().toISOString() });
  } else if (existing.status === "invited") {
    await db.from("coach_clients").update({ client_id: user.id, status: "active", accepted_at: new Date().toISOString(), invite_token_hash: null }).eq("id", existing.id);
  }

  const res = NextResponse.json({ ok: true, trialEndsAt: data.trial_ends_at });
  res.cookies.delete(CLUB_COOKIE);
  return res;
}
