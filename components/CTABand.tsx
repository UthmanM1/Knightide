import Link from "next/link";

type CTA = { label: string; href: string; variant?: "amber" | "dark" };

export default function CTABand({
  eyebrow,
  title,
  description,
  ctas,
}: {
  eyebrow: string;
  title: string;
  description: string;
  ctas: CTA[];
}) {
  return (
    <section className="section pt-0">
      <div className="section-inner">
        <div className="reveal relative flex flex-col items-start gap-8 overflow-hidden rounded-[18px] p-8 text-lime-ink shadow-[0_60px_100px_-40px_#000,0_0_90px_-20px_rgba(198,255,46,.45)] [background:linear-gradient(150deg,#c6ff2e,#9fe01a)] sm:flex-row sm:items-center sm:justify-between sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/25 blur-3xl"
          />
          <div className="relative">
            <span className="inline-flex rounded-full bg-lime-ink/10 px-2.5 py-1.5 text-[12.5px] font-semibold leading-none">
              {eyebrow}
            </span>
            <h2 className="display-2 mt-4 max-w-xl">{title}</h2>
            <p className="mt-4 max-w-xl text-base text-lime-ink/75">{description}</p>
          </div>
          <div className="relative flex w-full flex-col gap-3 sm:w-auto">
            {ctas.map((cta) => (
              <Link
                key={cta.label}
                href={cta.href}
                className={
                  cta.variant === "dark"
                    ? "btn border-lime-ink/20 bg-lime-ink/5 text-lime-ink hover:border-lime-ink"
                    : "btn border-ink-950 bg-ink-950 text-mist-100 shadow-[0_16px_30px_-12px_rgba(0,0,0,.6)]"
                }
              >
                {cta.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
