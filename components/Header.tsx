"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import AccountMenu from "@/components/AccountMenu";
import MobileMenu from "@/components/MobileMenu";

const primaryNav = [
  { label: "Home", href: "/" },
  { label: "Training", href: "/training" },
  { label: "Human + AI", href: "/human-ai" },
  { label: "Events", href: "/events" },
  { label: "Membership", href: "/membership" },
  { label: "Try XR", href: "/xr" },
  { label: "Devices", href: "/devices" },
  { label: "Partnerships", href: "/partnerships" },
];

const utilityNav = [
  { label: "For trainers", href: "/trainers" },
  { label: "About", href: "/about" },
  { label: "Safety", href: "/safety" },
  { label: "Accessibility", href: "/accessibility" },
  { label: "Support", href: "/support" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

export default function Header() {
  const path = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled ? "border-line bg-ink-950/75 backdrop-blur-xl backdrop-saturate-150" : "border-transparent bg-ink-950/0"
      }`}
    >
      <div
        className={`hidden overflow-hidden text-[12.5px] text-mist-500 transition-[max-height,opacity] duration-300 lg:block ${
          scrolled ? "max-h-0 opacity-0" : "max-h-10 opacity-100"
        }`}
      >
        <div className="wrap flex items-center justify-between py-2">
          <span className="text-amber-500">Premium training, on your terms</span>
          <nav aria-label="More" className="flex items-center gap-5">
            {utilityNav.map((item) => (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-lime-500">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className={`wrap flex items-center justify-between gap-6 transition-[padding] duration-300 ${scrolled ? "py-2.5" : "py-4"}`}>
        <Link href="/" className="flex items-center gap-2.5 font-display text-2xl font-bold uppercase leading-none tracking-[.04em]">
          <Image
            src="/logo-128.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 [filter:drop-shadow(0_0_12px_rgba(198,255,46,.28))]"
          />
          <span>Knightide</span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 text-sm text-mist-400 xl:flex">
          {primaryNav.map((item) => {
            const on = active(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`group relative py-1 transition-colors hover:text-mist-100 ${on ? "text-mist-100" : ""}`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 origin-center bg-lime-500 transition-transform duration-300 ease-knight group-hover:scale-x-100 ${
                    on ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
        <div className="hidden xl:block">
          <AccountMenu />
        </div>
        <MobileMenu primary={primaryNav} utility={utilityNav} />
      </div>
    </header>
  );
}
