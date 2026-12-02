import { NextResponse, type NextRequest } from "next/server";
import { isPhoneOrTablet, MOBILE_APP_AVAILABLE } from "@/lib/device";

// The web app manifest. Desktop and headset browsers get an installable app. Phones and tablets
// get a plain browser manifest (display: "browser"), so they aren't offered an install until the
// mobile and tablet app is released. Flip MOBILE_APP_AVAILABLE in lib/device.ts to enable it.
export const dynamic = "force-dynamic";

const ICONS = [
  { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];

export function GET(request: NextRequest) {
  const mobile = !MOBILE_APP_AVAILABLE && isPhoneOrTablet(request.headers.get("user-agent"));
  const base = {
    id: "/",
    name: "Knightide",
    short_name: "Knightide",
    description: "Qualified Human Trainer coaching, transparent AI Trainer assistance and immersive XR sessions.",
    start_url: mobile ? "/" : "/app/dashboard?source=pwa",
    scope: "/",
    background_color: "#07090a",
    theme_color: "#07090a",
    categories: ["health", "fitness", "sports"],
    icons: ICONS,
  };
  const manifest = mobile
    ? { ...base, display: "browser" }
    : {
        ...base,
        display: "standalone",
        display_override: ["window-controls-overlay", "standalone"],
        orientation: "any",
        shortcuts: [
          { name: "Start XR session", url: "/app/xr", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Dashboard", url: "/app/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
        ],
      };
  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "private, no-store",
      Vary: "User-Agent",
    },
  });
}
