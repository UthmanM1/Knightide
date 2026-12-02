import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashInviteToken } from "@/lib/coach";

// POST { token } - the signed-in member accepts a trainer's invitation.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { token } = await request.json().catch(() => ({}));
  if (typeof token !== "string" || token.length < 20) return NextResponse.json({ error: "This invitation link isn't valid." }, { status: 400 });

  const db = createAdminClient();
  const { data: invite } = await db.from("coach_clients").select("id, coach_id, invite_email, status").eq("invite_token_hash", hashInviteToken(token)).maybeSingle();
  if (!invite || invite.status !== "invited") return NextResponse.json({ error: "This invitation has expired or was already used." }, { status: 404 });
  if (invite.coach_id === user.id) return NextResponse.json({ error: "You can't accept your own invitation." }, { status: 400 });
  // The invite is tied to the email it was sent to.
  if (invite.invite_email !== user.email?.toLowerCase()) {
    return NextResponse.json({ error: `This invitation was sent to a different email address. Sign in with that address to accept it.` }, { status: 403 });
  }
  const { error } = await db
    .from("coach_clients")
    .update({ client_id: user.id, status: "active", accepted_at: new Date().toISOString(), invite_token_hash: null })
    .eq("id", invite.id)
    .eq("status", "invited");
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "You're already connected to this trainer." }, { status: 409 });
    return NextResponse.json({ error: "Could not accept the invitation" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
