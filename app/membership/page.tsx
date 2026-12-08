import Link from "next/link";
import PageHero from "@/components/PageHero";
import SectionHeading from "@/components/SectionHeading";
import CTABand from "@/components/CTABand";
import { Checklist, Pill, FAQRow } from "@/components/Bits";
import { Grid, Bolt, User, Calendar, Devices } from "@/components/icons";
import { TRIAL_DAYS } from "@/lib/trial";

const plans = [
  {
    name: "Explorer",
    price: "£0",
    body: "Preview the platform before subscribing.",
    features: [
      "Starter sessions with the 3D trainer: fundamentals, boxing and mobility",
      "The free XR demo and public training previews",
      "Safety, accessibility and device guides",
      "Create an account and save preferences",
    ],
    cta: "Join free",
    variant: "secondary" as const,
  },
  {
    name: "Flex",
    price: "£12 / mo",
    body: "A lighter plan for guided fundamentals.",
    features: [
      "Every XR session, in every discipline",
      "AI Trainer: camera rep counting and hold timing",
      "Session history and check-ins",
      "Works in any browser, phone or headset",
      "Upgrade or cancel at any time",
    ],
    cta: TRIAL_DAYS ? `Try Flex free for ${TRIAL_DAYS} days` : "Choose Flex",
    variant: "secondary" as const,
  },
  {
    name: "Complete",
    price: "£29 / mo",
    badge: "Most complete",
    body: "The connected Knightide membership for regular training.",
    features: [
      "Everything in Flex",
      "A verified Human Trainer: messaging, assigned sessions, check-ins and results",
      "One-to-one trainer sessions are priced separately, shown before you book",
      "Projector and TV mode for group training",
      "First access to Knightide events",
      "Any browser and supported VR/AR headsets",
    ],
    cta: TRIAL_DAYS ? `Try Complete free for ${TRIAL_DAYS} days` : "Choose Complete",
    variant: "amber" as const,
    highlight: true,
  },
];

const foundations = [
  { icon: <Grid className="h-6 w-6" />, title: "Connected Dashboard", body: "See your next session, weekly rhythm, Human Trainer notes and event access." },
  { icon: <Bolt className="h-6 w-6" />, title: "Structured Training", body: "Bodyweight strength, MMA, grappling, boxing, Taekwondo, football, basketball and Shuttertack, with adaptive formats." },
  { icon: <User className="h-6 w-6" />, title: "AI Trainer", body: "Clearly simulated demonstrations with optional assistive checks and limitations." },
  { icon: <User className="h-6 w-6" />, title: "Human Trainer", body: "Verified coaches set your sessions, see how they went and adjust your plan." },
  { icon: <Calendar className="h-6 w-6" />, title: "Events", body: "Members get first access to Knightide events, broadcasts and replays." },
  { icon: <Devices className="h-6 w-6" />, title: "Device Continuity", body: "Synchronize progress across supported devices and downloads." },
];

const faqs = [
  { q: "Can I use Knightide without camera access?", a: "Yes. Core sessions, demonstrations, text/audio guidance and Human Trainer options remain available. Camera-assisted movement checks are optional." },
  { q: "Are Human Trainer sessions included?", a: "Complete includes messaging with your Human Trainer and the sessions they assign you, with check-ins and results. One-to-one sessions with a trainer are priced separately, and you see the price before you book." },
  ...(TRIAL_DAYS ? [{ q: "Is there a free trial?", a: `Yes. New members get ${TRIAL_DAYS} days free on Complete or Flex. You add a card at checkout but aren't charged until the trial ends, and Stripe emails you before then. Cancel any time during the trial from Membership and you won't pay anything. The trial is once per member.` }] : []),
  { q: "Can I change or cancel?", a: "Yes. Manage renewal or plan changes from the signed-in Membership destination. Access continues through the paid period." },
  { q: "What happens after I sign up?", a: "You get a one-time member key on screen and by email. Enter it to verify your account, complete a short setup, then go to your Dashboard. Explorer is free; Flex and Complete start with a free trial for new members." },
  { q: "Does XR work on every headset?", a: "No. Compatibility, sensor requirements and accessibility controls vary. Check Devices before purchase or setup." },
];

