"use client";

import { useState } from "react";
import { Lock } from "@/components/icons";
import { DISCIPLINE_LABEL } from "@/lib/xr/library";

const input = "w-full rounded-sm border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-500";
const label = "text-sm font-medium text-mist-100";

type Qual = { title: string; awarding_body: string; year: string; reference: string };
const emptyQual = (): Qual => ({ title: "", awarding_body: "", year: "", reference: "" });

// Human Trainer application: profile and qualifications, then Stripe Checkout for £19/month.
export default function TrainerApplyForm({ signedInEmail = null, defaultName = "", price }: { signedInEmail?: string | null; defaultName?: string; price: string }) {
  const [fullName, setFullName] = useState(defaultName);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [languages, setLanguages] = useState("English");
  const [experienceYears, setExperienceYears] = useState("");
  const [quals, setQuals] = useState<Qual[]>([emptyQual()]);
  const [insured, setInsured] = useState(false);
  const [insurer, setInsurer] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (d: string) => setDisciplines((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  const setQual = (i: number, k: keyof Qual, v: string) => setQuals((q) => q.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/trainers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName, email, password, phone, city, country, disciplines,
          languages: languages.split(",").map((s) => s.trim()).filter(Boolean),
          experienceYears, qualifications: quals, insured, insurer, bio, website, agree,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error ?? "Something went wrong. Please try again.");
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-8" noValidate>
      <fieldset className="space-y-4">
        <legend className="font-display text-xl uppercase">1. Your account</legend>
        {signedInEmail ? (
          <p className="text-sm text-mist-300">Applying as <strong className="text-mist-100">{signedInEmail}</strong>.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t-email" className={label}>Email</label>
              <input id="t-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${input} mt-2`} placeholder="you@yourgym.com" />
            </div>
            <div>
              <label htmlFor="t-password" className={label}>Password</label>
              <input id="t-password" type="password" autoComplete="new-password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} className={`${input} mt-2`} placeholder="At least 12 characters" />
            </div>
            <p className="text-xs text-mist-500 sm:col-span-2">Already a Knightide member? <a href="/access?next=/trainers%23apply" className="text-lime-500 hover:text-lime-400">Sign in first</a> and apply with the same account.</p>
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl uppercase">2. About you</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="t-name" className={label}>Full name</label>
            <input id="t-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${input} mt-2`} autoComplete="name" />
          </div>
          <div>
            <label htmlFor="t-city" className={label}>Town or city</label>
            <input id="t-city" value={city} onChange={(e) => setCity(e.target.value)} className={`${input} mt-2`} placeholder="Manchester" />
          </div>
          <div>
            <label htmlFor="t-country" className={label}>Country</label>
            <input id="t-country" value={country} onChange={(e) => setCountry(e.target.value)} className={`${input} mt-2`} />
          </div>
          <div>
            <label htmlFor="t-phone" className={label}>Phone <span className="text-mist-500">(optional)</span></label>
            <input id="t-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${input} mt-2`} autoComplete="tel" />
          </div>
          <div>
            <label htmlFor="t-years" className={label}>Years coaching</label>
            <input id="t-years" type="number" min={0} max={70} value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} className={`${input} mt-2`} />
          </div>
        </div>
        <div>
          <span className={label}>Disciplines you coach</span>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Disciplines you coach">
            {Object.entries(DISCIPLINE_LABEL).map(([id, name]) => (
              <button key={id} type="button" onClick={() => toggle(id)} aria-pressed={disciplines.includes(id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${disciplines.includes(id) ? "border-lime-500 bg-lime-500 text-ink-950" : "border-ink-600 text-mist-300 hover:text-mist-100"}`}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-lang" className={label}>Languages you coach in</label>
            <input id="t-lang" value={languages} onChange={(e) => setLanguages(e.target.value)} className={`${input} mt-2`} placeholder="English, Yoruba" />
          </div>
          <div>
            <label htmlFor="t-web" className={label}>Website or social <span className="text-mist-500">(optional)</span></label>
            <input id="t-web" value={website} onChange={(e) => setWebsite(e.target.value)} className={`${input} mt-2`} placeholder="instagram.com/yourname" />
          </div>
        </div>
        <div>
          <label htmlFor="t-bio" className={label}>Short bio <span className="text-mist-500">(shown to members once you&apos;re approved)</span></label>
          <textarea id="t-bio" rows={4} maxLength={1200} value={bio} onChange={(e) => setBio(e.target.value)} className={`${input} mt-2`} placeholder="Who you coach, your style and what clients can expect." />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl uppercase">3. Qualifications and insurance</legend>
        <p className="text-sm text-mist-400">For example: Level 3 Personal Trainer, England Boxing coach, BJJ black belt, UEFA C licence. We check each one before your tools unlock.</p>
        {quals.map((q, i) => (
          <div key={i} className="grid gap-3 rounded-sm border border-ink-600 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={`q-title-${i}`} className={label}>Qualification</label>
              <input id={`q-title-${i}`} value={q.title} onChange={(e) => setQual(i, "title", e.target.value)} className={`${input} mt-2`} placeholder="Level 3 Diploma in Personal Training" />
            </div>
            <div>
              <label htmlFor={`q-body-${i}`} className={label}>Awarding body</label>
              <input id={`q-body-${i}`} value={q.awarding_body} onChange={(e) => setQual(i, "awarding_body", e.target.value)} className={`${input} mt-2`} placeholder="Active IQ, YMCA, REPs, England Boxing" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`q-year-${i}`} className={label}>Year</label>
                <input id={`q-year-${i}`} inputMode="numeric" maxLength={4} value={q.year} onChange={(e) => setQual(i, "year", e.target.value)} className={`${input} mt-2`} />
              </div>
              <div>
                <label htmlFor={`q-ref-${i}`} className={label}>Certificate no.</label>
                <input id={`q-ref-${i}`} value={q.reference} onChange={(e) => setQual(i, "reference", e.target.value)} className={`${input} mt-2`} />
              </div>
            </div>
            {quals.length > 1 && (
              <button type="button" onClick={() => setQuals((all) => all.filter((_, j) => j !== i))} className="text-left text-xs text-mist-500 hover:text-mist-100 sm:col-span-2">Remove</button>
            )}
          </div>
        ))}
        {quals.length < 8 && (
          <button type="button" onClick={() => setQuals((q) => [...q, emptyQual()])} className="btn-secondary">Add another qualification</button>
        )}
        <label className="flex items-start gap-3 text-sm text-mist-100">
          <input type="checkbox" checked={insured} onChange={(e) => setInsured(e.target.checked)} className="mt-1 h-4 w-4 accent-lime-500" />
          <span>I hold current professional liability insurance for coaching.</span>
        </label>
        {insured && (
          <div>
            <label htmlFor="t-insurer" className={label}>Insurer <span className="text-mist-500">(optional)</span></label>
            <input id="t-insurer" value={insurer} onChange={(e) => setInsurer(e.target.value)} className={`${input} mt-2`} placeholder="Insure4Sport, Balens, Hiscox" />
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl uppercase">4. Subscription</legend>
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-sm border border-lime-500/40 bg-ink-900 p-4">
          <div>
            <div className="font-display text-lg uppercase">Knightide Human Trainer</div>
            <p className="text-xs text-mist-400">Billed monthly. Cancel any time. Full refund if we can&apos;t verify you.</p>
          </div>
          <div className="font-display text-3xl text-lime-400">{price}</div>
        </div>
        <label className="flex items-start gap-3 text-sm text-mist-100">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-lime-500" />
          <span>
            My details are accurate and I agree to the <a href="/terms" className="text-lime-500 hover:text-lime-400">Terms</a> and{" "}
            <a href="/safety" className="text-lime-500 hover:text-lime-400">Safety standards</a>. I understand coach tools open only after Knightide verifies my qualifications.
          </span>
        </label>
      </fieldset>

      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full justify-center sm:w-auto">
        {busy ? "Opening secure payment…" : `Continue to payment · ${price}`}
      </button>
      <p className="flex items-center gap-2 text-xs text-mist-500"><Lock className="h-4 w-4" /> Card details are entered on Stripe&apos;s secure page, never on Knightide.</p>
    </form>
  );
}
