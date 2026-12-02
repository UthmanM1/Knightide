-- Knightide coaching: trainer-built sessions, client roster, assignments and completions.
-- Run once in the Supabase SQL editor after schema.sql (and migration-002.sql if you used it).

-- ── Who guides a member's sessions ─────────────────────────────────────────
alter table public.profiles
  add column if not exists guidance_mode text not null default 'mixed'
  check (guidance_mode in ('human', 'ai', 'mixed'));

-- ── Link a verified trainer profile to a login ─────────────────────────────
-- An admin creates the trainers row (after checking qualifications) and sets user_id.
alter table public.trainers add column if not exists user_id uuid unique references auth.users(id) on delete set null;

create or replace function public.is_coach()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trainers t where t.user_id = auth.uid() and t.is_active and t.is_verified);
$$;

-- ── Coach ↔ client relationship ────────────────────────────────────────────
create table if not exists public.coach_clients (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references auth.users(id) on delete cascade,
  invite_email text not null,
  invite_token_hash text unique,
  status text not null default 'invited' check (status in ('invited', 'active', 'ended')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  ended_at timestamptz
);
create unique index if not exists coach_clients_open_invite on public.coach_clients (coach_id, lower(invite_email)) where status in ('invited', 'active');
alter table public.coach_clients enable row level security;
create policy "coach_clients: coach reads own" on public.coach_clients for select using (auth.uid() = coach_id);
create policy "coach_clients: client reads own" on public.coach_clients for select using (auth.uid() = client_id);
-- Inserts/acceptance go through the API with the service role (token checks); ending is allowed for either side.
create policy "coach_clients: either side ends" on public.coach_clients for update
  using (auth.uid() = coach_id or auth.uid() = client_id)
  with check (status = 'ended');

create or replace function public.is_active_client_of(coach uuid, client uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coach_clients c where c.coach_id = coach and c.client_id = client and c.status = 'active');
$$;

-- ── Trainer-built XR / screen sessions ─────────────────────────────────────
create table if not exists public.xr_programs (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  summary text check (char_length(summary) <= 400),
  discipline text not null default 'general_fitness',
  level text not null default 'Beginner' check (level in ('Beginner', 'Intermediate', 'Advanced')),
  seated boolean not null default false,
  space text check (char_length(space) <= 120),
  recommended_guidance text not null default 'mixed' check (recommended_guidance in ('human', 'ai', 'mixed')),
  steps jsonb not null default '[]',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.xr_programs enable row level security;
create policy "xr_programs: coach manages own" on public.xr_programs for all
  using (auth.uid() = coach_id and public.is_coach())
  with check (auth.uid() = coach_id and public.is_coach());

-- ── Assignments ─────────────────────────────────────────────────────────────
create table if not exists public.xr_assignments (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  program_id uuid not null references public.xr_programs(id) on delete cascade,
  note text check (char_length(note) <= 600),
  due_on date,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists xr_assignments_client on public.xr_assignments (client_id, created_at desc);
alter table public.xr_assignments enable row level security;
create policy "xr_assignments: coach manages own" on public.xr_assignments for all
  using (auth.uid() = coach_id and public.is_coach())
  with check (auth.uid() = coach_id and public.is_coach() and public.is_active_client_of(coach_id, client_id));
create policy "xr_assignments: client reads own" on public.xr_assignments for select
  using (auth.uid() = client_id and public.is_active_client_of(coach_id, client_id));

-- Clients can read the programmes assigned to them.
create policy "xr_programs: assigned client reads" on public.xr_programs for select using (
  exists (select 1 from public.xr_assignments a
          where a.program_id = xr_programs.id and a.client_id = auth.uid() and not a.is_archived
            and public.is_active_client_of(a.coach_id, a.client_id))
);

-- ── Completions (aggregate results only: no video, images or landmarks) ─────
create table if not exists public.xr_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  program_id uuid references public.xr_programs(id) on delete set null,
  assignment_id uuid references public.xr_assignments(id) on delete set null,
  starter_slug text,
  title text not null,
  guidance text not null check (guidance in ('human', 'ai', 'mixed')),
  duration_seconds int not null check (duration_seconds >= 0),
  steps_completed int not null default 0,
  steps_total int not null default 0,
  step_results jsonb not null default '[]',
  rpe int check (rpe between 1 and 10),
  pain boolean not null default false,
  note text check (char_length(note) <= 600),
  created_at timestamptz not null default now()
);
create index if not exists xr_completions_user on public.xr_completions (user_id, created_at desc);
alter table public.xr_completions enable row level security;
create policy "xr_completions: own" on public.xr_completions for select using (auth.uid() = user_id);
create policy "xr_completions: insert own" on public.xr_completions for insert with check (auth.uid() = user_id);
create policy "xr_completions: coach reads clients" on public.xr_completions for select using (
  public.is_coach() and public.is_active_client_of(auth.uid(), user_id)
);

-- Coaches can see the basic profile of their active clients.
create policy "profiles: coach reads clients" on public.profiles for select using (
  public.is_coach() and public.is_active_client_of(auth.uid(), id)
);

-- Helpers are used by RLS policies for signed-in users only.
revoke execute on function public.is_coach() from public, anon;
revoke execute on function public.is_active_client_of(uuid, uuid) from public, anon;
grant execute on function public.is_coach() to authenticated;
grant execute on function public.is_active_client_of(uuid, uuid) to authenticated;
