export const metadata = { title: "Offline | Knightide" };

export default function Offline() {
  return (
    <section className="section">
      <div className="section-inner max-w-xl text-center">
        <span className="eyebrow">Offline</span>
        <h1 className="mt-4 text-4xl">You&apos;re not connected</h1>
        <p className="mt-4 text-mist-300">Knightide needs a connection to load your account and sessions. Check your connection and try again.</p>
      </div>
    </section>
  );
}
