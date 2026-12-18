import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Tracked demo link used in outreach emails: /r/<track_token> records the visit and forwards to
// the public demo. Unknown tokens still go to the demo, so a mistyped link never shows an error.
// Email security scanners open links automatically; they're logged as likely bots and not counted.
const BOT_UA = /bot|crawl|spider|preview|scan|safelinks|proofpoint|mimecast|barracuda|messagelabs|python|curl|wget|headless|go-http|java\/|okhttp|facebookexternalhit|slack|whatsapp|google-?inspection/i;

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const dest = new URL("/xr", request.url);
  dest.searchParams.set("utm_source", "outreach");
  if (/^[a-f0-9]{24}$/.test(token)) {
    const ua = request.headers.get("user-agent") ?? "";
    const likelyBot = !ua || BOT_UA.test(ua);
    try {
      await createAdminClient().rpc("record_outreach_click", { p_token: token, p_user_agent: ua, p_likely_bot: likelyBot });
    } catch {
      // Never block the visitor because tracking failed.
    }
  }
  return NextResponse.redirect(dest, 302);
}

// Some scanners send HEAD first; forward without recording.
export function HEAD(request: Request) {
  return NextResponse.redirect(new URL("/xr", request.url), 302);
}
