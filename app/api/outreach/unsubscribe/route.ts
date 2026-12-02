import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// One-click unsubscribe for outreach emails (RFC 8058 List-Unsubscribe-Post) and the link in the email.
async function unsubscribe(token: string | null) {
  if (!token || !/^[a-f0-9]{36}$/.test(token)) return false;
  const db = createAdminClient();
  const { data: lead } = await db.from("outreach_leads").select("id, email").eq("unsubscribe_token", token).maybeSingle();
  if (!lead) return false;
  await db.from("outreach_leads").update({ status: "opted_out" }).eq("id", lead.id);
  if (lead.email) await db.from("outreach_suppressions").upsert({ email: lead.email.toLowerCase(), reason: "unsubscribed" });
  return true;
}

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t");
  await unsubscribe(token);
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t");
  await unsubscribe(token);
  return NextResponse.redirect(new URL("/unsubscribe", request.url));
}
