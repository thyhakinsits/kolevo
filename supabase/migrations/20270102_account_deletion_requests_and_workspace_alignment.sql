-- KOLEVO Migration: Account Deletion Requests & user_workspaces Composite PK Alignment
-- Non-destructive and idempotent. Run manually in the Supabase SQL Editor after 20261230.
-- Existing student profiles, workspaces, and Storage objects are preserved.
begin;

-- ---------------------------------------------------------------------------
-- 1. Ensure public.user_workspaces has (user_id, service) composite primary key
-- ---------------------------------------------------------------------------
create table if not exists public.user_workspaces (
  user_id uuid not null references auth.users (id) on delete cascade,
  service text not null default 'siwes' check (service in ('siwes', 'swep', 'projects')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, service)
);

alter table public.user_workspaces
  add column if not exists service text;

-- Backfill service from public.profiles.service_type when migrating from single-column PK.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'service_type'
  ) then
    update public.user_workspaces uw
    set service = coalesce(nullif(trim(uw.service), ''), p.service_type, 'siwes')
    from public.profiles p
    where uw.user_id = p.user_id
      and (uw.service is null or trim(uw.service) = '');
  end if;
end $$;

update public.user_workspaces
set service = 'siwes'
where service is null or trim(service) = '';

alter table public.user_workspaces
  alter column service set default 'siwes',
  alter column service set not null;

alter table public.user_workspaces drop constraint if exists user_workspaces_service_check;
alter table public.user_workspaces add constraint user_workspaces_service_check
  check (service in ('siwes', 'swep', 'projects'));

-- Upgrade single-column primary key (user_id) to composite primary key (user_id, service).
do $$
declare
  pk_name text;
  pk_cols text[];
begin
  select c.conname, array_agg(a.attname order by k.ord)
    into pk_name, pk_cols
  from pg_constraint c
  join unnest(c.conkey) with ordinality as k(attnum, ord) on true
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
  where c.conrelid = 'public.user_workspaces'::regclass
    and c.contype = 'p'
  group by c.conname;

  if pk_name is null then
    alter table public.user_workspaces
      add constraint user_workspaces_pkey primary key (user_id, service);
  elsif pk_cols is distinct from array['user_id', 'service']::text[] then
    execute format('alter table public.user_workspaces drop constraint %I', pk_name);
    alter table public.user_workspaces
      add constraint user_workspaces_pkey primary key (user_id, service);
  end if;
end $$;

alter table public.user_workspaces enable row level security;
alter table public.user_workspaces force row level security;
revoke all on public.user_workspaces from anon;
revoke all on public.user_workspaces from public;
grant select, insert, update on public.user_workspaces to authenticated;

drop policy if exists "user_workspaces_select_own" on public.user_workspaces;
create policy "user_workspaces_select_own"
  on public.user_workspaces for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "user_workspaces_insert_own" on public.user_workspaces;
create policy "user_workspaces_insert_own"
  on public.user_workspaces for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "user_workspaces_update_own" on public.user_workspaces;
create policy "user_workspaces_update_own"
  on public.user_workspaces for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 2. Account deletion request queue (reviewed workflow — no immediate deletion)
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
-- Writes happen exclusively via the authenticated server backend (service role).
revoke insert, update, delete on public.account_deletion_requests from authenticated;
grant select on public.account_deletion_requests to authenticated;

drop policy if exists "account_deletion_requests_select_own" on public.account_deletion_requests;
create policy "account_deletion_requests_select_own"
  on public.account_deletion_requests
  for select
  to authenticated
  using (user_id = (select auth.uid()));

commit;
