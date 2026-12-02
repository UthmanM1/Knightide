-- Every account is a member: Explorer (free) by default, upgraded to Flex/Complete by Stripe.
-- entitlements.active now means "can use the member area"; the plan decides which parts.
alter table public.entitlements alter column plan_id set default 'explorer';
alter table public.entitlements alter column active set default true;
update public.entitlements set plan_id = 'explorer', active = true
  where active = false or plan_id is null;
