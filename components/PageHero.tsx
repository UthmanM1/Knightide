import Link from "next/link";
import Stage from "./fx/Stage";

type CTA = { label: string; href: string; variant?: "primary" | "secondary" | "amber" };

export default function PageHero({
  eyebrow,
  title,
  description,
  meta,
  ctas,
  mediaLabel,
  badge,
}: {
  eyebrow: string;
  title: string;
  description: string;
  meta?: string;
  ctas: CTA[];
  mediaLabel: string;
  badge?: string;
}) {
  return (
    <section className="relative overflow-hidden pb-16 pt-6 sm:pb-24 sm:pt-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[10%] -top-[10%] h-[90%] w-[70vw] blur-[20px] [background:radial-gradient(closest-side,rgba(198,255,46,.14),transparent_70%)]"
      />
      <div className="wrap relative grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div>
          <span className="eyebrow rise-late">{eyebrow}</span>
          <h1 className="rise mt-5 text-[clamp(2.8rem,6.5vw,5.6rem)]">
            <span>{title}</span>
          </h1>
          <div className="rise-late">
            <p className="lead mt-6 max-w-[34em]">{description}</p>
            {meta && <p className="mt-3 text-sm text-amber-500">{meta}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              {ctas.map((cta) => (
                <Link
                  key={cta.label}
                  href={cta.href}
                  className={
                    cta.variant === "amber" ? "btn-amber" : cta.variant === "secondary" ? "btn-secondary" : "btn-primary"
                  }
                >
                  {cta.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <Stage label={mediaLabel} priority chips={badge ? [{ title: badge }] : []} className="rise-late" />
      </div>
    </section>
  );
}
