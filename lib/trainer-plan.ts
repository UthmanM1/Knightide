import type Stripe from "stripe";

// The Human Trainer subscription (£19/month, live Stripe product "Knightide Human Trainer").
// Kept in its own file with no imports so both member billing and trainer billing can use it.
export const TRAINER_PRICE_ID = process.env.STRIPE_PRICE_TRAINER ?? "price_1UiArNClEfce1CGLngq6vUYS";
export const TRAINER_PRICE_LABEL = "£19/month";

/** True for trainer subscriptions, which must never change a member plan. */
export function isTrainerSubscription(sub: Stripe.Subscription): boolean {
  if (sub.metadata?.kind === "trainer") return true;
  return (sub.items?.data ?? []).some((i) => i.price?.id === TRAINER_PRICE_ID);
}
