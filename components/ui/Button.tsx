import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Common = { variant?: Variant; children: ReactNode; className?: string };

const styles: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-amber",
  ghost: "btn-secondary",
};

const base = "px-5 py-3 text-sm disabled:opacity-50 disabled:pointer-events-none";

export function ButtonLink({
  href,
  variant = "primary",
  children,
  className = "",
}: Common & { href: string }) {
  return (
    <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Button({
  variant = "primary",
  children,
  className = "",
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
