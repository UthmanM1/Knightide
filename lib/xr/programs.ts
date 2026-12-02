import type { Guidance, Step, XRSessionPlan } from "./sessions";

export type ProgramRow = {
  id: string;
  coach_id: string;
  title: string;
  summary: string | null;
  discipline: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  seated: boolean;
  space: string | null;
  recommended_guidance: Guidance;
  steps: Step[];
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export function programToPlan(p: ProgramRow, extra: { assignmentId?: string; coachNote?: string | null; coachName?: string | null } = {}): XRSessionPlan {
  return {
    slug: extra.assignmentId ? `a-${extra.assignmentId}` : `p-${p.id}`,
    title: p.title,
    discipline: p.discipline,
    level: p.level,
    seated: p.seated,
    space: p.space || "Clear floor space around you",
    summary: p.summary || "A session from your Human Trainer.",
    steps: Array.isArray(p.steps) ? p.steps : [],
    recommendedGuidance: p.recommended_guidance,
    source: { kind: "program", programId: p.id, assignmentId: extra.assignmentId, coachNote: extra.coachNote ?? null, coachName: extra.coachName ?? null },
  };
}
