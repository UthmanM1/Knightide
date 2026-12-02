import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="relative border-t border-line bg-ink-950 [background:linear-gradient(180deg,var(--s1),var(--bg)_60%)]">
      <div className="wrap grid gap-10 py-16 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
<Image src="/logo-128.png" alt="" width={44} height={44} className="h-11 w-11 [filter:drop-shadow(0_0_12px_rgba(198,255,46,.28))]" />
            <div>
              <div className="font-display text-2xl font-bold uppercase leading-none tracking-[.04em]">Knightide</div>
              <div className="mt-1 text-[11px] font-semibold uppercase tracking-widest2 text-mist-500">
                Train &middot; Connect &middot; Advance
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm text-mist-400">
            Qualified Human Trainer support, assistive AI Trainer guidance, accessible
            events and connected training, with transparent controls at every step.
          </p>
          <Link
            href="mailto:support@knightide.com"
            className="mt-4 inline-block text-sm text-lime-500 hover:text-lime-400"
          >
            support@knightide.com
          </Link>
        </div>
        <div>
          <div className="font-display text-lg font-semibold uppercase tracking-[.03em] text-mist-100">
            Explore
          </div>
          <ul className="mt-4 space-y-2 text-sm text-mist-400">
            <li><Link href="/" className="transition-colors hover:text-lime-500">Home</Link></li>
            <li><Link href="/training" className="transition-colors hover:text-lime-500">Training</Link></li>
            <li><Link href="/human-ai" className="transition-colors hover:text-lime-500">Human + AI</Link></li>
            <li><Link href="/events" className="transition-colors hover:text-lime-500">Events</Link></li>
            <li><Link href="/membership" className="transition-colors hover:text-lime-500">Membership</Link></li>
            <li><Link href="/devices" className="transition-colors hover:text-lime-500">Devices/Downloads</Link></li>
            <li><Link href="/partnerships" className="transition-colors hover:text-lime-500">Partnerships</Link></li>
            <li><Link href="/trainers" className="transition-colors hover:text-lime-500">Coach on Knightide</Link></li>
            <li><Link href="/about" className="transition-colors hover:text-lime-500">About</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-display text-lg font-semibold uppercase tracking-[.03em] text-mist-100">
            Standards + member routes
          </div>
          <ul className="mt-4 space-y-2 text-sm text-mist-400">
            <li><Link href="/safety" className="transition-colors hover:text-lime-500">Safety</Link></li>
            <li><Link href="/accessibility" className="transition-colors hover:text-lime-500">Accessibility</Link></li>
            <li><Link href="/privacy" className="transition-colors hover:text-lime-500">Privacy</Link></li>
            <li><Link href="/terms" className="transition-colors hover:text-lime-500">Terms</Link></li>
            <li><Link href="/support" className="transition-colors hover:text-lime-500">Help &amp; Support</Link></li>
            <li><Link href="/access" className="transition-colors hover:text-lime-500">Sign in</Link></li>
            <li><Link href="/success" className="transition-colors hover:text-lime-500">Member gateway</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-3 py-6 text-[13px] text-mist-500 sm:flex-row sm:items-center sm:justify-between">
          <span>&copy; 2026 Knightide. Training guidance is not medical diagnosis or emergency support.</span>
          <div className="flex gap-4">
            <Link href="/privacy" className="text-amber-500 hover:text-amber-400">Privacy controls</Link>
            <Link href="/accessibility" className="text-amber-500 hover:text-amber-400">Accessible by design</Link>
            <Link href="/safety" className="text-amber-500 hover:text-amber-400">Safety-first</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
