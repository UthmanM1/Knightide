import Link from "next/link";
import PageHero from "@/components/PageHero";
import SectionHeading from "@/components/SectionHeading";
import { Checklist } from "@/components/Bits";
import TrainerApplyForm from "@/components/trainers/TrainerApplyForm";
import { createClient } from "@/lib/supabase/server";
import { TRAINER_PRICE_LABEL } from "@/lib/trainer-plan";

export const metadata = {
  title: "Coach on Knightide | Human Trainers",
  description: "Coach your clients with XR sessions, a 3D trainer and AI movement tracking. £19/month for verified Human Trainers.",
};
export const dynamic = "force-dynamic";

const tools = [
  { title: "Session builder", body: "Build XR and screen sessions from 40+ movements across fitness, boxing, MMA, grappling, martial arts, football and basketball, demonstrated by the 3D trainer. Shuttertack is coming soon." },
  { title: "AI tracking for your clients", body: "Clients train with their camera on: reps counted, holds timed, form cues given. You see their counts and check-ins, never their video." },
  { title: "Client roster", body: "Invite clients by email, assign sessions with notes and due dates, and see effort, pain flags and completion for every session." },
  { title: "Group classes on a projector", body: "Run a session for your whole class on a gym projector or TV: big timers, move names and cues, controlled with a presentation clicker." },
  { title: "Verified profile", body: "Your qualifications are checked, so members can trust you. Verified trainers appear in Human Trainer discovery." },
];

const steps = [
  { title: "Apply", body: "Tell us what you coach and list your qualifications and insurance." },
  { title: "Subscribe", body: `Pay ${TRAINER_PRICE_LABEL} securely with Stripe. Cancel any time.` },
  { title: "Get verified", body: "We check your qualifications, usually within 2 working days. If we can't verify you, we refund your first payment in full." },
  { title: "Start coaching", body: "Your coach tools unlock: build sessions, invite clients and see their results." },
];

const requirements = [
  { title: "A recognised coaching qualification", body: "For example a Level 3 Personal Trainer diploma, a national governing body coaching award or an equivalent grading." },
  { title: "Professional liability insurance", body: "Current cover for the coaching you'll deliver." },
  { title: "18 or over", body: "And able to coach in English or another language you list." },
];

export default async function TrainersPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ cancelled?: string }> }) {
  const searchParams = await searchParamsPromise;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: app } = user
    ? await supabase.from("trainer_applications").select("status, full_name").eq("user_id", user.id).maybeSingle()
    : { data: null };
  const done = app && (app.status === "submitted" || app.status === "approved");

  return (
    <>
      <PageHero
        eyebrow="For Human Trainers"
        title="Coach on Knightide"
        description="Give your clients sessions they can follow in VR, AR or on screen, with a 3D trainer demonstrating and AI tracking counting every rep. You set the plan and see how it went."
        meta={`${TRAINER_PRICE_LABEL} · Verified trainers only · Cancel any time`}
        ctas={[{ label: "Apply now", href: "#apply" }, { label: "How verification works", href: "#how", variant: "secondary" }]}
        mediaLabel="A coach building an XR session for a client"
        badge="Built in Greater Manchester"
      />

      <section className="section border-t border-ink-800">
        <div className="section-inner">
          <SectionHeading eyebrow="What you get" title="Everything you need to coach remotely" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {tools.map((t) => (
              <div key={t.title} className="card">
                <h3 className="font-display text-lg uppercase">{t.title}</h3>
                <p className="mt-2 text-sm text-mist-400">{t.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="section scroll-mt-28 border-t border-ink-800">
        <div className="section-inner grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="How it works" title="Apply, subscribe, get verified" />
            <ol className="mt-8 space-y-5">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-lime-500 font-display text-sm text-lime-400">{i + 1}</span>
                  <div>
                    <h3 className="font-display text-lg uppercase">{s.title}</h3>
                    <p className="mt-1 text-sm text-mist-400">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <SectionHeading eyebrow="Requirements" title="Who can coach" />
            <Checklist items={requirements} />
            <div className="card mt-8">
              <div className="text-xs font-semibold uppercase tracking-widest2 text-amber-500">Human Trainer subscription</div>
              <div className="mt-2 font-display text-5xl text-lime-400">{TRAINER_PRICE_LABEL.replace("/month", "")}<span className="text-lg text-mist-400"> / month</span></div>
              <p className="mt-2 text-sm text-mist-400">One plan, every coach tool. No commission on what you charge your clients. Cancel any time from your coach page.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="apply" className="section scroll-mt-28 border-t border-ink-800">
        <div className="section-inner max-w-3xl">
          <SectionHeading eyebrow="Apply" title="Your trainer application" />
          {searchParams.cancelled && !done && (
            <p role="status" className="mt-6 rounded-sm border border-amber-500/50 bg-amber-500/10 p-4 text-sm text-mist-100">
              Payment wasn&apos;t completed, so your application hasn&apos;t been submitted yet. Your details are saved: continue below when you&apos;re ready.
            </p>
          )}
          <div className="mt-8">
            {done ? (
              <div className="card">
                <h3 className="font-display text-xl uppercase">{app.status === "approved" ? "You're a verified trainer" : "Application submitted"}</h3>
                <p className="mt-2 text-sm text-mist-300">
                  {app.status === "approved" ? "Your coach tools are open." : "Thanks. We're checking your qualifications and will email you when you're approved."}
                </p>
                <Link href="/app/coach" className="btn-primary mt-4 inline-flex">{app.status === "approved" ? "Open coach tools" : "View your application"}</Link>
              </div>
            ) : (
              <TrainerApplyForm signedInEmail={user?.email ?? null} defaultName={app?.full_name ?? ""} price={TRAINER_PRICE_LABEL} />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
