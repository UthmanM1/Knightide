import { parseSteps } from "@/lib/xr/sessions";
import { LIBRARY_DISCIPLINES } from "@/lib/xr/library";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function parseProgram(b: Record<string, unknown>) {
  const title = str(b.title, 80);
  if (!title) return { error: "Give the session a title." } as const;
  const steps = parseSteps(b.steps);
  if ("error" in steps) return { error: steps.error } as const;
  const discipline = LIBRARY_DISCIPLINES.includes(b.discipline as string) ? (b.discipline as string) : "general_fitness";
  const level = ["Beginner", "Intermediate", "Advanced"].includes(b.level as string) ? b.level : "Beginner";
  const guidance = ["human", "ai", "mixed"].includes(b.recommendedGuidance as string) ? b.recommendedGuidance : "mixed";
  return {
    program: {
      title,
      summary: str(b.summary, 400) || null,
      discipline,
      level,
      seated: b.seated === true,
      space: str(b.space, 120) || null,
      recommended_guidance: guidance,
      steps: steps.steps,
      updated_at: new Date().toISOString(),
    },
  } as const;
}
