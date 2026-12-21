-- Flag fan-created cards; existing cards stay unmarked until edited.
alter table public.cards
  add column if not exists is_fan_card boolean not null default false;
