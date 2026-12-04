import Link from "next/link";
import PageTitle from "@/components/app/PageTitle";
import EmptyState from "@/components/ui/EmptyState";
import { getMember } from "@/lib/member";
import { XR_SESSIONS, totalSeconds } from "@/lib/xr/sessions";
import { getExercise, DISCIPLINE_LABEL, isComingSoon } from "@/lib/xr/library";

export const metadata = { title: "Training | Knightide" };

// Sessions where the AI Trainer counts reps or times holds from the camera.
const AI_SESSIONS = XR_SESSIONS.map((s) => ({
  ...s,
  tracked: s.steps.filter((st) => st.exerciseId && getExercise(st.exerciseId)?.tracking === "camera").length,
})).filter((s) => s.tracked > 0 && !isComingSoon(s.discipline));

export default async function Training() {
  const { supabase } = await getMember();
  const [plans, trainers] = await Promise.all([
    supabase.from("training_plans").select("id, slug, title, level, duration_minutes, impact, safety_notes").eq("is_active", true).order("title"),
    supabase.from("trainers").select("id, full_name, disciplines, languages, qualifications, is_verified").eq("is_active", true).order("full_name"),
  ]);
  return (
    <>
      <PageTitle title="Training" description="Your plan library, Human Trainers and AI Trainer in one place." />
      <h2 className="font-display text-2xl">Plan library</h2>
      <div className="mt-4">
        {plans.data?.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {plans.data.map((p) => (
              <div key={p.id} className="card">
                <h3 className="font-display text-lg uppercase">{p.title}</h3>
                <p className="mt-1 text-xs text-mist-400">{[p.level, p.duration_minutes && `${p.duration_minutes} min`, p.impact && `${p.impact} impact`].filter(Boolean).join(" · ")}</p>
                {p.safety_notes && <p className="mt-3 text-xs text-mist-500">{p.safety_notes}</p>}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Plans are being added" description="Your training library will appear here as soon as plans are published. In the meantime, every starter session is ready in XR sessions." action={<Link href="/app/xr" className="btn-secondary">Open XR sessions</Link>} />
        )}
      </div>

      <h2 className="mt-10 font-display text-2xl">Human Trainers</h2>
      <div className="mt-4">
        {trainers.data?.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {trainers.data.map((t) => (
              <div key={t.id} className="card">
                <h3 className="font-display text-lg uppercase">{t.full_name}</h3>
                <p className="mt-1 text-xs text-mist-400">{(t.disciplines ?? []).join(", ")}{t.languages?.length ? ` · ${t.languages.join(", ")}` : ""}</p>
                <p className="mt-2 text-xs text-mist-500">{t.is_verified ? "Qualifications verified" : "Qualifications pending verification"}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Trainer profiles are coming" description="Only trainers with verified qualifications are listed. Check back soon." action={<Link href="/human-ai#human-trainer" className="btn-secondary">How qualification works</Link>} />
        )}
      </div>

      <h2 className="mt-10 font-display text-2xl">AI Trainer</h2>
      <div className="card mt-4">
        <p className="text-sm text-mist-300">
          Train with your camera on. The AI Trainer shows you a live mirror of yourself with your movement tracked,
          counts your reps, times your holds and gives form cues while the 3D trainer demonstrates. Pose detection runs
          on this device: your video is never recorded, stored or sent, and camera access is always your choice.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/app/xr?guidance=ai" className="btn-primary">Start with the AI Trainer</Link>
          <Link href="/app/xr?guidance=mixed" className="btn-secondary">Human + AI Trainer</Link>
        </div>
      </div>
      {AI_SESSIONS.length > 0 && (
        <>
          <h3 className="mt-6 text-xs font-semibold uppercase tracking-widest2 text-amber-500">Quick start with camera tracking</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AI_SESSIONS.map((s) => (
              <Link key={s.slug} href={`/app/xr?guidance=ai&session=${s.slug}`} className="card transition hover:border-lime-500">
                <h4 className="font-display text-lg uppercase">{s.title}</h4>
                <p className="mt-1 text-xs text-mist-400">
                  {[`${Math.max(1, Math.round(totalSeconds(s) / 60))} min`, s.discipline ? DISCIPLINE_LABEL[s.discipline] : null, s.level].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-2 text-xs text-lime-400">{s.tracked} camera-tracked {s.tracked === 1 ? "exercise" : "exercises"}</p>
              </Link>
            ))}
          </div>
        </>
      )}
      <p className="mt-4 text-xs text-mist-500">Counts come from the camera and may be inaccurate. Not medical advice. No identity matching.</p>
    </>
  );
}
