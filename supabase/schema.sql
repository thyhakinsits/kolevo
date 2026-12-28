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

-- One Supabase Auth identity can own one independent account for each KOLEVO service.
create table if not exists public.service_accounts (
  user_id uuid not null references auth.users(id) on delete cascade,
  service text not null check (service in ('siwes', 'swep', 'projects')),
  profile_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, service)
);
alter table public.service_accounts enable row level security;
alter table public.service_accounts force row level security;
revoke all on public.service_accounts from anon;
revoke all on public.service_accounts from public;
grant select, insert, update, delete on public.service_accounts to authenticated;
drop policy if exists service_accounts_select_own on public.service_accounts;
create policy service_accounts_select_own on public.service_accounts for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists service_accounts_insert_own on public.service_accounts;
create policy service_accounts_insert_own on public.service_accounts for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists service_accounts_update_own on public.service_accounts;
create policy service_accounts_update_own on public.service_accounts for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists service_accounts_delete_own on public.service_accounts;
create policy service_accounts_delete_own on public.service_accounts for delete to authenticated using (user_id = (select auth.uid()));

-- Direct client DELETE is intentionally not granted; account deletions run
-- exclusively via the authenticated server endpoint DELETE /api/account.

-- ---------------------------------------------------------------------------
-- KOLEVO AI Persistence & Workspace Snapshots (strict user ownership RLS)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  service text not null default 'siwes' check (service in ('siwes', 'swep', 'projects')),
  mode text not null default 'academic' check (mode in (
    'assistant',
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

create index if not exists ai_conversations_user_service_updated_idx
  on public.ai_conversations (user_id, service, updated_at desc);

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
-- File Metadata, Saved Technical Diagrams, Email Log & Private Storage Buckets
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

create table if not exists public.email_notifications (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  email_type text not null check (email_type in ('welcome', 'profile_updated', 'password_changed', 'email_change_requested', 'security_notice', 'service_created')),
  status text not null check (status in ('pending', 'sent', 'failed', 'skipped_unconfigured')),
  provider text not null default 'resend',
  provider_message_id text,
  error_summary text,
  created_at timestamptz not null default now()
);

alter table public.email_notifications enable row level security;
alter table public.email_notifications force row level security;
revoke all on public.email_notifications from anon;
revoke all on public.email_notifications from public;
revoke all on public.email_notifications from authenticated;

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
