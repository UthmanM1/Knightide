const PRODUCTION_URL = "https://www.knightide.com";

/**
 * The public address used in emails, Stripe and sign-in redirects. A missing or local
 * NEXT_PUBLIC_SITE_URL on the live site would send members to "localhost", so on Vercel a
 * local value is ignored and the production address (or the preview's own URL) is used.
 */
export function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const local = !configured || /localhost|127\.0\.0\.1/.test(configured);
  const onVercel = !!(process.env.VERCEL || process.env.NEXT_PUBLIC_VERCEL_ENV);
  // The bare domain's certificate isn't set up, so always use www for knightide.com.
  if (configured && (!local || !onVercel)) return configured.replace(/\/$/, "").replace(/^https?:\/\/knightide\.com$/i, PRODUCTION_URL);
  if (typeof window !== "undefined") return window.location.origin;
  const env = process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV;
  if (env === "production") return PRODUCTION_URL;
  const preview = process.env.VERCEL_URL ?? process.env.NEXT_PUBLIC_VERCEL_URL;
  if (preview) return `https://${preview}`;
  return onVercel ? PRODUCTION_URL : "http://localhost:3000";
}

// Only allow same-site relative paths, to prevent open redirects via ?next=
export function safeNext(next: string | null | undefined, fallback = "/app/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}

export function isEmail(v: unknown): v is string {
  return typeof v === "string" && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}
