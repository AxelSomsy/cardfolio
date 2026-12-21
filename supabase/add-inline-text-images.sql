-- Ordered text and image blocks. Plain-text fields remain available for older cards and collection previews.
alter table public.cards
  add column if not exists description_content jsonb check (jsonb_typeof(description_content) = 'array'),
  add column if not exists design_notes_content jsonb check (jsonb_typeof(design_notes_content) = 'array'),
  add column if not exists process_content jsonb check (jsonb_typeof(process_content) = 'array');
alter table public.card_versions
  add column if not exists notes_content jsonb check (jsonb_typeof(notes_content) = 'array');
