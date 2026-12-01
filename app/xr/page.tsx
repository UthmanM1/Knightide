import XRPlayer from "@/components/xr/XRPlayer";
import { XR_SESSIONS } from "@/lib/xr/sessions";

export const metadata = {
  title: "Try Knightide XR | Knightide",
  description: "Try a free guided Knightide session with a 3D trainer, in your VR or AR headset or on screen.",
};

// Public demo: one starter session, no account needed.
export default function XRDemoPage() {
  return (
    <section className="section pt-12 sm:pt-16">
      <div className="section-inner">
        <span className="eyebrow">Free XR demo</span>
        <h1 className="mt-4 text-4xl sm:text-5xl">Train with a 3D trainer, in your headset or on screen</h1>
        <p className="mt-4 max-w-2xl text-mist-300">
          Open this page in the Meta Quest Browser, Safari on Apple Vision Pro or Chrome on Android XR to train in VR or
          AR. On a computer, phone or tablet it runs on screen. No download or account needed.
        </p>
        <div className="mt-10">
          <XRPlayer sessions={XR_SESSIONS.slice(0, 1)} signedIn={false} />
        </div>
      </div>
    </section>
  );
}
