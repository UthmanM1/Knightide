import Link from "next/link";
import { Pill } from "@/components/Bits";
import { JoinClub } from "@/components/club/JoinClub";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isClubCode } from "@/lib/club";

export const metadata = { title: "Join your club | Knightide", robots: { index: false } };
export const dynamic = "force-dynamic";

async function lookup(code: string) {
  if (!isClubCode(code)) return null;
  const db = createAdminClient();
  const { data: club } = await db
    .from("club_codes")
    .select("coach_id, trial_days, max_uses, uses, is_active, expires_at")
    .eq("code", code.toUpperCase())
    .maybeSingle();
  if (!club || !club.is_active || new Date(club.expires_at) < new Date() || club.uses >= club.max_uses) return null;
  const { data: coach } = await db.from("trainers").select("full_name").eq("user_id", club.coach_id).eq("is_active", true).eq("is_verified", true).maybeSingle();
  if (!coach) return null;
  return { coachName: coach.full_name as string, trialDays: club.trial_days as number };
}

export default async function ClubPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const club = await lookup(code);
  const { data: { user } } = await (await createClient()).auth.getUser();

  return (
    <section className="section pb-16 pt-12 sm:pt-16">
      <div className="section-inner max-w-2xl">
        <Pill>Club trial</Pill>
        {!club ? (
          <>
            <h1 className="mt-4 text-4xl sm:text-5xl">This link isn&apos;t active</h1>
            <p className="mt-4 text-base text-mist-300">It may have expired, been replaced or reached its limit. Ask your coach for a new link.</p>
            <Link href="/xr" className="btn-secondary mt-6 inline-block">Try the demo instead</Link>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-4xl sm:text-5xl">Train with {club.coachName} between sessions</h1>
            <p className="mt-4 text-base text-mist-300">
              Join free for {club.trialDays} days. No card needed. You get every session in the Knightide library, and anything {club.coachName} sets
              for you appears in your XR sessions.
            </p>
            <div className="card mt-8">
              <h2 className="font-display text-lg uppercase">When you join, {club.coachName} can</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist-300">
                <li>Set sessions for you</li>
                <li>See the sessions you complete, your rep counts, effort ratings, pain reports and notes</li>
              </ul>
              <h2 className="mt-5 font-display text-lg uppercase">They can&apos;t</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist-300">
                <li>See camera video or images (these never leave your device)</li>
                <li>See your payment details or anything else in your account</li>
              </ul>
              <p className="mt-4 text-sm text-mist-400">
                After {club.trialDays} days you keep a free Explorer account and stay connected to your coach. Nothing is charged unless you choose a plan. You can
                disconnect from your coach at any time in Settings.
              </p>
              <div className="mt-6">
                {user ? (
                  <JoinClub code={code} coachName={club.coachName} />
                ) : (
                  <div className="flex flex-wrap gap-3">
                    <a href={`/club/${encodeURIComponent(code)}/start`} className="btn-primary">Create a free account</a>
                    <Link href={`/access?next=${encodeURIComponent(`/club/${code}`)}#signin`} className="btn-secondary">I already have an account</Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
