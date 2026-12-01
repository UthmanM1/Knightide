"use client";

import { useState } from "react";
import FormField from "@/components/ui/FormField";

const inputClass = "w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-mist-100";

// Shared public contact form. Posts to /api/contact, which emails the team inbox
// (reply-to set to the visitor) and sends the visitor a confirmation.
export default function ContactForm({
  kind,
  context,
  idPrefix,
  onSent,
}: {
  kind: "support" | "event";
  context: string;
  idPrefix: string;
  onSent: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState("");
  const [message, setMessage] = useState("");
  const [contactMethod, setContactMethod] = useState("Email");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = (f: string) => `${idPrefix}-${f}`;

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind,
              context,
              name,
              email,
              message,
              website,
              order: kind === "support" ? order : undefined,
              contactMethod: kind === "event" ? contactMethod : undefined,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error ?? "Something went wrong. Please try again.");
            return;
          }
          onSent();
        } catch {
          setError("Network error. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <FormField id={id("name")} label="Name">
        <input id={id("name")} required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </FormField>
      <FormField id={id("email")} label="Email">
        <input id={id("email")} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
      </FormField>
      {kind === "support" && (
        <FormField id={id("order")} label="Order reference (optional)">
          <input id={id("order")} maxLength={100} value={order} onChange={(e) => setOrder(e.target.value)} className={inputClass} />
        </FormField>
      )}
      <FormField id={id("message")} label={kind === "event" ? "What do you need?" : "Message"}>
        <textarea id={id("message")} required maxLength={5000} rows={kind === "event" ? 3 : 4} value={message} onChange={(e) => setMessage(e.target.value)} className={inputClass} />
      </FormField>
      {kind === "event" && (
        <FormField id={id("contact")} label="Preferred contact method">
          <select id={id("contact")} value={contactMethod} onChange={(e) => setContactMethod(e.target.value)} className={inputClass}>
            <option>Email</option>
            <option>Phone</option>
          </select>
        </FormField>
      )}
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute left-[-9999px] h-0 w-0 opacity-0" name="website" />
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? "Sending…" : kind === "event" ? "Send request" : "Send message"}
      </button>
    </form>
  );
}
