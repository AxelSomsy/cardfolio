-- Policies for authenticated admin only.
-- Run after creating your Supabase Auth user and setting app_metadata.role = 'admin'.

create policy "Admins can insert games" on public.games
for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update games" on public.games
for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can delete games" on public.games
for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can insert cards" on public.cards
for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update cards" on public.cards
for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can delete cards" on public.cards
for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admins can insert card versions" on public.card_versions
for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update card versions" on public.card_versions
for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can delete card versions" on public.card_versions
for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Storage: only admins may upload, update or delete files in card-image.
create policy "Admins can upload card images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'card-image' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
create policy "Admins can update card images" on storage.objects
for update to authenticated using (
  bucket_id = 'card-image' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
) with check (
  bucket_id = 'card-image' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
create policy "Admins can delete card images" on storage.objects
for delete to authenticated using (
  bucket_id = 'card-image' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- Allow administrators to read storage metadata for updates and deletes.
create policy "Admins can read card image objects" on storage.objects
for select to authenticated using (
  bucket_id = 'card-image' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
