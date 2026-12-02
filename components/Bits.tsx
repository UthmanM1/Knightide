import { ReactNode } from "react";
import { Check } from "./icons";

export function Checklist({ items }: { items: { title: string; body?: string }[] }) {
  return (
    <ul className="mt-5 space-y-3">
      {items.map((item) => (
        <li key={item.title} className="flex gap-3">
          <span className="mt-0.5 grid h-[22px] w-[22px] flex-none place-items-center rounded-full bg-lime-500/15 text-lime-500">
            <Check className="h-3 w-3" />
          </span>
          <div>
            <div className="font-semibold text-mist-100">{item.title}</div>
            {item.body && <div className="text-[15px] text-mist-400">{item.body}</div>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Stat({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div>
      <div className="font-display text-5xl font-semibold text-lime-500">{value}</div>
      <div className="mt-2 font-display text-lg font-semibold uppercase tracking-[.03em] text-mist-100">
        {label}
      </div>
      {note && <div className="mt-1 text-xs text-mist-500">{note}</div>}
    </div>
  );
}

export function Step({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <div className="card tilt flex min-h-[200px] flex-col justify-end gap-2 overflow-hidden">
      <em aria-hidden="true" className="ghost-mark !text-[6rem]">{number}</em>
      <span className="font-display text-lg font-semibold text-lime-500">{number}</span>
      <h3 className="font-display text-2xl">{title}</h3>
      <p className="text-sm text-mist-400">{body}</p>
    </div>
  );
}

export function FAQRow({ q, a }: { q: string; a: string }) {
  return (
    <div className="grid gap-2 border-b border-line py-5 sm:grid-cols-[1fr_1.3fr] sm:gap-8">
      <div className="text-sm font-semibold text-mist-100">{q}</div>
      <div className="text-sm text-mist-400">{a}</div>
    </div>
  );
}

export function TopicChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[12.5px] font-semibold leading-none text-amber-500">
      {children}
    </span>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-full border border-line bg-white/[.03] px-3 py-1.5 text-[12.5px] font-medium leading-none text-mist-300">
      {children}
    </span>
  );
}
