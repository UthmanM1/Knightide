"use client";

import { useEffect, useState } from "react";
import { MOBILE_APP_AVAILABLE } from "@/lib/device";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

type Platform = "ios" | "mac-safari" | "android" | "desktop" | "other";

function detect(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = navigator.maxTouchPoints > 1 && /Macintosh/.test(ua);
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return "ios";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "mac-safari";
  if (/Android/.test(ua)) return "android";
  if (/Windows|Macintosh|Linux|CrOS/.test(ua)) return "desktop";
  return "other";
}

const MANUAL: Record<Platform, string> = {
  ios: "In Safari, tap Share, then Add to Home Screen.",
  "mac-safari": "In Safari, choose File, then Add to Dock.",
  android: "Open your browser menu (⋮) and tap Install app or Add to Home screen.",
  desktop: "Use Chrome or Edge: click the install icon at the right of the address bar, or open the menu and choose Install Knightide.",
  other: "Open your browser menu and look for Install app or Add to Home Screen. In a headset browser, add Knightide to your library or bookmarks.",
};

// Install button for the Knightide app. Uses the browser's install prompt where available
// (Chrome, Edge, Android, Quest browser) and shows short instructions elsewhere (Safari).
export default function InstallApp({ className = "" }: { className?: string }) {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    setPlatform(detect());
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as PromptEvent); }; // we show our own button
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  const mobile = platform === "ios" || platform === "android";
  if (mobile && !MOBILE_APP_AVAILABLE && !installed) {
    return (
      <p className={`text-sm text-mist-300 ${className}`}>
        The phone and tablet app is coming soon. Until then, use Knightide in your browser here, or install it on a computer or headset.
      </p>
    );
  }

  if (installed) return <p className={`text-sm text-lime-400 ${className}`}>Knightide is installed on this device.</p>;

  return (
    <div className={className}>
      <button
        type="button"
        className="btn-primary"
        onClick={async () => {
          if (prompt) {
            await prompt.prompt();
            const { outcome } = await prompt.userChoice;
            if (outcome === "accepted") setPrompt(null);
          } else {
            setShowHelp(true);
          }
        }}
      >
        Install Knightide
      </button>
      {showHelp && platform && <p role="status" className="mt-3 text-sm text-mist-300">{MANUAL[platform]}</p>}
    </div>
  );
}
