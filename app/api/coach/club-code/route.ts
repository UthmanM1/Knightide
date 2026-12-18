import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCoach } from "@/lib/coach";
import { newClubCode } from "@/lib/club";
import { rateLimit } from "@/lib/rate-limit";

async function coachUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const coach = user ? await getCoach(supabase, user) : null;
  return user && coach ? user : null;
}

// POST - create a club trial link. Any earlier link stops working, so a leaked link can be replaced.
export async function POST() {
  const user = await coachUser();
  if (!user) return NextResponse.json({ error: "Coach access required" }, { status: 403 });
  if (!(await rateLimit(`club-code:${user.id}`, 10, 86400))) {
    return NextResponse.json({ error: "You've made a lot of new links today. Try again tomorrow." }, { status: 429 });
  }
  const db = createAdminClient();
  await db.from("club_codes").update({ is_active: false }).eq("coach_id", user.id).eq("is_active", true);
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await db.from("club_codes").insert({ coach_id: user.id, code: newClubCode() }).select("code").single();
    if (!error) return NextResponse.json({ ok: true, code: data.code });
    if (error.code !== "23505") break; // retry only on a (very unlikely) duplicate code
  }
  return NextResponse.json({ error: "Could not create the link" }, { status: 500 });
}

// DELETE - turn the current link off. Members who already joined keep their trial.
export async function DELETE() {
  const user = await coachUser();
  if (!user) return NextResponse.json({ error: "Coach access required" }, { status: 403 });
  await createAdminClient().from("club_codes").update({ is_active: false }).eq("coach_id", user.id).eq("is_active", true);
  return NextResponse.json({ ok: true });
}
