export const metadata = { title: "Unsubscribed | Knightide", robots: { index: false, follow: false } };

export default function Unsubscribed() {
  return (
    <section className="section">
      <div className="section-inner max-w-xl text-center">
        <span className="eyebrow">Done</span>
        <h1 className="mt-4 text-4xl">You&apos;re unsubscribed</h1>
        <p className="mt-4 text-mist-300">We won&apos;t email you about Knightide again. Sorry for the interruption.</p>
      </div>
    </section>
  );
}
