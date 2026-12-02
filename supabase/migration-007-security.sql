-- Security hardening (applied 2026-12-02).
-- Only answer for relationships the caller is part of, so the helper can't be used to probe
-- who coaches whom. RLS policies always pass auth.uid() as the coach or the client.
create or replace function public.is_active_client_of(coach uuid, client uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() in (coach, client)
     and exists (select 1 from public.coach_clients c where c.coach_id = coach and c.client_id = client and c.status = 'active');
$$;
revoke execute on function public.is_active_client_of(uuid, uuid) from public, anon;
grant execute on function public.is_active_client_of(uuid, uuid) to authenticated;
