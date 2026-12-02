"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Provider = "google" | "apple";

// Each button only appears once its provider is switched on in Supabase and flagged here.
const ENABLED: Record<Provider, boolean> = {
  google: process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true",
  apple: process.env.NEXT_PUBLIC_AUTH_APPLE === "true",
};

const LABEL: Record<Provider, string> = { google: "Continue with Google", apple: "Continue with Apple" };

export const socialSignInEnabled = ENABLED.google || ENABLED.apple;

export default function SocialSignIn({ next }: { next: string }) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!socialSignInEnabled) return null;

  async function go(provider: Provider) {
    setBusy(provider);
    setError(null);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) {
      setError("Couldn't open sign-in. Please try again or use email.");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {(["google", "apple"] as Provider[]).filter((p) => ENABLED[p]).map((p) => (
        <button key={p} type="button" disabled={busy !== null} onClick={() => go(p)} className="btn-secondary w-full justify-center">
          {busy === p ? "Opening…" : LABEL[p]}
        </button>
      ))}
      {error && <p role="alert" className="text-xs text-danger-text">{error}</p>}
      <div className="flex items-center gap-3 text-xs text-mist-500">
        <span className="h-px flex-1 bg-ink-600" />or use email<span className="h-px flex-1 bg-ink-600" />
      </div>
    </div>
  );
}
