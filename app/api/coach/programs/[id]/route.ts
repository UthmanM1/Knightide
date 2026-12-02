import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCoach } from "@/lib/coach";
import { parseProgram } from "@/lib/xr/validateProgram";

async function coachOrNull() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !(await getCoach(supabase, user))) return null;
  return { supabase, user };
}

// PUT: update a session you own.
export async function PUT(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const c = await coachOrNull();
  if (!c) return NextResponse.json({ error: "Coach access required" }, { status: 403 });
  const parsed = parseProgram(await request.json().catch(() => ({})));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await c.supabase.from("xr_programs").update(parsed.program).eq("id", params.id).eq("coach_id", c.user.id).select("id");
  if (error) return NextResponse.json({ error: "Could not save the session" }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  return NextResponse.json({ id: params.id });
}

// DELETE: archive a session (clients keep their history).
export async function DELETE(_request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const c = await coachOrNull();
  if (!c) return NextResponse.json({ error: "Coach access required" }, { status: 403 });
  const { error } = await c.supabase.from("xr_programs").update({ is_archived: true }).eq("id", params.id).eq("coach_id", c.user.id);
  if (error) return NextResponse.json({ error: "Could not archive" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
