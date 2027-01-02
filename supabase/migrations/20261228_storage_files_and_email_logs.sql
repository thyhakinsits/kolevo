-- KOLEVO Non-Destructive Migration: Private Storage Buckets, File Metadata, Saved Diagrams & Email Notification Log
-- Safe to run multiple times in the Supabase SQL Editor.
-- Does NOT drop or modify existing public.profiles, ai_conversations, ai_messages, or user_workspaces rows.

-- ---------------------------------------------------------------------------
-- 1. Workspace File Metadata (tracks every object stored in Supabase Storage)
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
  category text not null check (category in (
    'avatar',
    'evidence',
    'voice_note',
    'diagram',
    'attachment'
  )),
  service text not null default 'siwes' check (service in ('siwes', 'swep', 'projects', 'account')),
  week_number integer check (week_number is null or week_number >= 1),
  activity_ref text,
  caption text,
  duration_sec integer check (duration_sec is null or duration_sec >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_name, storage_path)
);

create index if not exists workspace_files_user_created_idx
  on public.workspace_files (user_id, created_at desc);

create index if not exists workspace_files_user_cat_week_idx
  on public.workspace_files (user_id, category, service, week_number);

alter table public.workspace_files enable row level security;
alter table public.workspace_files force row level security;

revoke all on public.workspace_files from anon;
revoke all on public.workspace_files from public;
grant select, insert, update, delete on public.workspace_files to authenticated;

drop policy if exists "workspace_files_select_own" on public.workspace_files;
create policy "workspace_files_select_own"
  on public.workspace_files for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "workspace_files_insert_own" on public.workspace_files;
create policy "workspace_files_insert_own"
  on public.workspace_files for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "workspace_files_update_own" on public.workspace_files;
create policy "workspace_files_update_own"
  on public.workspace_files for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "workspace_files_delete_own" on public.workspace_files;
create policy "workspace_files_delete_own"
  on public.workspace_files for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 2. Saved Technical Diagrams (persisted diagrams linked to weeks & Storage)
-- ---------------------------------------------------------------------------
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
create policy "saved_diagrams_select_own"
  on public.saved_diagrams for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "saved_diagrams_insert_own" on public.saved_diagrams;
create policy "saved_diagrams_insert_own"
  on public.saved_diagrams for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "saved_diagrams_update_own" on public.saved_diagrams;
create policy "saved_diagrams_update_own"
  on public.saved_diagrams for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "saved_diagrams_delete_own" on public.saved_diagrams;
create policy "saved_diagrams_delete_own"
  on public.saved_diagrams for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 3. Transactional Email Delivery Log & Idempotency (server-only table)
--    Stores NO email bodies, passwords, or secrets.
-- ---------------------------------------------------------------------------
create table if not exists public.email_notifications (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  email_type text not null check (email_type in (
    'welcome',
    'profile_updated',
    'password_changed',
    'email_change_requested',
    'security_notice'
  )),
  status text not null check (status in ('pending', 'sent', 'failed', 'skipped_unconfigured')),
  provider text not null default 'resend',
  provider_message_id text,
  error_summary text,
  created_at timestamptz not null default now()
);

create index if not exists email_notifications_user_created_idx
  on public.email_notifications (user_id, created_at desc);

alter table public.email_notifications enable row level security;
alter table public.email_notifications force row level security;

revoke all on public.email_notifications from anon;
revoke all on public.email_notifications from public;
revoke all on public.email_notifications from authenticated;

-- ---------------------------------------------------------------------------
-- 4. Private Supabase Storage Buckets (strictly owner-scoped folder RLS)
--    All object paths MUST start with '<auth.uid()>/...'
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'kolevo-avatars',
    'kolevo-avatars',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'kolevo-evidence',
    'kolevo-evidence',
    false,
    10485760,
    array[
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ]
  ),
  (
    'kolevo-voice-notes',
    'kolevo-voice-notes',
    false,
    15728640,
    array[
      'audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/mp3',
      'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/aac', 'audio/x-m4a', 'audio/m4a'
    ]
  ),
  (
    'kolevo-diagrams',
    'kolevo-diagrams',
    false,
    2097152,
    array['image/svg+xml', 'image/png']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies on storage.objects (owner folder = auth.uid())
drop policy if exists "kolevo_storage_select_own" on storage.objects;
create policy "kolevo_storage_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "kolevo_storage_insert_own" on storage.objects;
create policy "kolevo_storage_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "kolevo_storage_update_own" on storage.objects;
create policy "kolevo_storage_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "kolevo_storage_delete_own" on storage.objects;
create policy "kolevo_storage_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('kolevo-avatars', 'kolevo-evidence', 'kolevo-voice-notes', 'kolevo-diagrams')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