export default function MembershipPage() {
  return (
    <>
      <PageHero
        eyebrow="Membership"
        title="Access that moves with you"
        description="Compare consumer plans for connected training, events, devices and support. Know what is included, what may cost extra and how renewal works before checkout."
        meta="Secure checkout · Clear renewal · Manage or cancel from Membership"
        ctas={[
          { label: "Compare plans", href: "#plans" },
          { label: "Membership FAQs", href: "#faqs", variant: "secondary" },
        ]}
        mediaLabel="Group training circle"
        badge="Built for real movement"
      />

      <section id="plans" className="section border-t border-ink-800">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Consumer plans"
            title="Choose the access that fits"
            description="All plans include safety, accessibility, privacy and account controls. Prices shown include applicable platform charges before any location-specific tax."
          />
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`card flex flex-col ${p.highlight ? "border-lime-500 bg-lime-500 text-ink-950" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl">{p.name}</h3>
                  {p.badge && (
                    <span className="rounded-full bg-ink-950 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest2 text-lime-500">
                      {p.badge}
                    </span>
                  )}
                </div>
                <div className={`mt-2 font-display text-3xl ${p.highlight ? "text-ink-950" : "text-amber-500"}`}>{p.price}</div>
                {TRIAL_DAYS > 0 && p.price !== "£0" && <div className={`text-xs font-semibold ${p.highlight ? "text-ink-950/80" : "text-lime-400"}`}>{TRIAL_DAYS} days free for new members</div>}
                <p className={`mt-2 text-sm ${p.highlight ? "text-ink-950/80" : "text-mist-400"}`}>{p.body}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className={p.highlight ? "text-ink-950/90" : "text-mist-300"}>
                      ✓ {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/access?plan=${p.name.toLowerCase()}#join`}
                  className={`mt-6 inline-flex justify-center ${p.variant === "amber" ? "btn-amber" : "btn-secondary"} ${p.highlight ? "!border-ink-950" : ""}`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-mist-500">
            Human Trainer appointments, in-person venue admission, some live broadcasts,
            third-party devices and connectivity may cost extra. Exact pricing is shown
            before purchase.
          </p>
          <p className="mt-3 text-sm text-mist-300">
            Coaches, gyms, clinics and clubs: trainer tools are £19/month for verified Human Trainers.{" "}
            <Link href="/trainers" className="font-semibold text-lime-500 hover:text-lime-400">See coach tools</Link>
          </p>
        </div>
      </section>

      <section className="section border-t border-ink-800">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Included foundations"
            title="A membership built for repeatable progress"
            description="Move from plan to session to review without losing access to the controls that keep your training understandable."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {foundations.map((f) => (
              <div key={f.title} className="card">
                <div className="text-lime-500">{f.icon}</div>
                <h3 className="mt-3 font-display text-base uppercase">{f.title}</h3>
                <p className="mt-2 text-sm text-mist-400">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-ink-800">
        <div className="section-inner grid gap-6 lg:grid-cols-2">
          <div className="card border-amber-500/60">
            <Pill>Human Trainer qualifications</Pill>
            <h3 className="mt-3 font-display text-2xl">Relevant details before you book</h3>
            <p className="mt-2 text-sm text-mist-400">
              Profiles show discipline, training scope, qualification provider or awarding
              body where relevant, experience, format, language and accessibility
              information. Knightide does not imply medical expertise.
            </p>
            <Link href="/human-ai" className="btn-secondary mt-5 inline-flex">How qualification works</Link>
          </div>
          <div className="card border-lime-500/60">
            <Pill>Device access</Pill>
            <h3 className="mt-3 font-display text-2xl">Use the screen that fits the session</h3>
            <p className="mt-2 text-sm text-mist-400">
              Complete supports desktop, mobile, tablet and compatible VR/AR/XR experiences.
              Camera and motion/spatial sensor guidance depend on device capability and your
              permission.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Pill>Desktop</Pill>
              <Pill>Mobile</Pill>
              <Pill>Tablet</Pill>
              <Pill>VR / AR / XR</Pill>
            </div>
            <Link href="/devices" className="btn-secondary mt-5 inline-flex">Check compatibility</Link>
          </div>
        </div>
      </section>

      <section className="section border-t border-ink-800">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Payments"
            title="Clear before, during and after checkout"
            description="No surprise handoff. Payment confirmation connects directly to verification, onboarding and protected member destinations."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Secure checkout", body: "Payment fields are protected, with clear totals and recurring status before confirmation." },
              { title: "Receipt + key", body: "Receive a payment reference, receipt and generated one-time member key." },
              { title: "Renewal control", body: "See the next billing date, payment method and plan status in Membership." },
              { title: "Cancel or change", body: "Turn off renewal or move plans without losing access through the paid period." },
            ].map((s) => (
              <div key={s.title} className="card">
                <h3 className="font-display text-base uppercase">{s.title}</h3>
                <p className="mt-2 text-sm text-mist-400">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faqs" className="section border-t border-ink-800">
        <div className="section-inner">
          <SectionHeading eyebrow="Questions" title="Membership FAQs" description="Straight answers before you subscribe." />
          <div className="mt-8">
            {faqs.map((f) => <FAQRow key={f.q} {...f} />)}
          </div>
        </div>
      </section>

      <CTABand
        eyebrow="Start with confidence"
        title="Choose your Knightide membership"
        description="Choose a plan, get your member key, verify, and continue to setup and your Dashboard."
        ctas={[
          { label: "Join Knightide", href: "/access#join", variant: "amber" },
          { label: "Sign in", href: "/access", variant: "dark" },
        ]}
      />
    </>
  );
}
