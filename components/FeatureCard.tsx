import { ReactNode } from "react";

export default function FeatureCard({
  icon,
  title,
  description,
  tag,
  highlight = false,
  mark,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  tag?: string;
  highlight?: boolean;
  /** Large ghosted letter or number in the corner, as on the discipline cards. */
  mark?: string;
}) {
  return (
    <div
      className={`card tilt flex h-full flex-col gap-2.5 overflow-hidden ${
        highlight ? "!border-lime-500/60 shadow-[0_0_60px_-20px_rgba(198,255,46,.35)]" : ""
      }`}
    >
      {mark && (
        <em aria-hidden="true" className="ghost-mark">
          {mark}
        </em>
      )}
      {icon && <div className="mb-3 text-lime-500 [&_svg]:h-8 [&_svg]:w-8">{icon}</div>}
      {tag && <span className="tag mb-1">{tag}</span>}
      <h3 className="font-display text-[1.6rem] leading-none">{title}</h3>
      <p className="text-[14.5px] text-mist-400">{description}</p>
    </div>
  );
}
