import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Route protection. Joining is: choose plan -> account -> member key (/welcome) -> onboarding -> member area.
//   logged out        -> /access?next=<path>
//   not verified      -> /welcome  (shows the member key and verifies it)
//   not onboarded     -> /onboarding
//   Explorer (free)   -> paid-only areas redirect to Membership with an upgrade prompt
const PAID_ONLY = ["/app/training", "/app/events", "/app/communication"];

// Cross-site request protection for the API: a state-changing request that says it came from
// another website is refused. (Stripe's webhook and email one-click unsubscribe carry no
// browser Origin and are verified by signature or token instead.)
const ORIGIN_EXEMPT = ["/api/stripe/webhook", "/api/outreach/unsubscribe"];
function crossSite(request: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return false;
  if (ORIGIN_EXEMPT.some((p) => request.nextUrl.pathname.startsWith(p))) return false;
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "cross-site";
  try { return new URL(origin).host !== request.headers.get("host"); } catch { return true; }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return crossSite(request) ? NextResponse.json({ error: "Cross-site request refused" }, { status: 403 }) : NextResponse.next();
  }
  const response = NextResponse.next();

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  // Keep any refreshed session cookies when we redirect.
  const withCookies = (r: NextResponse) => {
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };
  const redirect = (to: string) => withCookies(NextResponse.redirect(new URL(to, request.url)));

  if (!user) {
    const url = new URL("/access", request.url);
    url.searchParams.set("next", pathname);
    return withCookies(NextResponse.redirect(url));
  }

  const [{ data: ent }, { data: profile }] = await Promise.all([
    supabase.from("entitlements").select("active, verified, plan_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("onboarding_completed_at").eq("id", user.id).maybeSingle(),
  ]);
  const verified = !!ent?.verified;
  const onboarded = !!profile?.onboarding_completed_at;
  const home = onboarded ? "/app/dashboard" : "/onboarding";

  // /verify is the old name for /welcome.
  if (pathname.startsWith("/verify")) return redirect(verified ? home : "/welcome");
  if (pathname.startsWith("/onboarding")) {
    if (!verified) return redirect("/welcome");
    return onboarded ? redirect("/app/dashboard") : response;
  }
  // /app/*
  if (!ent) return redirect("/welcome");
  if (!verified) return redirect("/welcome");
  if (!onboarded) return redirect("/onboarding");
  const explorer = !ent.active || !ent.plan_id || ent.plan_id === "explorer";
  if (explorer && PAID_ONLY.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return redirect(`/app/membership?upgrade=${encodeURIComponent(pathname.split("/")[2] ?? "")}`);
  }
  return response;
}

export const config = { matcher: ["/app/:path*", "/onboarding", "/verify", "/api/:path*"] };
