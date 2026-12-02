"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function TrainerBillingButton({ label = "Manage trainer billing", className = "btn-secondary" }: { label?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button type="button" disabled={busy} className={className} onClick={async () => {
        setBusy(true); setError(null);
        const res = await fetch("/api/trainers/portal", { method: "POST" }).catch(() => null);
        const data = res ? await res.json().catch(() => ({})) : {};
        if (res?.ok && data.url) window.location.href = data.url;
        else { setError(data.error ?? "Couldn't open billing. Try again."); setBusy(false); }
      }}>{busy ? "Opening…" : label}</button>
      {error && <p role="alert" className="mt-2 text-sm text-danger-text">{error}</p>}
    </div>
  );
}

export function ReviewButtons({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function act(action: "approve" | "reject") {
    if (action === "reject" && !confirm("Reject this application? Their subscription is cancelled and their latest payment refunded in full.")) return;
    setBusy(action); setError(null);
    const res = await fetch(`/api/admin/trainers/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, note }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) { setError(data.error ?? "Couldn't update. Try again."); setBusy(null); return; }
    setBusy(null);
    router.refresh();
  }
  return (
    <div className="mt-4 space-y-3">
      <label className="block text-xs text-mist-400">
        Note to the trainer (optional, included in the email)
        <textarea rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-mist-100" />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!!busy} onClick={() => act("approve")} className="btn-primary">{busy === "approve" ? "Approving…" : "Approve"}</button>
        <button type="button" disabled={!!busy} onClick={() => act("reject")} className="btn-secondary">{busy === "reject" ? "Rejecting…" : "Reject and refund"}</button>
      </div>
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    </div>
  );
}
