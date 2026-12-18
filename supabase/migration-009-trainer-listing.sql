-- Hide non-bookable trainer accounts (such as Knightide's own club-trial coach) from the member trainer list.
-- Applied 2026-12-18.
alter table public.trainers add column if not exists is_listed boolean not null default true;
update public.trainers set is_listed = false where lower(email) = 'coach@knightide.com';
