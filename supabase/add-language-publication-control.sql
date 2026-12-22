begin;
alter table public.articles add column publish_en boolean not null default true,
  add column publish_fr boolean not null default false;
alter table public.articles drop constraint article_french_content,
  drop constraint article_published_content;
alter table public.articles add constraint article_published_language_content check (
  status <> 'published' or (
    published_at is not null and (publish_en or publish_fr)
    and (not publish_en or length(btrim(body)) > 0)
    and (not publish_fr or (length(btrim(title_fr)) > 0 and length(btrim(body_fr)) > 0))
  )
);
create table public.article_publications (like public.articles including defaults);
alter table public.article_publications add primary key (id), add unique (slug),
  add foreign key (id) references public.articles(id) on delete cascade;
alter table public.article_publications enable row level security;
revoke all on public.article_publications from public, anon, authenticated;
grant select on public.article_publications to anon, authenticated;
grant insert,update,delete on public.article_publications to authenticated;
create policy "Public article translations are readable" on public.article_publications for select to anon,authenticated using (status = 'published');
create policy "Admin can sync public translations" on public.article_publications for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create schema if not exists article_internal;
revoke all on schema article_internal from public, anon, authenticated;
create function article_internal.sync_article_publication() returns trigger
  language plpgsql security invoker set search_path = '' as $$
begin
  if new.status = 'published' then
    insert into public.article_publications (id,slug,title,subtitle,summary,category,byline,cover_url,body,status,published_at,created_at,updated_at,title_fr,subtitle_fr,summary_fr,category_fr,byline_fr,body_fr,publish_en,publish_fr)
    values (new.id,new.slug,case when new.publish_en then new.title else '' end,case when new.publish_en then new.subtitle else '' end,case when new.publish_en then new.summary else '' end,case when new.publish_en then new.category else '' end,case when new.publish_en then new.byline else '' end,new.cover_url,case when new.publish_en then new.body else '' end,new.status,new.published_at,new.created_at,new.updated_at,case when new.publish_fr then new.title_fr else '' end,case when new.publish_fr then new.subtitle_fr else '' end,case when new.publish_fr then new.summary_fr else '' end,case when new.publish_fr then new.category_fr else '' end,case when new.publish_fr then new.byline_fr else '' end,case when new.publish_fr then new.body_fr else '' end,new.publish_en,new.publish_fr)
    on conflict (id) do update set slug=excluded.slug,title=excluded.title,subtitle=excluded.subtitle,summary=excluded.summary,category=excluded.category,byline=excluded.byline,cover_url=excluded.cover_url,body=excluded.body,status=excluded.status,published_at=excluded.published_at,created_at=excluded.created_at,updated_at=excluded.updated_at,title_fr=excluded.title_fr,subtitle_fr=excluded.subtitle_fr,summary_fr=excluded.summary_fr,category_fr=excluded.category_fr,byline_fr=excluded.byline_fr,body_fr=excluded.body_fr,publish_en=excluded.publish_en,publish_fr=excluded.publish_fr;
  else
    delete from public.article_publications where id=new.id;
  end if;
  return new;
end;
$$;
revoke all on function article_internal.sync_article_publication() from public, anon, authenticated;
create trigger sync_article_publication after insert or update on public.articles
  for each row execute function article_internal.sync_article_publication();
-- Backfill existing published articles without modifying timestamps.
update public.articles set publish_en=publish_en where status='published';
commit;