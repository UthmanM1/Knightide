-- Knightide Human Trainer sign-up: applications with a paid subscription and admin verification.
-- Flow: apply (profile + qualifications) -> pay £19/month in Stripe -> Knightide verifies -> coach tools unlock.
-- Trainer billing is kept apart from member billing (public.subscriptions), so a trainer subscription
-- never changes someone's member plan. Run once after migration-005-outreach.sql.

create table if not exists public.trainer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null,
  phone text check (char_length(phone) <= 40),
  city text check (char_length(city) <= 80),
  country text check (char_length(country) <= 80),
  disciplines text[] not null default '{}',
  languages text[] not null default '{}',
  experience_years int check (experience_years between 0 and 70),
  qualifications jsonb not null default '[]', -- [{ title, awarding_body, year, reference }]
  insured boolean not null default false,
  insurer text check (char_length(insurer) <= 120),
  bio text check (char_length(bio) <= 1200),
  website text check (char_length(website) <= 200),
  -- pending_payment: applied, not paid | submitted: paid, awaiting review | approved | rejected
  status text not null default 'pending_payment' check (status in ('pending_payment', 'submitted', 'approved', 'rejected')),
  review_note text check (char_length(review_note) <= 1000),
  reviewed_at timestamptz,
  trainer_id uuid references public.trainers(id) on delete set null,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  subscription_status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.trainer_applications enable row level security;
-- Applicants read their own application. All writes go through the API (service role) after checks.
create policy "trainer_applications: own read" on public.trainer_applications for select using (auth.uid() = user_id);
create policy "trainer_applications: admin read" on public.trainer_applications for select using (public.has_role('admin'));

-- Trainer profiles created from an application keep a link back to the account.
alter table public.trainers add column if not exists email text;
alter table public.trainers add column if not exists created_at timestamptz not null default now();
