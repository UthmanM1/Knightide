# Human Trainer sign-up

Trainers apply at `/trainers`, pay **£19/month** (Stripe product "Knightide Human Trainer",
price `price_1UiArNClEfce1CGLngq6vUYS`, no trial), and Knightide verifies them before coach tools unlock.

## Flow
1. **Apply** (`/trainers#apply` → `POST /api/trainers/apply`): profile, disciplines, qualifications,
   insurance. Creates the account if needed and saves `trainer_applications` with status `pending_payment`.
2. **Pay**: Stripe Checkout with `metadata.kind = "trainer"`. The success page (`/trainers/welcome`) and the
   webhook both mark the application `submitted`, email the trainer and support@, and send the member key.
3. **Review** (`/app/admin/trainers`, staff only): **Approve** creates the verified `trainers` row (coach tools
   open while the subscription is live). **Reject and refund** cancels the subscription and refunds the
   latest payment in full, as promised on the sign-up page.
4. **Billing**: trainers manage card, receipts and cancellation from their Coach page (Stripe portal).
   If the subscription ends, the trainer profile is deactivated until they restart it.

Trainer billing is stored on `trainer_applications`, not `subscriptions`, so it never changes a member plan.

## Staff access
Staff are accounts with `app_metadata.roles` containing `admin`, or an email in `ADMIN_EMAILS` (Vercel env).
