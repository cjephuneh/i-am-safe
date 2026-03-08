-- Track when we last sent a "missed check-in" alert so we don't spam contacts daily.
-- We send once per "missed period"; after the user checks in again, they can get a new alert next time they miss 2.
-- Run in Supabase Dashboard → SQL Editor.

alter table public.profiles
  add column if not exists last_missed_checkin_alert_sent_at timestamptz;

comment on column public.profiles.last_missed_checkin_alert_sent_at is 'When we last sent SMS to emergency contacts for missed check-ins; used to avoid duplicate alerts.';
