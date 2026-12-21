-- Optional credit for artwork modified using ChatGPT.
alter table public.cards
  add column if not exists modified_by_chatgpt boolean not null default false;
