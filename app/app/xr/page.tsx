import PageTitle from "@/components/app/PageTitle";
import XRPlayer, { type SessionGroup } from "@/components/xr/XRPlayer";
import { XR_SESSIONS, type Guidance } from "@/lib/xr/sessions";
import { programToPlan, type ProgramRow } from "@/lib/xr/programs";
import { getMember } from "@/lib/member";

export const metadata = { title: "XR sessions | Knightide" };

export default async function XRSessions() {
  const { supabase, user } = await getMember();

  // These tables come from supabase/migration-003-coaching.sql; until it's run, fall back to starters only.
  const [profile, links, assignments] = await Promise.all([
    supabase.from("profiles").select("guidance_mode").eq("id", user.id).maybeSingle(),
    supabase.from("coach_clients").select("coach_id").eq("client_id", user.id).eq("status", "active"),
    supabase
      .from("xr_assignments")
      .select("id, note, created_at, program:xr_programs(*)")
      .eq("client_id", user.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false }),
  ]);

  const guidance = (profile.data?.guidance_mode as Guidance | undefined) ?? "mixed";
  const hasCoach = (links.data?.length ?? 0) > 0;
  const assigned = (assignments.data ?? [])
    .filter((a) => a.program && !(a.program as unknown as ProgramRow).is_archived)
    .map((a) => programToPlan(a.program as unknown as ProgramRow, { assignmentId: a.id, coachNote: a.note }));

  const groups: SessionGroup[] = [];
  if (assigned.length) groups.push({ title: "From your trainer", description: "Sessions your Human Trainer has set for you.", sessions: assigned });
  groups.push({ title: "Starter sessions", description: "Built-in sessions across every discipline.", sessions: XR_SESSIONS });

  return (
    <>
      <PageTitle
        title="XR sessions"
        description="Train with a Human Trainer, the AI Trainer or both. Sessions run in VR or AR on a supported headset, or on screen on any device."
      />
      <XRPlayer groups={groups} signedIn initialGuidance={guidance} hasCoach={hasCoach} />
    </>
  );
}
