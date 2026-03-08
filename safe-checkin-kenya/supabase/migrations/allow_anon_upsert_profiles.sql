-- Allow anon to insert into profiles so registration upsert works when the row does not exist.
-- Run in Supabase Dashboard → SQL Editor if upsert at signup fails with RLS.

grant insert on public.profiles to anon;

drop policy if exists "Allow anon insert profile on signup" on public.profiles;
create policy "Allow anon insert profile on signup"
  on public.profiles
  for insert
  to anon
  with check (true);
