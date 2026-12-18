-- Tracked demo links for outreach, and club trial codes for coaches.
-- Run once in the Supabase SQL editor after migration-007-security.sql.

-- ── Tracked demo links ──────────────────────────────────────────────────────
-- Each lead gets its own link (/r/<track_token>) that records a visit and forwards to the demo.
-- A separate token from unsubscribe_token, so a forwarded email can't be used to unsubscribe someone.
alter table public.outreach_leads
  add column if not exists track_token text unique default encode(gen_random_bytes(12), 'hex'),
  add column if not exists click_count integer not null default 0,
  add column if not exists first_clicked_at timestamptz,
  add column if not exists last_clicked_at timestamptz;
update public.outreach_leads set track_token = encode(gen_random_bytes(12), 'hex') where track_token is null;
alter table public.outreach_leads alter column track_token set not null;

create table if not exists public.outreach_clicks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.outreach_leads(id) on delete cascade,
  user_agent text,
  likely_bot boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists outreach_clicks_lead on public.outreach_clicks (lead_id, created_at desc);
alter table public.outreach_clicks enable row level security;
-- No policies: only the service role (the /r route and admins) reads or writes outreach data.

-- Records a visit and returns true if the token matched a lead. Link scanners (likely_bot) are
-- logged but don't count as a human visit.
create or replace function public.record_outreach_click(p_token text, p_user_agent text, p_likely_bot boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_lead uuid;
begin
  select id into v_lead from public.outreach_leads where track_token = p_token;
  if v_lead is null then return false; end if;
  insert into public.outreach_clicks (lead_id, user_agent, likely_bot) values (v_lead, left(p_user_agent, 300), p_likely_bot);
  if not p_likely_bot then
    update public.outreach_leads
       set click_count = click_count + 1,
           first_clicked_at = coalesce(first_clicked_at, now()),
           last_clicked_at = now()
     where id = v_lead;
  end if;
  return true;
end;
$$;
revoke execute on function public.record_outreach_click(text, text, boolean) from public, anon, authenticated;

-- ── Club trial codes ────────────────────────────────────────────────────────
-- A verified coach shares one link or QR code with their members. Joining connects the member to
-- the coach (as an active client) and opens the full session library free for trial_days.
create table if not exists public.club_codes (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  trial_days integer not null default 14 check (trial_days between 1 and 30),
  max_uses integer not null default 50 check (max_uses between 1 and 500),
  uses integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz not null default now() + interval '60 days',
  created_at timestamptz not null default now()
);
create index if not exists club_codes_coach on public.club_codes (coach_id, created_at desc);
alter table public.club_codes enable row level security;
create policy "club_codes: coach reads own" on public.club_codes for select using (auth.uid() = coach_id);
-- Creating, turning off and redeeming go through the API with the service role.

create table if not exists public.club_members (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references public.club_codes(id) on delete cascade,
  coach_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  trial_ends_at timestamptz not null,
  joined_at timestamptz not null default now(),
  unique (coach_id, user_id)
);
alter table public.club_members enable row level security;
create policy "club_members: member reads own" on public.club_members for select using (auth.uid() = user_id);
create policy "club_members: coach reads own" on public.club_members for select using (auth.uid() = coach_id);

-- Redeem a code in one transaction so two people can't take the last place at once.
-- Returns the coach id and trial end, or raises a readable error.
create or replace function public.redeem_club_code(p_code text, p_user uuid)
returns table (coach_id uuid, trial_ends_at timestamptz) language plpgsql security definer set search_path = public as $$
declare c public.club_codes%rowtype; v_end timestamptz; v_existing timestamptz;
begin
  select * into c from public.club_codes where code = upper(p_code) for update;
  if c.id is null or not c.is_active or c.expires_at < now() then raise exception 'club_code_invalid'; end if;
  if c.coach_id = p_user then raise exception 'club_code_own'; end if;
  select m.trial_ends_at into v_existing from public.club_members m where m.coach_id = c.coach_id and m.user_id = p_user;
  if v_existing is not null then
    coach_id := c.coach_id; trial_ends_at := v_existing; return next; return;
  end if;
  if c.uses >= c.max_uses then raise exception 'club_code_full'; end if;
  v_end := now() + make_interval(days => c.trial_days);
  insert into public.club_members (code_id, coach_id, user_id, trial_ends_at) values (c.id, c.coach_id, p_user, v_end);
  update public.club_codes set uses = uses + 1 where id = c.id;
  coach_id := c.coach_id; trial_ends_at := v_end; return next;
end;
$$;
revoke execute on function public.redeem_club_code(text, uuid) from public, anon, authenticated;
