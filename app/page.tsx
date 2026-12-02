import Link from "next/link";
import Media from "@/components/Media";
import SectionHeading from "@/components/SectionHeading";
import FeatureCard from "@/components/FeatureCard";
import CTABand from "@/components/CTABand";
import Stage, { Chip, Room } from "@/components/fx/Stage";
import HeadsetCheck from "@/components/fx/HeadsetCheck";
import { Checklist, Stat, Step, Pill } from "@/components/Bits";
import { Shield, Bolt, Target, User, Accessibility, Heart } from "@/components/icons";

const promises = [
  { title: "Qualified people", body: "Human Trainer profiles show relevant qualifications and session format." },
  { title: "Clear consent", body: "Camera and sensor access is optional, explained and revocable." },
  { title: "Adaptive formats", body: "Low-impact, seated, captioned and reduced-motion choices." },
  { title: "One connected plan", body: "Progress synchronizes across supported devices you choose." },
];

const disciplines = [
  { mark: "G", icon: <Bolt />, title: "Gym Strength", body: "Progressive sessions, clear effort cues and adaptive formats for home or gym." },
  { mark: "M", icon: <Shield />, title: "MMA Movement", body: "Footwork, conditioning and non-contact skill practice built around safe space checks." },
  { mark: "B", icon: <Target />, title: "Boxing Craft", body: "Foundations, combinations and paced rounds with Human Trainer or AI Trainer guidance." },
  { mark: "T", icon: <Target />, title: "Taekwondo Control", body: "Balance, forms and mobility with seated and low-impact alternatives where appropriate." },
];

const devicePoints = [
  { icon: <Shield />, title: "Control · Privacy you can see", body: "Camera, microphone and motion/spatial sensor permissions are requested in context, can be revoked, and never imply biometric identification." },
  { icon: <Accessibility />, title: "Access · Accessible by design", body: "Captions, keyboard and screen-reader support, strong contrast, reduced motion, seated modes and sensory controls." },
  { icon: <Heart />, title: "Safety · Safety before intensity", body: "Readiness prompts, environment checks, pause/stop guidance, incident reporting and emergency redirection." },
];

