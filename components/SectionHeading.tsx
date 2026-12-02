export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={`reveal max-w-3xl ${align === "center" ? "mx-auto flex flex-col items-center text-center" : ""}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="display-2 mt-5">{title}</h2>
      {description && <p className={`lead mt-5 max-w-[36em] ${align === "center" ? "mx-auto" : ""}`}>{description}</p>}
    </div>
  );
}
