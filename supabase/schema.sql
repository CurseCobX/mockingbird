-- Mockingbird Supabase Postgres Schema
-- Run this in Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- 1. Users table (authenticated via Google OAuth, unlocked via FamPay UTR)
create table if not exists public.users (
  email text primary key,
  name text,
  avatar_url text,
  is_paid boolean not null default false,
  submitted_utr text unique,
  paid_at timestamptz,
  target_score int not null default 200,
  preferred_cbt_theme text not null default 'nta',
  leaderboard_opt_in boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Tests table (metadata_json is sanitized; answer_key_json is strictly server-only)
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  duration_sec int not null,
  pdf_file_hash text,
  metadata_json jsonb not null,
  answer_key_json jsonb not null,
  asset_manifest jsonb not null,
  created_at timestamptz not null default now()
);

-- 3. Attempts table (graded server-side; analytics_json stores deep performance & telemetry metrics)
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  user_email text not null references public.users(email) on delete cascade,
  score numeric not null default 0,
  max_marks numeric not null default 0,
  accuracy numeric not null default 0,
  attempt_json jsonb not null,
  analytics_json jsonb not null,
  created_at timestamptz not null default now()
);

-- 4. Mistake Notebook bookmarks
create table if not exists public.notebook_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_email text not null references public.users(email) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  que_id int not null,
  section text not null,
  sec_que_id int not null,
  asset_keys jsonb not null,
  mistake_tag text,
  note text,
  created_at timestamptz not null default now(),
  unique (user_email, test_id, que_id)
);

-- Helpful indexes
create index if not exists idx_users_submitted_utr on public.users (submitted_utr) where submitted_utr is not null;
create index if not exists idx_tests_created_at on public.tests (created_at desc);
create index if not exists idx_attempts_user_created on public.attempts (user_email, created_at desc);
create index if not exists idx_attempts_test_score on public.attempts (test_id, score desc);
create index if not exists idx_notebook_user_created on public.notebook_bookmarks (user_email, created_at desc);

-- Lock down direct PostgREST access (all reads/writes go through Nuxt Nitro service role)
alter table public.users enable row level security;
alter table public.tests enable row level security;
alter table public.attempts enable row level security;
alter table public.notebook_bookmarks enable row level security;

-- Private storage bucket 'test-assets' (also configurable via Supabase Storage UI)
insert into storage.buckets (id, name, public)
values ('test-assets', 'test-assets', false)
on conflict (id) do update set public = false;
