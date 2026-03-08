-- Run this in Supabase Dashboard → SQL Editor to create the feedback table and RLS.

-- Feedback table: stores user feedback from the Profile screen
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Optional: add index for listing feedback by user (admin use)
create index if not exists idx_feedback_user_id on public.feedback (user_id);
create index if not exists idx_feedback_created_at on public.feedback (created_at desc);

-- RLS: allow inserts from the app (anon key); restrict reads to service role
alter table public.feedback enable row level security;

-- Grant anon can insert (RLS policies still apply)
grant insert on public.feedback to anon;
grant select on public.feedback to service_role;

-- Allow anon to insert any row (app sends user_id from its auth store; no Supabase Auth)
create policy "Allow insert feedback"
  on public.feedback for insert
  to anon
  with check (true);

-- Anon cannot read; only service_role (e.g. dashboard) can read
create policy "No public read feedback"
  on public.feedback for select
  to anon
  using (false);

-- Optional: allow update/delete only by service role (no policy = only service_role)
-- So we don't add update/delete policies for anon.

comment on table public.feedback is 'User feedback submitted from the Profile screen';
