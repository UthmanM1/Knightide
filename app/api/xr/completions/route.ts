import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getXRSession } from "@/lib/xr/sessions";

const int = (v: unknown, min: number, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// POST a finished session. Only aggregates are accepted: counts, timings and the member's check-in.
export async function POST(request: Request) {
  const b = await request.json().catch(() => ({}));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  if (!["human", "ai", "mixed"].includes(b.guidance)) return NextResponse.json({ error: "Invalid guidance" }, { status: 400 });
  const starterSlug = typeof b.starterSlug === "string" && getXRSession(b.starterSlug) ? b.starterSlug : null;
  const programId = typeof b.programId === "string" ? b.programId : null;
  const assignmentId = typeof b.assignmentId === "string" ? b.assignmentId : null;
  if (!starterSlug && !programId) return NextResponse.json({ error: "Unknown session" }, { status: 400 });

  // A programme must be one assigned to this member (RLS also limits what they can read).
  if (assignmentId) {
    const { data: a } = await supabase.from("xr_assignments").select("id, program_id").eq("id", assignmentId).eq("client_id", user.id).maybeSingle();
    if (!a || a.program_id !== programId) return NextResponse.json({ error: "Unknown assignment" }, { status: 400 });
  }

  const steps = Array.isArray(b.stepResults) ? b.stepResults.slice(0, 40) : [];
  const stepResults = steps.map((r: Record<string, unknown>) => ({
    exerciseId: typeof r?.exerciseId === "string" ? r.exerciseId.slice(0, 64) : null,
    name: str(r?.name, 80),
    tracked: r?.tracked === true,
    reps: r?.reps == null ? null : int(r.reps, 0, 1000),
    heldSeconds: r?.heldSeconds == null ? null : int(r.heldSeconds, 0, 3600),
    targetReps: int((r?.target as Record<string, unknown>)?.reps, 0, 1000) || null,
    targetHoldSeconds: int((r?.target as Record<string, unknown>)?.holdSeconds, 0, 3600) || null,
    targetMet: r?.targetMet === true,
    trackingQualityPct: r?.trackingQualityPct == null ? null : int(r.trackingQualityPct, 0, 100),
    painReported: r?.painReported === true,
  }));

  const { error } = await supabase.from("xr_completions").insert({
    user_id: user.id,
    program_id: programId,
    assignment_id: assignmentId,
    starter_slug: starterSlug,
    title: str(b.title, 120) || "Session",
    guidance: b.guidance,
    duration_seconds: int(b.durationSeconds, 0, 6 * 3600) ?? 0,
    steps_completed: int(b.stepsCompleted, 0, 40) ?? 0,
    steps_total: int(b.stepsTotal, 0, 40) ?? 0,
    step_results: stepResults,
    rpe: int(b.rpe, 1, 10),
    pain: b.pain === true || stepResults.some((r: { painReported: boolean }) => r.painReported),
    note: str(b.note, 600) || null,
  });
  if (error) {
    console.error("xr_completions insert failed:", error.message);
    return NextResponse.json({ error: "Couldn't save your session. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
