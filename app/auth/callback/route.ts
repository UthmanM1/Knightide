import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeNext } from "@/lib/site";

// Return point for "Continue with Google / Apple" (Supabase OAuth, PKCE).
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const next = safeNext(params.get("next"), "/app/dashboard");
  const fail = NextResponse.redirect(new URL("/access?error=oauth", request.url));
  if (!code) return fail;

  const supabase = createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail;

  // First sign-in: create the same rows as email sign-up. Never overwrite an existing membership.
  const db = createAdminClient();
  await db.from("profiles").upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });
  await db.from("entitlements").upsert({ user_id: user.id, active: false, verified: false }, { onConflict: "user_id", ignoreDuplicates: true });
  // Google and Apple have already verified the email address.
  if (user.email_confirmed_at) {
    await db.from("entitlements").update({ verified: true, updated_at: new Date().toISOString() }).eq("user_id", user.id).eq("verified", false);
    await db.from("member_keys").update({ used: true, key_encrypted: null }).eq("user_id", user.id).eq("used", false);
  }
  return NextResponse.redirect(new URL(next, request.url));
}
