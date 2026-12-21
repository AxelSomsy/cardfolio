-- Repair Data API privileges for explicitly created Cardfolio tables.
-- Run once in the Cardfolio Supabase SQL Editor (safe to run again).
-- Database privileges allow access to the tables; the existing RLS policies
-- still determine which rows and operations each user can access.
begin;

alter table public.games enable row level security;
alter table public.cards enable row level security;
alter table public.card_versions enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.games, public.cards, public.card_versions to anon, authenticated;
grant insert, update, delete on public.games, public.cards, public.card_versions to authenticated;
revoke insert, update, delete, truncate on public.games, public.cards, public.card_versions from anon;

commit;
