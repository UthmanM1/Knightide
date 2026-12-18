"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function JoinClub({ code, coachName }: { code: string; coachName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <button type="button" className="btn-primary" disabled={busy} onClick={async () => {
        setBusy(true); setError(null);
        const res = await fetch("/api/club/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }).catch(() => null);
        const data = res ? await res.json().catch(() => ({})) : {};
        if (!res?.ok) { setBusy(false); return setError(data.error ?? "Couldn't join the club."); }
        router.push("/app/xr?joined=club"); router.refresh();
      }}>{busy ? "Joining…" : `Join ${coachName}'s club`}</button>
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    </div>
  );
}
