import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// DELETE: end a coach-client connection (either side can). Assigned sessions stop being visible.
export async function DELETE(_request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { data, error } = await supabase
    .from("coach_clients")
    .update({ status: "ended", ended_at: new Date().toISOString(), invite_token_hash: null })
    .eq("id", params.id)
    .or(`coach_id.eq.${user.id},client_id.eq.${user.id}`)
    .select("id");
  if (error) return NextResponse.json({ error: "Could not end the connection" }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
