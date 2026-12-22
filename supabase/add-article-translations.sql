begin;
alter table public.articles
  add column title_fr text not null default '' check (char_length(title_fr) <= 200),
  add column subtitle_fr text not null default '' check (char_length(subtitle_fr) <= 200),
  add column summary_fr text not null default '' check (char_length(summary_fr) <= 1000),
  add column category_fr text not null default '',
  add column byline_fr text not null default '',
  add column body_fr text not null default '';
alter table public.articles add constraint article_french_content check (
  status <> 'published' or
  (btrim(title_fr) = '' and btrim(subtitle_fr) = '' and btrim(summary_fr) = '' and btrim(category_fr) = '' and btrim(byline_fr) = '' and btrim(body_fr) = '') or
  (length(btrim(title_fr)) > 0 and length(btrim(body_fr)) > 0)
);
commit;