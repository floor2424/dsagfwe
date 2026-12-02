-- Optional Zero-Cost Cloud User Sync via Supabase Free Tier (https://supabase.com)
-- Run this in the Supabase SQL Editor if you want user sign-ups & token balances synced across devices for $0/month.

create table if not exists public.aurachat_profiles (
  id text primary key,
  email text unique not null,
  name text not null,
  tokens integer not null default 1250,
  updated_at timestamptz not null default now()
);

alter table public.aurachat_profiles enable row level security;

create policy "Allow public upsert by client session"
  on public.aurachat_profiles
  for all
  using (true)
  with check (true);
