"use client";

import { useState } from "react";

// Starts Stripe checkout for a signed-in member (free trial if they're eligible).
export default function UpgradeButton({ planId, label, className = "btn-primary" }: { planId: "flex" | "complete"; label: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button type="button" disabled={busy} className={className} onClick={async () => {
        setBusy(true); setError(null);
        const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planId }) }).catch(() => null);
        const data = res ? await res.json().catch(() => ({})) : {};
        if (!res || !res.ok) { setError(data.error ?? "Couldn't start checkout. Please try again."); setBusy(false); return; }
        window.location.href = data.url;
      }}>{busy ? "Opening checkout…" : label}</button>
      {error && <p role="alert" className="mt-2 text-xs text-danger-text">{error}</p>}
    </div>
  );
}
