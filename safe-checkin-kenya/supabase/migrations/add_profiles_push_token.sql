-- Push notifications: add push_token to profiles and allow the app to save it.
-- Run this entire block in Supabase Dashboard → SQL Editor.

-- 1. Add the column
alter table public.profiles
  add column if not exists push_token text;

comment on column public.profiles.push_token is 'Expo push token for sending reminders and alerts';

-- 2. Ensure anon can update profiles (so the app can save push_token on login).
--    If you already have an "anon can update own profile" policy, skip the next line or drop the existing one.
drop policy if exists "Allow anon update profile for push token" on public.profiles;

create policy "Allow anon update profile for push token"
  on public.profiles
  for update
  to anon
  using (true)
  with check (true);

-- 3. Grant update on profiles to anon (if not already granted)
grant update on public.profiles to anon;
