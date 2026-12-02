import { redirect } from "next/navigation";
import PageTitle from "@/components/app/PageTitle";
import ProgramBuilder from "@/components/coach/ProgramBuilder";
import { getMember } from "@/lib/member";
import { getCoach } from "@/lib/coach";

export const metadata = { title: "New session | Knightide" };

export default async function NewSession() {
  const { supabase, user } = await getMember();
  if (!(await getCoach(supabase, user))) redirect("/app/coach");
  return (
    <>
      <PageTitle title="New session" description="Pick exercises from the library, set times, targets and your own cues. The 3D trainer demonstrates each one." />
      <ProgramBuilder />
    </>
  );
}
