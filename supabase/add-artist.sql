-- Optional artist credit for all cards, including existing cards.
alter table public.cards add column if not exists artist text;
