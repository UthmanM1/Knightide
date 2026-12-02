import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// DELETE: remove an assignment from a client's list (history is kept).
export async function DELETE(_request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { error } = await supabase.from("xr_assignments").update({ is_archived: true }).eq("id", params.id).eq("coach_id", user.id);
  if (error) return NextResponse.json({ error: "Could not remove" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
