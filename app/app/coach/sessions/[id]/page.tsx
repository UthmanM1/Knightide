import { notFound, redirect } from "next/navigation";
import PageTitle from "@/components/app/PageTitle";
import ProgramBuilder from "@/components/coach/ProgramBuilder";
import { getMember } from "@/lib/member";
import { getCoach } from "@/lib/coach";
import type { ProgramRow } from "@/lib/xr/programs";

export const metadata = { title: "Edit session | Knightide" };

export default async function EditSession({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { supabase, user } = await getMember();
  if (!(await getCoach(supabase, user))) redirect("/app/coach");
  const { data } = await supabase.from("xr_programs").select("*").eq("id", params.id).eq("coach_id", user.id).maybeSingle();
  if (!data || data.is_archived) notFound();
  const p = data as ProgramRow;
  return (
    <>
      <PageTitle title="Edit session" description="Changes apply to every client this session is assigned to." />
      <ProgramBuilder
        programId={p.id}
        initial={{ title: p.title, summary: p.summary ?? "", discipline: p.discipline, level: p.level, seated: p.seated, space: p.space ?? "", recommendedGuidance: p.recommended_guidance, steps: p.steps }}
      />
    </>
  );
}
