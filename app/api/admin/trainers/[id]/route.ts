import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { approveApplication, rejectApplication } from "@/lib/trainers";

// POST { action: "approve" | "reject", note? }  Knightide staff only.
export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isAdmin(user)) return NextResponse.json({ error: "Staff only" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { action?: string; note?: string };
  const note = typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 1000) : null;
  try {
    if (body.action === "approve") return NextResponse.json({ ok: true, ...(await approveApplication(params.id, note)) });
    if (body.action === "reject") return NextResponse.json({ ok: true, ...(await rejectApplication(params.id, note)) });
  } catch (e) {
    console.error("Trainer review failed:", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not update the application" }, { status: 500 });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
