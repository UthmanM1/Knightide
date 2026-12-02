export default function PageTitle({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-[clamp(2.2rem,4.5vw,3.6rem)]">{title}</h1>
      {description && <p className="mt-3 max-w-2xl text-[15px] text-mist-400">{description}</p>}
    </header>
  );
}
