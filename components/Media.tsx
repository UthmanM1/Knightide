import Image from "next/image";
import { mediaMap } from "@/lib/media";

export default function Media({
  label,
  className = "",
  ratio = "aspect-[4/3]",
  priority = false,
  sizes = "(min-width: 1024px) 50vw, 100vw",
}: {
  label: string;
  className?: string;
  ratio?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const file = mediaMap[label];

  if (!file) {
    return (
      <div className={`placeholder-media ${ratio} ${className}`}>
        <span className="px-6">{label}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-line bg-ink-800 shadow-[0_40px_80px_-40px_#000] ${ratio} ${className}`}>
      <Image
        src={`/images/${file}.webp`}
        alt={label}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
    </div>
  );
}
