-- ADISETU Supabase Schema (with Row Level Security enabled)
-- Apply this in a dedicated ADISETU Supabase project SQL Editor.

-- 1. Farm Profiles (one per authenticated farmer)
create table if not exists public.farm_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  district text not null default 'Khunti',
  primary_crop text not null default 'Paddy (Dhan)',
  land_size_acres numeric(6,2) default 2.5,
  soil_type text default 'Red Clay (Tanr)',
  preferred_lang text default 'hi',
  updated_at timestamptz not null default now()
);

alter table public.farm_profiles enable row level security;

create policy "Users can view own farm profile"
  on public.farm_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own farm profile"
  on public.farm_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own farm profile"
  on public.farm_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Farm History & Scan Logs (saved crop scans, notes, irrigation, weather alerts)
create table if not exists public.farm_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  district text not null default 'Khunti',
  log_type text not null default 'note', -- 'scan' | 'weather' | 'soil' | 'irrigation' | 'note'
  tag text not null default 'Farmer Journal',
  title text not null,
  description text,
  confidence numeric(5,2),
  severity text,
  created_at timestamptz not null default now()
);

create index if not exists farm_logs_user_created_idx
  on public.farm_logs (user_id, created_at desc);

alter table public.farm_logs enable row level security;

create policy "Users can view own farm logs"
  on public.farm_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own farm logs"
  on public.farm_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own farm logs"
  on public.farm_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);
