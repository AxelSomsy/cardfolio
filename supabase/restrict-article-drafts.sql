begin;
drop policy "Published articles are publicly readable" on public.articles;
revoke select on public.articles from anon;
commit;