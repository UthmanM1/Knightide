import { NextResponse } from "next/server";
import { CLUB_COOKIE, isClubCode } from "@/lib/club";

// New members: remember the club code while they sign up, then send them to create a free account.
// After sign-up, the dashboard reminds them to finish joining.
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const res = NextResponse.redirect(new URL("/access?plan=explorer", request.url));
  if (isClubCode(code)) {
    res.cookies.set(CLUB_COOKIE, code.toUpperCase(), { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 7 * 86400 });
  }
  return res;
}
