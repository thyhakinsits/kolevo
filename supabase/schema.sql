-- KOLEVO Supabase Schema & Row Level Security (RLS)
-- Authentication Provider: Supabase Auth (Email/Password + Google OAuth)
--
-- Fresh Database Setup:
--   Run this script in the Supabase SQL Editor for a new KOLEVO project.
--
-- Existing Database Migrations (run in order — DO NOT execute automatically):
--   1. supabase/migrations/20261226_migrate_clerk_to_supabase_auth.sql
--   2. supabase/migrations/20261227_add_ai_and_workspace_tables.sql
--   3. supabase/migrations/20261228_storage_files_and_email_logs.sql
--   4. supabase/migrations/20261230_single_service_profile_and_remove_ai_history.sql
--   5. supabase/migrations/20270102_account_deletion_requests_and_workspace_alignment.sql

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Student',
  avatar_url text,
  institution text,
  department text,
  level text,
  matric_id text,
  service_type text not null default 'siwes' check (service_type in ('siwes', 'swep', 'projects')),
  service_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on public.profiles from anon;
revoke all on public.profiles from public;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Auto-create a student profile when a new Supabase Auth user signs up.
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
    split_part(coalesce(new.email, ''), '@', 1),
    'Student'
  );
  derived_avatar text := nullif(trim(coalesce(meta ->> 'avatar_url', meta ->> 'picture', '')), '');
  derived_academic jsonb := case when jsonb_typeof(meta -> 'academic') = 'object' then meta -> 'academic' else '{}'::jsonb end;
begin
  insert into public.profiles (
    user_id,
    full_name,
    avatar_url,
    institution,
    department,
    level,
    matric_id,
    updated_at
  )
  values (
    new.id,
    derived_name,
    derived_avatar,
    nullif(trim(coalesce(derived_academic ->> 'institution', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'department', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'level', '')), ''),
    nullif(trim(coalesce(derived_academic ->> 'matricId', '')), ''),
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

-- Each account stores workspace records keyed by (user_id, service).
create table if not exists public.user_workspaces (
  user_id uuid not null references auth.users (id) on delete cascade,
  service text not null default 'siwes' check (service in ('siwes', 'swep', 'projects')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, service)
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

-- ---------------------------------------------------------------------------
-- Account Deletion Requests (reviewed workflow — accounts are NOT deleted immediately)
-- ---------------------------------------------------------------------------
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  user_email text,
  full_name text,
  service_type text check (service_type in ('siwes', 'swep', 'projects')),
  channel text not null check (channel in ('whatsapp', 'email', 'in_app')),
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'completed')),
  reference_code text not null unique,
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  resolution_note text,
  updated_at timestamptz not null default now()
);

create index if not exists account_deletion_requests_user_status_idx
  on public.account_deletion_requests (user_id, status, requested_at desc);

create unique index if not exists account_deletion_requests_one_pending_idx
  on public.account_deletion_requests (user_id)
  where status = 'pending';

alter table public.account_deletion_requests enable row level security;
alter table public.account_deletion_requests force row level security;
revoke all on public.account_deletion_requests from anon;
revoke all on public.account_deletion_requests from public;
revoke insert, update, delete on public.account_deletion_requests from authenticated;
grant select on public.account_deletion_requests to authenticated;

drop policy if exists "account_deletion_requests_select_own" on public.account_deletion_requests;
create policy "account_deletion_requests_select_own"
  on public.account_deletion_requests
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- File Metadata, Saved Technical Diagrams & Private Storage Buckets
-- ---------------------------------------------------------------------------
create table if not exists public.workspace_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  original_filename text not null,
  bucket_name text not null check (bucket_name in (
    'kolevo-avatars',
    'kolevo-evidence',
    'kolevo-voice-notes',
    'kolevo-diagrams'
  )),
  storage_path text not null,
  mime_type text not null default 'application/octet-stream',
  file_size bigint not null default 0 check (file_size >= 0),
  category text not null check (category in ('avatar', 'evidence', 'voice_note', 'diagram', 'attachment')),
  service text not null default 'siwes' check (service in ('siwes', 'swep', 'projects', 'account')),
  week_number integer check (week_number is null or week_number >= 1),
  activity_ref text,
  caption text,
  duration_sec integer check (duration_sec is null or duration_sec >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_name, storage_path)
);

create index if not exists workspace_files_user_cat_week_idx
  on public.workspace_files (user_id, category, service, week_number);

alter table public.workspace_files enable row level security;
alter table public.workspace_files force row level security;
revoke all on public.workspace_files from anon;
revoke all on public.workspace_files from public;
grant select, insert, update, delete on public.workspace_files to authenticated;

drop policy if exists "workspace_files_select_own" on public.workspace_files;
create policy "workspace_files_select_own" on public.workspace_files for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "workspace_files_insert_own" on public.workspace_files;
create policy "workspace_files_insert_own" on public.workspace_files for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "workspace_files_update_own" on public.workspace_files;
create policy "workspace_files_update_own" on public.workspace_files for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "workspace_files_delete_own" on public.workspace_files;
create policy "workspace_files_delete_own" on public.workspace_files for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.saved_diagrams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  file_id uuid references public.workspace_files (id) on delete set null,
  service text not null default 'siwes' check (service in ('siwes', 'swep', 'projects')),
  week_number integer check (week_number is null or week_number >= 1),
  week_ref text,
  diagram_type text not null default 'flowchart',
  title text not null,
  caption text,
  relevant_activity text,
  rationale text,
  department_context text,
  spec jsonb not null default '{}'::jsonb,
  include_in_pdf boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists saved_diagrams_user_week_idx
  on public.saved_diagrams (user_id, service, week_number, created_at desc);

alter table public.saved_diagrams enable row level security;
alter table public.saved_diagrams force row level security;
revoke all on public.saved_diagrams from anon;
revoke all on public.saved_diagrams from public;
grant select, insert, update, delete on public.saved_diagrams to authenticated;

drop policy if exists "saved_diagrams_select_own" on public.saved_diagrams;
create policy "saved_diagrams_select_own" on public.saved_diagrams for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "saved_diagrams_insert_own" on public.saved_diagrams;
create policy "saved_diagrams_insert_own" on public.saved_diagrams for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "saved_diagrams_update_own" on public.saved_diagrams;
create policy "saved_diagrams_update_own" on public.saved_diagrams for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "saved_diagrams_delete_own" on public.saved_diagrams;
create policy "saved_diagrams_delete_own" on public.saved_diagrams for delete to authenticated using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('kolevo-avatars', 'kolevo-avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('kolevo-evidence', 'kolevo-evidence', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']),
  ('kolevo-voice-notes', 'kolevo-voice-notes', false, 15728640, array['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/aac', 'audio/x-m4a', 'audio/m4a']),
  ('kolevo-diagrams', 'kolevo-diagrams', false, 2097152, array['image/svg+xml', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kolevo_storage_select_own" on storage.objects;
create policy "kolevo_storage_select_own" on storage.objects for select to authenticated using (bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams') and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "kolevo_storage_insert_own" on storage.objects;
create policy "kolevo_storage_insert_own" on storage.objects for insert to authenticated with check (bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams') and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "kolevo_storage_update_own" on storage.objects;
create policy "kolevo_storage_update_own" on storage.objects for update to authenticated using (bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams') and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams') and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "kolevo_storage_delete_own" on storage.objects;
create policy "kolevo_storage_delete_own" on storage.objects for delete to authenticated using (bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams') and (storage.foldername(name))[1] = (select auth.uid())::text);
