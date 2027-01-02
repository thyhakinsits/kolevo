-- KOLEVO: Repair/complete the account deletion request table.
-- Run manually in Supabase SQL Editor AFTER
-- 20270102_account_deletion_requests_and_workspace_alignment.sql.
-- Safe to re-run. Does not delete account or workspace data.

begin;

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  full_name text,
  service_type text,
  reference_code text,
  channel text not null default 'email',
  reason text,
  status text not null default 'pending',
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  resolution_note text,
  updated_at timestamptz not null default now()
);

-- Add any columns that may be missing from an older/partial version.
alter table public.account_deletion_requests
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists user_id uuid,
  add column if not exists user_email text,
  add column if not exists full_name text,
  add column if not exists service_type text,
  add column if not exists reference_code text,
  add column if not exists channel text default 'email',
  add column if not exists reason text,
  add column if not exists status text default 'pending',
  add column if not exists requested_at timestamptz default now(),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by text,
  add column if not exists resolution_note text,
  add column if not exists updated_at timestamptz default now();

-- Backfill safe defaults for any pre-existing rows before enforcing required fields.
update public.account_deletion_requests
set id = coalesce(id, gen_random_uuid()),
    reference_code = coalesce(nullif(reference_code, ''), 'KLV-DEL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
    channel = coalesce(nullif(channel, ''), 'email'),
    status = coalesce(nullif(status, ''), 'pending'),
    requested_at = coalesce(requested_at, now()),
    updated_at = coalesce(updated_at, now());

alter table public.account_deletion_requests
  alter column user_id set not null,
  alter column id set default gen_random_uuid(),
  alter column id set not null,
  alter column channel set default 'email',
  alter column channel set not null,
  alter column status set default 'pending',
  alter column status set not null,
  alter column reference_code set not null,
  alter column requested_at set default now(),
  alter column requested_at set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

-- user_id cannot be safely fabricated. Stop with a clear error if a legacy table
-- contains rows without an owner; do not attach those requests to another user.
do $$
begin
  if exists (select 1 from public.account_deletion_requests where user_id is null) then
    raise exception 'account_deletion_requests contains rows without user_id. Review those rows before applying this repair.';
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.account_deletion_requests'::regclass and contype = 'p'
  ) then
    alter table public.account_deletion_requests add constraint account_deletion_requests_pkey primary key (id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.account_deletion_requests'::regclass
      and conname = 'account_deletion_requests_user_id_fkey'
  ) then
    alter table public.account_deletion_requests
      add constraint account_deletion_requests_user_id_fkey
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.account_deletion_requests'::regclass
      and conname = 'account_deletion_requests_channel_check'
  ) then
    alter table public.account_deletion_requests
      add constraint account_deletion_requests_channel_check
      check (channel in ('whatsapp', 'email', 'in_app'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.account_deletion_requests'::regclass
      and conname = 'account_deletion_requests_status_check'
  ) then
    alter table public.account_deletion_requests
      add constraint account_deletion_requests_status_check
      check (status in ('pending', 'approved', 'rejected', 'completed'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.account_deletion_requests'::regclass
      and conname = 'account_deletion_requests_service_type_check'
  ) then
    alter table public.account_deletion_requests
      add constraint account_deletion_requests_service_type_check
      check (service_type is null or service_type in ('siwes', 'swep', 'projects'));
  end if;
end $$;

create unique index if not exists account_deletion_requests_reference_code_uidx
  on public.account_deletion_requests(reference_code);
create index if not exists account_deletion_requests_user_status_idx
  on public.account_deletion_requests(user_id, status, requested_at desc);
create unique index if not exists account_deletion_requests_one_pending_idx
  on public.account_deletion_requests(user_id) where status = 'pending';

alter table public.account_deletion_requests enable row level security;
alter table public.account_deletion_requests force row level security;
revoke all on public.account_deletion_requests from anon, public;
revoke insert, update, delete on public.account_deletion_requests from authenticated;
grant select on public.account_deletion_requests to authenticated;
grant all on public.account_deletion_requests to service_role;

drop policy if exists account_deletion_requests_select_own on public.account_deletion_requests;
create policy account_deletion_requests_select_own
  on public.account_deletion_requests for select to authenticated
  using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
commit;
