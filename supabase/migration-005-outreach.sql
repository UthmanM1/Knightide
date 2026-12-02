-- Outreach tracking (service role only). Leads, what was sent, and a permanent opt-out list.
create table if not exists public.outreach_leads (
  id uuid primary key default gen_random_uuid(),
  organisation text not null,
  contact_name text,
  email text,
  contact_form_url text,
  website text,
  segment text not null check (segment in ('local', 'uk', 'international', 'community')),
  kind text not null default 'gym' check (kind in ('gym', 'club', 'pt', 'online_coach', 'community')),
  city text,
  country text,
  source_url text,
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'followed_up', 'replied', 'opted_out', 'bounced', 'skipped')),
  variant text,
  sent_at timestamptz,
  followed_up_at timestamptz,
  resend_id text,
  unsubscribe_token text not null unique default encode(gen_random_bytes(18), 'hex'),
  notes text,
  created_at timestamptz not null default now()
);
create unique index if not exists outreach_leads_email on public.outreach_leads (lower(email)) where email is not null;
alter table public.outreach_leads enable row level security;

create table if not exists public.outreach_suppressions (
  email text primary key,
  reason text not null default 'unsubscribed',
  created_at timestamptz not null default now()
);
alter table public.outreach_suppressions enable row level security;
