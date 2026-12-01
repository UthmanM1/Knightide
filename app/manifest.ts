import type { MetadataRoute } from "next";

// Makes Knightide installable from the browser on desktop (Chrome, Edge, Safari "Add to Dock"),
// phones and tablets (Add to Home Screen) and headset browsers. No app store account needed.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Knightide",
    short_name: "Knightide",
    description: "Qualified Human Trainer coaching, transparent AI Trainer assistance and immersive XR sessions.",
    start_url: "/app/dashboard?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "any",
    background_color: "#07090a",
    theme_color: "#07090a",
    categories: ["health", "fitness", "sports"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Start XR session", url: "/app/xr", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Dashboard", url: "/app/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
