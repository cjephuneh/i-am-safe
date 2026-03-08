-- Safe Check-In Kenya Database Schema
-- Run this in your Supabase SQL Editor to set up all tables and policies

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =============================================
-- PROFILES TABLE (extends auth.users)
-- =============================================
create table public.profiles (
  id uuid references auth.users primary key,
  phone text unique not null,
  full_name text,
  email text,
  subscription_tier text default 'free' check (subscription_tier in ('free', 'premium', 'family')),
  check_in_frequency_hours integer default 24,
  quiet_hours_start time,
  quiet_hours_end time,
  last_check_in timestamp,
  missed_checkins_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create index on phone for faster lookups
create index idx_profiles_phone on public.profiles(phone);
create index idx_profiles_subscription on public.profiles(subscription_tier);

-- =============================================
-- CHECK-INS TABLE
-- =============================================
create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
  status text not null check (status in ('completed', 'missed', 'late')),
  location_lat double precision,
  location_lng double precision,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes for efficient queries
create index idx_check_ins_user_id on public.check_ins(user_id);
create index idx_check_ins_timestamp on public.check_ins(timestamp desc);
create index idx_check_ins_status on public.check_ins(status);
create index idx_check_ins_user_timestamp on public.check_ins(user_id, timestamp desc);

-- =============================================
-- EMERGENCY CONTACTS TABLE
-- =============================================
create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  phone text not null,
  contact_order integer default 1,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes
create index idx_emergency_contacts_user_id on public.emergency_contacts(user_id);
create index idx_emergency_contacts_order on public.emergency_contacts(user_id, contact_order);

-- =============================================
-- ALERTS TABLE
-- =============================================
create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  alert_type text not null check (alert_type in ('missed_checkin', 'panic', 'low_battery', 'fake_call')),
  message text not null,
  recipients jsonb not null, -- Array of contact objects: [{name, phone}, ...]
  sent_at timestamp with time zone default timezone('utc'::text, now()) not null,
  delivery_status text default 'pending' check (delivery_status in ('pending', 'sent', 'failed')),
  location_lat double precision,
  location_lng double precision,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes
create index idx_alerts_user_id on public.alerts(user_id);
create index idx_alerts_type on public.alerts(alert_type);
create index idx_alerts_sent_at on public.alerts(sent_at desc);
create index idx_alerts_delivery_status on public.alerts(delivery_status);

-- =============================================
-- SUBSCRIPTIONS TABLE
-- =============================================
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade unique not null,
  plan text not null check (plan in ('free', 'premium', 'family')),
  status text default 'active' check (status in ('active', 'cancelled', 'expired', 'pending')),
  m_pesa_transaction_id text,
  start_date timestamp with time zone default timezone('utc'::text, now()) not null,
  end_date timestamp with time zone,
  amount_kes numeric,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes
create index idx_subscriptions_user_id on public.subscriptions(user_id);
create index idx_subscriptions_plan on public.subscriptions(plan);
create index idx_subscriptions_status on public.subscriptions(status);

-- =============================================
-- LOCATION HISTORY TABLE (Premium Feature)
-- =============================================
create table public.location_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  latitude double precision not null,
  longitude double precision not null,
  accuracy double precision,
  timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes for location queries
create index idx_location_history_user_id on public.location_history(user_id);
create index idx_location_history_timestamp on public.location_history(timestamp desc);
create index idx_location_history_user_timestamp on public.location_history(user_id, timestamp desc);

-- =============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.check_ins enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.alerts enable row level security;
alter table public.subscriptions enable row level security;
alter table public.location_history enable row level security;

-- Profiles policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Check-ins policies
create policy "Users can view their own check-ins"
  on public.check_ins for select
  using (auth.uid() = user_id);

create policy "Users can create their own check-ins"
  on public.check_ins for insert
  with check (auth.uid() = user_id);

-- Emergency contacts policies
create policy "Users can view their own emergency contacts"
  on public.emergency_contacts for select
  using (auth.uid() = user_id);

create policy "Users can manage their own emergency contacts"
  on public.emergency_contacts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Alerts policies
create policy "Users can view their own alerts"
  on public.alerts for select
  using (auth.uid() = user_id);

create policy "System can create alerts"
  on public.alerts for insert
  with check (true);

-- Subscriptions policies
create policy "Users can view their own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id);

create policy "Users can create their own subscriptions"
  on public.subscriptions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own subscriptions"
  on public.subscriptions for update
  using (auth.uid() = user_id);

-- Location history policies
create policy "Users can view their own location history"
  on public.location_history for select
  using (auth.uid() = user_id);

create policy "Users can create their own location history"
  on public.location_history for insert
  with check (auth.uid() = user_id);

-- =============================================
-- FUNCTIONS AND TRIGGERS
-- =============================================

-- Function to automatically create profile when user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, phone, email, full_name)
  values (
    new.id,
    new.phone,
    new.email,
    new.raw_user_meta_data->>'full_name'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create profile on user signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers for updated_at
create trigger handle_profiles_updated_at before update on public.profiles
  for each row execute procedure public.handle_updated_at();

create trigger handle_emergency_contacts_updated_at before update on public.emergency_contacts
  for each row execute procedure public.handle_updated_at();

create trigger handle_subscriptions_updated_at before update on public.subscriptions
  for each row execute procedure public.handle_updated_at();

-- Function to check for missed check-ins (to be called periodically)
create or replace function public.check_missed_checkins()
returns void as $$
declare
  user_record record;
  hours_since_checkin numeric;
  expected_checkins integer;
begin
  -- Loop through all users
  for user_record in select * from public.profiles loop
    -- Calculate hours since last check-in
    if user_record.last_check_in is not null then
      select extract(epoch from (now() - user_record.last_check_in)) / 3600 into hours_since_checkin;
    else
      -- No check-in ever, count from account creation
      select extract(epoch from (now() - user_record.created_at)) / 3600 into hours_since_checkin;
    end if;

    -- Calculate expected number of check-ins
    expected_checkins := floor(hours_since_checkin / user_record.check_in_frequency_hours);

    -- If missed check-ins exceed threshold, increment counter
    if expected_checkins > 0 then
      update public.profiles
      set missed_checkins_count = least(expected_checkins, 10) -- Cap at 10 to avoid overflow
      where id = user_record.id;

      -- Trigger alert if missed 2 or more check-ins
      if expected_checkins >= 2 then
        -- Alert logic would be handled by Edge Function
        raise notice 'User % has missed % check-ins - alert needed', user_record.id, expected_checkins;
      end if;
    end if;
  end loop;
end;
$$ language plpgsql;

-- =============================================
-- SAMPLE DATA (Optional - for testing)
-- =============================================
-- Uncomment below to insert test data
/*
insert into public.profiles (id, phone, full_name, subscription_tier)
values 
  ('00000000-0000-0000-0000-000000000001', '+254700000000', 'Test User', 'free');

insert into public.emergency_contacts (user_id, name, phone, contact_order)
values 
  ('00000000-0000-0000-0000-000000000001', 'John Doe', '+254711111111', 1),
  ('00000000-0000-0000-0000-000000000001', 'Jane Smith', '+254722222222', 2);
*/
