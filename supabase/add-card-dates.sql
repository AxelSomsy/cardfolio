-- Optional, date-only metadata for card design and publication.
alter table public.cards
  add column if not exists design_date date,
  add column if not exists publication_date date;