const handoffSteps = [
  { number: "01", title: "Success", body: "Confirm payment, plan and entitlements." },
  { number: "02", title: "Verification", body: "Verify the email used at checkout." },
  { number: "03", title: "Generated key", body: "Store or enter your one-time member key." },
  { number: "04", title: "Onboarding", body: "Choose goals, access needs and devices." },
  { number: "05", title: "Dashboard", body: "Continue to Training, Events and more." },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative pb-[clamp(60px,8vw,110px)] pt-[clamp(20px,4vw,56px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[10%] -top-[10%] h-[90%] w-[70vw] blur-[20px] [background:radial-gradient(closest-side,rgba(198,255,46,.16),transparent_70%)]"
        />
        <div className="wrap relative grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div>
            <span className="eyebrow rise-late">Athletic intelligence, human direction</span>
            <h1 className="display-1 rise mt-5">
              <span>Train beyond</span>
              <span>the expected</span>
            </h1>
            <div className="rise-late">
              <p className="lead mt-6 max-w-[34em]">
                Knightide brings a 3D trainer, transparent AI Trainer rep counting, qualified
                Human Trainer coaching and connected progress into one safety-first
                membership, in your browser or VR headset.
              </p>
              <p className="mt-3 text-sm text-amber-500">
                No hidden recording. Permissions are explicit and revocable.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/access#join" className="btn-primary">Start membership</Link>
                <Link href="/human-ai" className="btn-secondary">See how it works</Link>
              </div>
            </div>
          </div>
          <Stage
            label="Boxer training in gym"
            priority
            className="rise-late"
            chips={[
              { title: "Camera off by default", body: "You choose what’s shared" },
              { title: "Boxing foundations", body: "Structured, paced sessions" },
              { title: "Built for real movement", body: "Seated and low-impact options" },
            ]}
          />
        </div>
      </section>

      {/* Promise strip */}
      <div className="strip">
        <div className="wrap grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map((p, i) => (
            <div
              key={p.title}
              className={`py-6 sm:px-6 ${i % 2 === 1 ? "sm:border-l sm:border-line" : "sm:pl-0"} ${
                i > 0 ? "lg:border-l lg:border-line lg:pl-6" : "lg:pl-0"
              } ${i > 0 ? "border-t border-line sm:border-t-0" : ""}`}
            >
              <b className="mb-1.5 block font-display text-lg font-semibold uppercase leading-tight tracking-[.03em]">
                {p.title}
              </b>
              <span className="text-sm text-mist-400">{p.body}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Dashboard */}
      <section className="section">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Your command centre"
            title="One dashboard. Every next move."
            description="Pick up a plan, join an event, message your Human Trainer or manage devices without losing sight of your training rhythm."
          />
          <div className="reveal mt-14 [perspective:1400px]">
            <div
              data-board
              aria-hidden="true"
              className="board pointer-events-none grid select-none gap-7 lg:grid-cols-[200px_1fr]"
            >
              <div className="flex flex-wrap gap-1.5 text-sm text-mist-400 lg:flex-col">
                <span className="rounded-lg bg-lime-500 px-3.5 py-2.5 font-semibold text-lime-ink">Dashboard</span>
                <span className="px-3.5 py-2.5">Training</span>
                <span className="px-3.5 py-2.5">Events</span>
                <span className="px-3.5 py-2.5">Membership</span>
                <span className="px-3.5 py-2.5">Communication</span>
              </div>
              <div className="grid gap-4 [transform-style:preserve-3d] md:grid-cols-[1.1fr_1fr_1fr]">
                <div data-depth="30" className="board-tile hl">
                  <svg className="mb-3 h-[54px] w-[54px]" viewBox="0 0 54 54" fill="none" strokeWidth="5">
                    <circle cx="27" cy="27" r="22" stroke="rgba(10,18,0,.18)" />
                    <circle cx="27" cy="27" r="22" stroke="#0a1200" strokeDasharray="138" strokeDashoffset="34" strokeLinecap="round" transform="rotate(-90 27 27)" />
                  </svg>
                  <h3 className="text-2xl">This week</h3>
                  <p className="mt-2 text-[13.5px] text-lime-ink/70">Sessions completed, at your pace</p>
                </div>
                <div data-depth="60" className="board-tile">
                  <h3 className="text-2xl">Next up</h3>
                  <p className="mt-2 text-[13.5px] text-mist-400">Your scheduled training session</p>
                </div>
                <div data-depth="90" className="board-tile">
                  <h3 className="text-2xl">Human Trainer</h3>
                  <p className="mt-2 text-[13.5px] text-mist-400">Form notes and new drills</p>
                </div>
                <div
                  data-depth="130"
                  className="board-tile flex flex-col items-start gap-5 !bg-ink-900/80 backdrop-blur md:col-span-3 md:flex-row md:items-center"
                >
                  <Media label="Session preview" ratio="aspect-[1.4]" className="w-full flex-none !rounded-[10px] md:w-[150px]" sizes="200px" />
                  <div>
                    <span className="text-[12.5px] text-amber-500">Continue your plan</span>
                    <h3 className="mt-1 text-2xl">Pick up where you left off</h3>
                    <p className="mb-3.5 mt-1 text-sm text-mist-400">
                      Warm-up, movement, paced rounds and a cooldown. Camera-assisted movement
                      checks remain off unless you enable them.
                    </p>
                    <span className="btn-primary">Resume session</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-4 text-[12.5px] text-mist-500">Illustrative preview of the member dashboard. Not real member data.</p>
          </div>
        </div>
      </section>

      {/* Disciplines */}
      <section className="section pt-5">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Training, built around you"
            title="Choose a discipline. Keep your agency."
            description="Structured plans span gym, MMA, grappling, boxing and Taekwondo, with adaptive training choices and visible safety notes before every session."
          />
          <div className="mt-14 grid gap-[18px] [perspective:1000px] sm:grid-cols-2 lg:grid-cols-4">
            {disciplines.map((d) => (
              <div key={d.title} className="reveal min-h-[270px]">
                <FeatureCard mark={d.mark} icon={d.icon} title={d.title} description={d.body} />
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/training" className="btn-primary">Explore training</Link>
            <Link href="/training" className="btn-secondary">View schedule</Link>
          </div>
        </div>
      </section>

      {/* Human Trainer */}
      <section className="section">
        <div className="section-inner grid items-center gap-[clamp(30px,6vw,90px)] lg:grid-cols-2">
          <div className="reveal relative aspect-[1.1] [perspective:1000px]">
            <Media
              label="Human Trainer coaching a boxer"
              ratio=""
              className="!absolute inset-0 bottom-[8%] right-[8%] [transform:rotateY(6deg)]"
            />
            <Chip title="Verified qualifications" body="Checked before they coach" className="absolute bottom-0 right-0 [transform:translateZ(60px)]" />
          </div>
          <div className="reveal">
            <span className="eyebrow">Human Trainer</span>
            <h2 className="display-2 mt-5">Qualified coaching, live and accountable</h2>
            <p className="lead mt-5 max-w-[36em]">
              Verified coaches set your sessions, see how they went and adjust your plan. Every
              trainer's qualifications are checked first. Rolling out now as our first trainers are approved.
            </p>
            <Checklist
              items={[
                { title: "Clear qualifications", body: "Every trainer's qualifications and insurance are verified before they can coach." },
                { title: "Human connection", body: "Your trainer assigns sessions, reads your check-ins and sees your results." },
              ]}
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/human-ai" className="btn-primary">How Human Trainers work</Link>
              <Link href="/trainers" className="btn-secondary">Coach on Knightide</Link>
            </div>
          </div>
        </div>
      </section>

      {/* AI Trainer */}
      <section className="section pt-0">
        <div className="section-inner grid items-center gap-[clamp(30px,6vw,90px)] lg:grid-cols-2">
          <div className="reveal order-2 lg:order-1">
            <span className="eyebrow">AI Trainer</span>
            <h2 className="display-2 mt-5">A simulated robot demonstration, never a hidden observer</h2>
            <p className="lead mt-5 max-w-[36em]">
              Follow clearly labeled AI Trainer demonstrations. If you opt in, camera-assisted
              movement checks can compare visible movement landmarks for general form cues,
              not identity, diagnosis or perfect accuracy.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Pill>Camera off by default</Pill>
              <Pill>Revoke anytime</Pill>
              <Pill>Accessible alternative</Pill>
            </div>
            <Link href="/human-ai" className="btn-primary mt-8">Understand AI Trainer</Link>
          </div>
          <div className="reveal relative order-1 aspect-[1.1] [perspective:1000px] lg:order-2">
            <div aria-hidden="true" className="absolute inset-[10%] blur-[40px] [background:radial-gradient(closest-side,rgba(127,232,255,.18),transparent_72%)]" />
            <Media
              label="Simulated AI Trainer robot"
              ratio=""
              className="!absolute inset-0 bottom-[8%] left-[8%] !border-cyan-500/25 [transform:rotateY(-6deg)]"
            />
            <Chip ai title="AI Trainer" body="An assistant, not a person" className="absolute bottom-0 left-0 [transform:translateZ(60px)]" />
          </div>
        </div>
      </section>

      {/* XR */}
      <section className="section [background:radial-gradient(70%_60%_at_70%_50%,rgba(198,255,46,.09),transparent_70%)]">
        <div className="section-inner grid items-center gap-[clamp(30px,6vw,90px)] lg:grid-cols-2">
          <div className="reveal">
            <span className="eyebrow">VR / AR / XR</span>
            <h2 className="display-2 mt-5">Immersion with boundaries</h2>
            <p className="lead mt-5 max-w-[36em]">
              Supported headsets can use motion/spatial sensor guidance for pace, direction
              and room-aware prompts. The setup explains requirements, calibration,
              interruption recovery and sensory controls first.
            </p>
            <h3 className="mt-8 text-2xl">Before immersion begins</h3>
            <Checklist
              items={[
                { title: "Environment check", body: "Review floor area, overhead clearance, people, pets and equipment." },
                { title: "Transparent sensors", body: "Motion/spatial sensor guidance is assistive and can be paused or disabled." },
                { title: "Sensory alternatives", body: "Choose lower visual intensity, seated mode, captions or screen mode." },
              ]}
            />
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <HeadsetCheck />
              <Link href="/xr" className="btn-secondary">Try XR</Link>
              <Link href="/devices" className="btn-secondary">View compatibility</Link>
            </div>
          </div>
          <div className="reveal">
            <Room chip={{ title: "Boundary ready", body: "Floor checked · exit mapped" }} />
          </div>
        </div>
      </section>

      {/* Events + plan */}
      <section className="section pt-5">
        <div className="section-inner grid gap-[22px] lg:grid-cols-[1.2fr_1fr]">
          <div className="panel reveal flex flex-col">
            <div
              aria-hidden="true"
              className="pointer-events-none !absolute -top-[40%] right-[-10%] h-[120%] w-[90%] blur-[10px] [background:conic-gradient(from_200deg_at_80%_0,transparent,rgba(198,255,46,.18),transparent_30%)]"
            />
            <span className="eyebrow">Events</span>
            <h2 className="display-2 mt-5">Feel the energy, your way</h2>
            <p className="lead mt-5 max-w-[36em]">
              Live events, broadcasts and replays across boxing, MMA, grappling and Taekwondo
              are coming soon, with captions and moderated chat. Members hear first.
            </p>
            <Media label="Live event crowd" ratio="aspect-[16/9]" className="mt-8" />
            <div className="mt-8">
              <Link href="/events" className="btn-primary">Get notified</Link>
            </div>
          </div>
          <div className="panel reveal flex flex-col">
            <h3 className="text-[1.7rem]">Complete membership</h3>
            <div className="mb-1.5 mt-3.5 font-display text-[4.2rem] font-semibold leading-none">
              &pound;29<small className="font-display text-xl text-mist-400"> / month</small>
            </div>
            <Checklist
              items={[
                { title: "Every XR session with the AI Trainer" },
                { title: "Camera rep counting and hold timing" },
                { title: "Verified Human Trainers (rolling out now)" },
                { title: "Event broadcasts and replays (coming soon)" },
                { title: "Any browser and supported VR/AR headsets" },
              ]}
            />
            <div className="mt-auto pt-8">
              <Link href="/membership" className="btn-primary">Compare plans</Link>
              <p className="mt-4 text-[13px] text-mist-500">
                Human Trainer appointments and event tickets may be priced separately. Cancel
                renewal from Membership.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Communication */}
      <section className="section">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Communication"
            title="Every conversation, one place"
            description="Message your Human Trainer, get event notices and control which reminders reach you, with moderation and reporting easy to find. Rolling out with our first verified trainers. Example conversation shown."
          />
          <div className="reveal mt-12 grid overflow-hidden rounded-[18px] border border-line shadow-[0_60px_100px_-50px_#000] [background:linear-gradient(160deg,var(--s2),var(--s1))] lg:grid-cols-[300px_1fr]">
            <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
              <div className="flex items-center gap-3 rounded-xl bg-ink-700 p-3">
                <User className="h-8 w-8 flex-none rounded-full bg-amber-500 p-1.5 text-ink-950" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Amara Okafor &middot; Human Trainer</div>
                  <div className="truncate text-xs text-mist-500">Your footwork looked more settled today&hellip;</div>
                </div>
              </div>
              {["Event updates", "Knightide Support"].map((t) => (
                <div key={t} className="mt-2 flex items-center gap-3 p-3">
                  <User className="h-8 w-8 flex-none rounded-full bg-ink-700 p-1.5 text-mist-400" />
                  <div>
                    <div className="text-sm text-mist-300">{t}</div>
                    <div className="text-xs text-mist-500">New update available</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-5 sm:p-7">
              <div className="text-sm font-semibold">Amara Okafor &middot; Human Trainer</div>
              <div className="mt-4 max-w-xl rounded-2xl rounded-tl-sm border border-line bg-ink-700 p-4 text-[15px]">
                Strong session. Keep the defensive step smaller in rounds three and four. I
                added two drills to your plan.
              </div>
              <div className="ml-auto mt-3 max-w-md rounded-2xl rounded-tr-sm p-4 text-[15px] text-lime-ink shadow-[0_20px_40px_-20px_rgba(198,255,46,.5)] [background:linear-gradient(150deg,#c6ff2e,#9fe01a)]">
                Thank you, I&rsquo;ll work through them before our review.
              </div>
              <div className="mt-6 flex items-center gap-3 rounded-xl border border-line bg-ink-950/60 p-3.5 text-sm text-mist-500">
                Write a message&hellip;
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Devices */}
      <section className="section pt-5">
        <div className="section-inner grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="reveal">
            <span className="eyebrow">Devices + Downloads</span>
            <h2 className="display-2 mt-5">Move between screens, not between plans</h2>
            <p className="lead mt-5 max-w-[36em]">
              Train in any browser on your phone, tablet or computer, install the desktop app,
              and connect supported VR/AR/XR headsets. Phone and tablet apps are coming soon.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Pill>Desktop</Pill>
              <Pill>Mobile</Pill>
              <Pill>Tablet</Pill>
              <Pill>VR / AR / XR</Pill>
              <Pill>Offline downloads</Pill>
            </div>
            <Link href="/devices" className="btn-secondary mt-8">View compatibility</Link>
          </div>
          <div className="space-y-4 [perspective:1000px]">
            {devicePoints.map((p) => (
              <div key={p.title} className="reveal">
                <FeatureCard icon={p.icon} title={p.title} description={p.body} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partnerships */}
      <section className="section">
        <div className="section-inner grid items-center gap-[clamp(30px,6vw,90px)] lg:grid-cols-2">
          <div className="reveal relative aspect-[1.1] [perspective:1000px]">
            <Media
              label="Partnership team meeting"
              ratio=""
              className="!absolute inset-0 bottom-[8%] right-[8%] [transform:rotateY(6deg)]"
            />
            <Chip title="Assessed for member value" body="Lawful purpose, evidence, access, safety" className="absolute bottom-0 right-0 [transform:translateZ(60px)]" />
          </div>
          <div className="reveal">
            <span className="eyebrow">Open partnership opportunities</span>
            <h2 className="display-2 mt-5">Build useful training experiences together</h2>
            <p className="lead mt-5 max-w-[36em]">
              We welcome enquiries from fitness brands, gyms, equipment and apparel teams,
              nutrition and wellbeing services, sports federations, event organizers,
              technology, education, healthcare-adjacent services and other industries.
            </p>
            <p className="mt-3 max-w-lg text-[13px] text-mist-500">
              No implied endorsement or existing-client claim. Every opportunity is assessed
              for lawful purpose, evidence, access, safety and member value.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/partnerships" className="btn-primary">View opportunities</Link>
              <Link href="/partnerships" className="btn-secondary">Start an enquiry</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Outcomes */}
      <section className="section pt-5">
        <div className="section-inner">
          <SectionHeading
            eyebrow="Outcomes that matter"
            title="Consistency you can understand"
            description="Knightide surfaces progress evidence without turning training into surveillance. Review completed work, effort notes, trainer feedback and the permissions used in each session."
          />
          <div className="panel reveal mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <Stat value="-" label="Sessions completed" note="Shown once you have training history" />
            <Stat value="-" label="Active training" note="Tracked automatically as you train" />
            <Stat value="-" label="Trainer reviews" note="Human feedback stored in your plan" />
            <Stat value="0" label="Identity profiles" note="Camera checks do not identify you" />
          </div>
        </div>
      </section>

      {/* Handoff */}
      <section className="section pt-5">
        <div className="section-inner">
          <SectionHeading
            eyebrow="After you subscribe"
            title="From payment to first session, clearly"
            description="A focused handoff connects your public purchase to protected member features without leaving you guessing."
          />
          <div className="mt-12 grid gap-[18px] [perspective:1000px] sm:grid-cols-2 lg:grid-cols-5">
            {handoffSteps.map((s) => (
              <div key={s.number} className="reveal">
                <Step {...s} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <CTABand
        eyebrow="Ready when you are"
        title="Build a training rhythm that belongs to you"
        description="Subscribe, verify your account and enter a member workspace designed for clear choices, accountable support and connected progress."
        ctas={[
          { label: "Choose membership", href: "/membership", variant: "amber" },
          { label: "Sign in", href: "/access", variant: "dark" },
        ]}
      />
    </>
  );
}
