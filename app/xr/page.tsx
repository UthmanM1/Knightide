import XRPlayer from "@/components/xr/XRPlayer";
import { XR_SESSIONS } from "@/lib/xr/sessions";

export const metadata = {
  title: "Try Knightide XR | Knightide",
  description: "Try free guided Knightide sessions with a 3D trainer and AI camera tracking, in your VR or AR headset or on screen.",
};

const DEMO = ["first-steps", "boxing-basics", "grappling-foundations", "mobility-recovery"];

// Public demo: a few starter sessions, no account needed.
export default function XRDemoPage() {
  return (
    <section className="section pt-12 sm:pt-16">
      <div className="section-inner">
        <span className="eyebrow">Free XR demo</span>
        <h1 className="mt-4 text-4xl sm:text-5xl">Train with a 3D trainer, in your headset or on screen</h1>
        <p className="mt-4 max-w-2xl text-mist-300">
          Choose a Human Trainer, the AI Trainer, or both. The AI Trainer uses your camera to count reps and time holds,
          with all tracking on your device. Open this page in the Meta Quest Browser, Safari on Apple Vision Pro or
          Chrome on Android XR to train in VR or AR. No download or account needed.
        </p>
        <div className="mt-10">
          <XRPlayer groups={[{ title: "Try a session", sessions: XR_SESSIONS.filter((s) => DEMO.includes(s.slug)) }]} signedIn={false} initialGuidance="ai" />
        </div>
      </div>
    </section>
  );
}
