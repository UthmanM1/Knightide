import PageTitle from "@/components/app/PageTitle";
import XRPlayer, { type SessionGroup } from "@/components/xr/XRPlayer";
import { XR_SESSIONS, type Guidance } from "@/lib/xr/sessions";
import { programToPlan, type ProgramRow } from "@/lib/xr/programs";
import { fmtDate, getMember } from "@/lib/member";
import { activeClubTrial } from "@/lib/club";

export const metadata = { title: "XR sessions | Knightide" };

const EXPLORER_SESSIONS = ["first-steps", "boxing-basics", "mobility-recovery"];

const GUIDANCE: Guidance[] = ["human", "ai", "mixed"];

export default async function XRSessions({ searchParams: searchParamsPromise }: { searchParams: Promise<{ session?: string; guidance?: string }> }) {
  const searchParams = await searchParamsPromise;
  const { supabase, user } = await getMember();

  // These tables come from supabase/migration-003-coaching.sql; until it's run, fall back to starters only.
  const [profile, links, assignments, ent] = await Promise.all([
    supabase.from("profiles").select("guidance_mode").eq("id", user.id).maybeSingle(),
    supabase.from("coach_clients").select("coach_id").eq("client_id", user.id).eq("status", "active"),
    supabase
      .from("xr_assignments")
      .select("id, note, created_at, program:xr_programs(*)")
      .eq("client_id", user.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false }),
    supabase.from("entitlements").select("plan_id").eq("user_id", user.id).maybeSingle(),
  ]);
  // A club trial (from a coach's club link) opens the full library while it lasts.
  const clubTrialEnds = await activeClubTrial(supabase, user.id).catch(() => null);
  const explorer = (!ent.data?.plan_id || ent.data.plan_id === "explorer") && !clubTrialEnds;
  const starters = explorer ? XR_SESSIONS.filter((s) => EXPLORER_SESSIONS.includes(s.slug)) : XR_SESSIONS;

  // ?guidance=ai and ?session=<slug> let other pages (Training) open a specific session.
  const asked = GUIDANCE.find((g) => g === searchParams.guidance);
  const guidance = asked ?? (profile.data?.guidance_mode as Guidance | undefined) ?? "mixed";
  const hasCoach = (links.data?.length ?? 0) > 0;
  const assigned = (assignments.data ?? [])
    .filter((a) => a.program && !(a.program as unknown as ProgramRow).is_archived)
    .map((a) => programToPlan(a.program as unknown as ProgramRow, { assignmentId: a.id, coachNote: a.note }));

  const groups: SessionGroup[] = [];
  if (assigned.length) groups.push({ title: "From your trainer", description: "Sessions your Human Trainer has set for you.", sessions: assigned });
  groups.push({
    title: "Starter sessions",
    description: explorer
      ? "Explorer includes these sessions. Upgrade in Membership for every discipline, including MMA, grappling, Taekwondo, football, basketball and Shuttertack."
      : clubTrialEnds && (!ent.data?.plan_id || ent.data.plan_id === "explorer")
        ? `Your club trial includes every session until ${fmtDate(clubTrialEnds)}.`
        : "Built-in sessions across every discipline.",
    sessions: starters,
  });

  return (
    <>
      <PageTitle
        title="XR sessions"
        description="Train with a Human Trainer, the AI Trainer or both. Sessions run in VR or AR on a supported headset, or on screen on any device."
      />
      <XRPlayer groups={groups} signedIn initialGuidance={guidance} hasCoach={hasCoach} initialSlug={searchParams.session} />
    </>
  );
}
