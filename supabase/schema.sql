-- KOLEVO Supabase Schema & Row Level Security (RLS)
-- Authentication Provider: Supabase Auth (Email/Password + Google OAuth)
--
-- Fresh Database Setup:
--   Run this script in the Supabase SQL Editor for a new KOLEVO project.
--
-- Existing Database Migration (from legacy Clerk schema):
--   DO NOT drop public.profiles! Instead, run the non-destructive migration script at:
--   supabase/migrations/20261226_migrate_clerk_to_supabase_auth.sql

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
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

-- Users can read only their own profile (matched via Supabase Auth user ID)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Users can create only their own least-privilege student profile
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'student'
  );

-- Users can update only their own profile and cannot change ownership or role
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and role = 'student'
  );

-- Auto-create a student profile when a new Supabase Auth user signs up.
-- Preserves any existing profile fields if already present.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  derived_name text := coalesce(
    nullif(trim(meta ->> 'full_name'), ''),
    nullif(trim(meta ->> 'name'), ''),
    nullif(trim(meta ->> 'username'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Student'
  );
  derived_avatar text := nullif(trim(coalesce(meta ->> 'avatar_url', meta ->> 'picture', '')), '');
  derived_academic jsonb := case when jsonb_typeof(meta -> 'academic') = 'object' then meta -> 'academic' else '{}'::jsonb end;
  derived_services text[] := array['siwes']::text[];
begin
  if jsonb_typeof(meta -> 'services') = 'array' then
    select coalesce(array_agg(distinct s), array['siwes']::text[])
      into derived_services
    from (
      select lower(trim(value)) as s
      from jsonb_array_elements_text(meta -> 'services')
    ) filtered
    where s in ('siwes', 'swep', 'projects');

    if coalesce(array_length(derived_services, 1), 0) = 0 then
      derived_services := array['siwes']::text[];
    end if;
  end if;

  insert into public.profiles (
    user_id,
    email,
    full_name,
    username,
    avatar_url,
    role,
    institution,
    institution_type,
    department,
    level,
    matric_id,
    services,
    service_setup,
    updated_at
  )
  values (
    new.id,
    new.email,
    derived_name,
    nullif(trim(coalesce(meta ->> 'username', '')), ''),
    derived_avatar,
    'student',
    nullif(trim(coalesce(derived_academic ->> 'institution', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'institutionType', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'department', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'level', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'matricId', '')), ''),
    derived_services,
    case when jsonb_typeof(meta -> 'serviceSetup') = 'object' then meta -> 'serviceSetup' else '{}'::jsonb end,
    now()
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

-- Direct client DELETE is intentionally not granted; account deletions run
-- exclusively via the authenticated server endpoint DELETE /api/account.
