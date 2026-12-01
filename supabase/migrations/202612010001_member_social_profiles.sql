-- Private, self-managed profile links. Links do not prove identity or grant access.
create table public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://www[.]instagram[.]com/[A-Za-z0-9._]{1,100}/$'),
  facebook_url text check (facebook_url is null or facebook_url ~ '^https://www[.]facebook[.]com/([A-Za-z0-9.]{1,100}/|profile[.]php[?]id=[0-9]{1,30})$'),
  tiktok_url text check (tiktok_url is null or tiktok_url ~ '^https://www[.]tiktok[.]com/@[A-Za-z0-9._]{1,100}/$')
);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from anon, authenticated;
grant select, insert, update, delete on public.member_profiles to authenticated;
grant all on public.member_profiles to service_role;
create policy "Read own profile links" on public.member_profiles for select to authenticated using (auth.uid() = user_id);
create policy "Create own profile links" on public.member_profiles for insert to authenticated with check (auth.uid() = user_id);
create policy "Update own profile links" on public.member_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Remove own profile links" on public.member_profiles for delete to authenticated using (auth.uid() = user_id);
