import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCoach } from "@/lib/coach";

// POST { clientId, programId, note? } - assign one of your sessions to an active client.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !(await getCoach(supabase, user))) return NextResponse.json({ error: "Coach access required" }, { status: 403 });
  const { clientId, programId, note } = await request.json().catch(() => ({}));
  if (typeof clientId !== "string" || typeof programId !== "string") return NextResponse.json({ error: "Choose a client and a session" }, { status: 400 });

  const [{ data: link }, { data: program }] = await Promise.all([
    supabase.from("coach_clients").select("id").eq("coach_id", user.id).eq("client_id", clientId).eq("status", "active").maybeSingle(),
    supabase.from("xr_programs").select("id").eq("id", programId).eq("coach_id", user.id).eq("is_archived", false).maybeSingle(),
  ]);
  if (!link) return NextResponse.json({ error: "That person isn't an active client" }, { status: 400 });
  if (!program) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  const { error } = await supabase.from("xr_assignments").insert({
    coach_id: user.id, client_id: clientId, program_id: programId,
    note: typeof note === "string" ? note.trim().slice(0, 600) || null : null,
  });
  if (error) return NextResponse.json({ error: "Could not assign the session" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
