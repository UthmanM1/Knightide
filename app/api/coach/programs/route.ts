import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCoach } from "@/lib/coach";
import { parseProgram } from "@/lib/xr/validateProgram";

// POST: create a session (programme). Coaches only; RLS enforces ownership too.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !(await getCoach(supabase, user))) return NextResponse.json({ error: "Coach access required" }, { status: 403 });
  const parsed = parseProgram(await request.json().catch(() => ({})));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await supabase.from("xr_programs").insert({ ...parsed.program, coach_id: user.id }).select("id").single();
  if (error) return NextResponse.json({ error: "Could not save the session" }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
