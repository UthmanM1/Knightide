"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const input = "w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-mist-100";

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  return { ok: !!res?.ok, data };
}

export function InviteForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      const r = await call("/api/coach/clients", "POST", { email });
      setBusy(false);
      if (!r.ok) return setMsg({ ok: false, text: r.data.error ?? "Couldn't send the invite." });
      setMsg({ ok: true, text: r.data.emailed ? `Invitation sent to ${email}.` : `Invite created, but the email couldn't be sent. Check email settings.` });
      setEmail(""); router.refresh();
    }}>
      <div className="flex-1">
        <label htmlFor="invite-email" className="mb-1 block text-xs font-semibold text-mist-400">Client email</label>
        <input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      </div>
      <button className="btn-primary" disabled={busy}>{busy ? "Sending…" : "Invite client"}</button>
      {msg && <p role="status" className={`text-sm sm:basis-full ${msg.ok ? "text-lime-400" : "text-danger-text"}`}>{msg.text}</p>}
    </form>
  );
}

export function AssignForm({ clientId, programs }: { clientId: string; programs: { id: string; title: string }[] }) {
  const router = useRouter();
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!programs.length) return <p className="text-sm text-mist-400">Create a session first, then assign it here.</p>;
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      const r = await call("/api/coach/assignments", "POST", { clientId, programId, note });
      setBusy(false);
      if (!r.ok) return setMsg({ ok: false, text: r.data.error ?? "Couldn't assign." });
      setMsg({ ok: true, text: "Assigned. It's now in their XR sessions." });
      setNote(""); router.refresh();
    }}>
      <select aria-label="Session to assign" value={programId} onChange={(e) => setProgramId(e.target.value)} className={input}>
        {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select>
      <textarea aria-label="Note for your client" maxLength={600} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for your client (optional)" className={input} />
      <button className="btn-primary" disabled={busy}>{busy ? "Assigning…" : "Assign session"}</button>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-lime-400" : "text-danger-text"}`}>{msg.text}</p>}
    </form>
  );
}

export function ConfirmButton({ url, label, confirmText, redirectTo, className = "btn-secondary" }: { url: string; label: string; confirmText: string; redirectTo?: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" className={className} disabled={busy} onClick={async () => {
      if (!confirm(confirmText)) return;
      setBusy(true);
      const r = await call(url, "DELETE");
      setBusy(false);
      if (!r.ok) return alert(r.data.error ?? "Something went wrong.");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    }}>{busy ? "…" : label}</button>
  );
}

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (done) return <p className="text-sm text-lime-400">You&apos;re connected. Sessions your trainer assigns will appear in XR sessions.</p>;
  return (
    <div className="space-y-3">
      <button type="button" className="btn-primary" disabled={busy} onClick={async () => {
        setBusy(true); setError(null);
        const r = await call("/api/coach/accept", "POST", { token });
        setBusy(false);
        if (!r.ok) return setError(r.data.error ?? "Couldn't accept the invitation.");
        setDone(true); router.refresh();
      }}>{busy ? "Accepting…" : "Accept invitation"}</button>
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    </div>
  );
}

export function ClubLinkActions({ url }: { url: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (method: "POST" | "DELETE", confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setMsg(null);
    const r = await call("/api/coach/club-code", method);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.data.error ?? "Something went wrong." });
    setMsg({ ok: true, text: method === "POST" ? "Your club link is ready." : "Link turned off." });
    router.refresh();
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {url ? (
        <>
          <button type="button" className="btn-primary" onClick={async () => {
            try { await navigator.clipboard.writeText(url); setMsg({ ok: true, text: "Link copied." }); } catch { setMsg({ ok: false, text: "Couldn't copy. Select the link and copy it instead." }); }
          }}>Copy link</button>
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => run("POST", "Make a new link? The current link and QR code will stop working. Members who already joined keep their trial.")}>New link</button>
          <button type="button" className="text-xs font-semibold text-mist-400 underline hover:text-mist-100" disabled={busy} onClick={() => run("DELETE", "Turn off this link? Members who already joined keep their trial.")}>Turn off</button>
        </>
      ) : (
        <button type="button" className="btn-primary" disabled={busy} onClick={() => run("POST")}>{busy ? "Creating…" : "Create club link"}</button>
      )}
      {msg && <p role="status" className={`text-sm basis-full ${msg.ok ? "text-lime-400" : "text-danger-text"}`}>{msg.text}</p>}
    </div>
  );
}
