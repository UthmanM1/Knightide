import Link from "next/link";
import PageTitle from "@/components/app/PageTitle";
import InstallApp from "@/components/pwa/InstallApp";
import { getMember } from "@/lib/member";

export const metadata = { title: "Downloads | Knightide" };

export default async function Downloads() {
  await getMember();
  return (
    <>
      <PageTitle title="Downloads" description="Install Knightide on this device." />
      <div className="card">
        <h2 className="font-display text-xl">Knightide app</h2>
        <p className="mt-2 text-sm text-mist-400">
          Install Knightide on your computer straight from your browser. It opens in its own window,
          keeps you signed in and updates automatically. No app store needed. The phone and tablet app is coming soon.
        </p>
        <InstallApp className="mt-4" />
      </div>
      <div className="card mt-4">
        <h2 className="font-display text-xl">VR / AR / XR headsets</h2>
        <p className="mt-2 text-sm text-mist-400">
          Open knightide.com in your headset browser (Meta Quest Browser, Safari on Apple Vision Pro, or Chrome on
          Android XR), sign in, and start an XR session.
        </p>
        <Link href="/app/xr" className="btn-secondary mt-4 inline-flex">Open XR sessions</Link>
      </div>
      <div className="card mt-4">
        <h2 className="font-display text-xl">Offline content</h2>
        <p className="mt-2 text-sm text-mist-400">The installed app keeps its interface ready offline. Your account and sessions need a connection. You can remove everything Knightide stores by clearing its site data in your browser settings.</p>
      </div>
    </>
  );
}
