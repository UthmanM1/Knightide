import Image from "next/image";
import { mediaMap } from "@/lib/media";

export type StageChip = { title: string; body?: string; ai?: boolean };

/*
  3D hero picture: a tilted, parallaxing photo frame with a lime glow, a light
  sweep and floating glass chips. Pointer parallax comes from components/fx/Effects.tsx.
*/
export default function Stage({
  label,
  chips = [],
  priority = false,
  soft = false,
  className = "",
}: {
  label: string;
  chips?: StageChip[];
  priority?: boolean;
  /** Lighter overlay, for pictures that aren't beside a heading. */
  soft?: boolean;
  className?: string;
}) {
  const file = mediaMap[label];
  const pos = ["c2", "c1", "c3"];
  return (
    <div data-stage className={`stage ${className}`}>
      <div className="st-glow" aria-hidden="true" />
      <div className={`st-frame ${soft ? "soft" : ""}`}>
        {file ? (
          <div className="st-img">
            <Image
              src={`/images/${file}.webp`}
              alt={label}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover object-[70%_40%]"
            />
          </div>
        ) : (
          <div className="placeholder-media absolute inset-0 rounded-none border-0">
            <span className="px-6">{label}</span>
          </div>
        )}
      </div>
      <div className="st-sweep" aria-hidden="true" />
      {chips.slice(0, 3).map((c, i) => (
        <div key={c.title} className={`chip ${pos[i]}`}>
          <i className={`dot ${c.ai ? "ai" : ""}`} aria-hidden="true" />
          <div>
            <b>{c.title}</b>
            {c.body && <span>{c.body}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Chip({ title, body, ai, className = "" }: StageChip & { className?: string }) {
  return (
    <div className={`chip ${className}`}>
      <i className={`dot ${ai ? "ai" : ""}`} aria-hidden="true" />
      <div>
        <b>{title}</b>
        {body && <span>{body}</span>}
      </div>
    </div>
  );
}

export function Room({ chip }: { chip?: StageChip }) {
  return (
    <div className="room" role="img" aria-label="Rotating wireframe of a safe play boundary">
      <div className="cube" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <u />
      </div>
      {chip && <Chip {...chip} className="absolute bottom-4 left-4" />}
    </div>
  );
}
