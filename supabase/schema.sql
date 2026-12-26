-- KOLEVO Supabase Schema & Row Level Security (RLS)
-- Authentication Provider: Clerk (via Supabase Third-Party Auth)
--
-- Manual Setup Required in Supabase Dashboard:
--   1. Authentication -> Sign In / Providers -> Third-Party Auth -> Add Clerk
--   2. Enter your Clerk domain (e.g. https://<your-instance>.clerk.accounts.dev)
--   3. Run this script in Supabase SQL Editor.

create table if not exists public.profiles (
  clerk_user_id text primary key,
  email text,
  full_name text not null default 'Student',
  username text,
  avatar_url text,
  role text not null default 'student' check (role in ('student')),
  institution text,
  institution_type text,
  department text,
  level text,
  matric_id text,
  services text[] not null default array['siwes']::text[],
  service_setup jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Always enforce Row Level Security on user-owned tables
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

-- Block anonymous (unauthenticated) access completely
revoke all on public.profiles from anon;
revoke all on public.profiles from public;
grant select, insert, update on public.profiles to authenticated;

-- Users can read only their own profile (matched via Clerk JWT "sub" claim)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub'));

-- Users can create only their own least-privilege student profile
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    clerk_user_id = (select auth.jwt() ->> 'sub')
    and role = 'student'
  );

-- Users can update only their own profile and cannot change ownership or role
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub'))
  with check (
    clerk_user_id = (select auth.jwt() ->> 'sub')
    and role = 'student'
  );

-- Direct client DELETE is intentionally not granted; deletions happen only via
-- verified Clerk webhook (user.deleted) or authenticated DELETE /api/account on server.
