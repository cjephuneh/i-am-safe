-- Run this in Supabase Dashboard → SQL Editor to fix "new row violates row-level security" on feedback.
-- Run the whole block once.

-- 1. Ensure anon can insert (and has table usage)
grant usage on schema public to anon;
grant insert on public.feedback to anon;

-- 2. Remove any existing policies that might block insert
drop policy if exists "Allow insert feedback" on public.feedback;
drop policy if exists "No public read feedback" on public.feedback;
drop policy if exists "Allow anon insert feedback" on public.feedback;

-- 3. Single permissive insert policy for all roles (anon uses this)
create policy "Allow anon insert feedback"
  on public.feedback
  for insert
  to anon
  with check (true);

-- 4. Block anon from reading (only service_role reads in dashboard)
create policy "No public read feedback"
  on public.feedback
  for select
  to anon
  using (false);
