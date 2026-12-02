import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export type CoachProfile = { id: string; full_name: string; disciplines: string[] | null };

/** The signed-in user's verified, active trainer profile, or null. */
export async function getCoach(supabase: SupabaseClient, user: User): Promise<CoachProfile | null> {
  const { data } = await supabase
    .from("trainers")
    .select("id, full_name, disciplines")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .eq("is_verified", true)
    .maybeSingle();
  return data ?? null;
}

export const newInviteToken = () => randomBytes(24).toString("base64url");
export const hashInviteToken = (t: string) => createHash("sha256").update(t).digest("hex");
