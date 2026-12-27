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

-- ---------------------------------------------------------------------------
-- KOLEVO AI Persistence & Workspace Snapshots (strict user ownership RLS)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null default 'academic' check (mode in (
    'logbook',
    'research',
    'diagram',
    'report',
    'progress',
    'academic',
    'dashboard_insight'
  )),
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_conversations_user_updated_idx
  on public.ai_conversations (user_id, updated_at desc);

alter table public.ai_conversations enable row level security;
alter table public.ai_conversations force row level security;
revoke all on public.ai_conversations from anon;
revoke all on public.ai_conversations from public;
grant select, insert, update, delete on public.ai_conversations to authenticated;

drop policy if exists "ai_conversations_select_own" on public.ai_conversations;
create policy "ai_conversations_select_own" on public.ai_conversations for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ai_conversations_insert_own" on public.ai_conversations;
create policy "ai_conversations_insert_own" on public.ai_conversations for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "ai_conversations_update_own" on public.ai_conversations;
create policy "ai_conversations_update_own" on public.ai_conversations for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "ai_conversations_delete_own" on public.ai_conversations;
create policy "ai_conversations_delete_own" on public.ai_conversations for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ai_messages_conv_created_idx
  on public.ai_messages (conversation_id, created_at asc);

alter table public.ai_messages enable row level security;
alter table public.ai_messages force row level security;
revoke all on public.ai_messages from anon;
revoke all on public.ai_messages from public;
grant select, insert, delete on public.ai_messages to authenticated;

drop policy if exists "ai_messages_select_own" on public.ai_messages;
create policy "ai_messages_select_own" on public.ai_messages for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ai_messages_insert_own" on public.ai_messages;
create policy "ai_messages_insert_own" on public.ai_messages for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid()))
);
drop policy if exists "ai_messages_delete_own" on public.ai_messages;
create policy "ai_messages_delete_own" on public.ai_messages for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_workspaces enable row level security;
alter table public.user_workspaces force row level security;
revoke all on public.user_workspaces from anon;
revoke all on public.user_workspaces from public;
grant select, insert, update on public.user_workspaces to authenticated;

drop policy if exists "user_workspaces_select_own" on public.user_workspaces;
create policy "user_workspaces_select_own" on public.user_workspaces for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "user_workspaces_insert_own" on public.user_workspaces;
create policy "user_workspaces_insert_own" on public.user_workspaces for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "user_workspaces_update_own" on public.user_workspaces;
create policy "user_workspaces_update_own" on public.user_workspaces for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
