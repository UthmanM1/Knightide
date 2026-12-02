// Free trial length for first-time subscribers. Set NEXT_PUBLIC_TRIAL_DAYS in Vercel to change it (0 turns trials off).
const raw = Number(process.env.NEXT_PUBLIC_TRIAL_DAYS ?? "3");
export const TRIAL_DAYS = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;

export const trialEndDate = (from = new Date()) =>
  new Date(from.getTime() + TRIAL_DAYS * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
