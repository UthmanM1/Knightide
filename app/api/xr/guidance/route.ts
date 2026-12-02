import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST { guidance: "human" | "ai" | "mixed" } - remembers who the member prefers to guide sessions.
export async function POST(request: Request) {
  const { guidance } = await request.json().catch(() => ({}));
  if (!["human", "ai", "mixed"].includes(guidance)) return NextResponse.json({ error: "Invalid choice" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { error } = await supabase.from("profiles").update({ guidance_mode: guidance }).eq("id", user.id);
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
