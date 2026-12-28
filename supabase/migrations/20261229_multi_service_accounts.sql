-- KOLEVO: one verified Supabase identity can own one separate account per service.
-- Existing profiles and workspace data are retained and migrated into the first service account.

begin;

create table if not exists public.service_accounts (
  user_id uuid not null references auth.users(id) on delete cascade,
  service text not null check (service in ('siwes', 'swep', 'projects')),
  profile_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_accounts_pkey primary key (user_id, service)
);

alter table public.service_accounts enable row level security;
alter table public.service_accounts force row level security;
revoke all on public.service_accounts from anon;
revoke all on public.service_accounts from public;
grant select, insert, update, delete on public.service_accounts to authenticated;

drop policy if exists service_accounts_select_own on public.service_accounts;
create policy service_accounts_select_own on public.service_accounts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists service_accounts_insert_own on public.service_accounts;
create policy service_accounts_insert_own on public.service_accounts
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists service_accounts_update_own on public.service_accounts;
create policy service_accounts_update_own on public.service_accounts
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists service_accounts_delete_own on public.service_accounts;
create policy service_accounts_delete_own on public.service_accounts
  for delete to authenticated using (user_id = (select auth.uid()));

-- Preserve each existing student's current service and profile as their first service account.
insert into public.service_accounts (user_id, service, profile_data, created_at, updated_at)
select
  p.user_id,
  case
    when coalesce(p.services[1], 'siwes') in ('siwes', 'swep', 'projects') then p.services[1]
    else 'siwes'
  end,
  to_jsonb(p) - 'user_id',
  p.created_at,
  p.updated_at
from public.profiles p
where p.user_id is not null
  and exists (
    select 1
    from auth.users au
    where au.id = p.user_id
  )
on conflict (user_id, service) do nothing;

-- Partition existing cloud workspace rows by the service already selected in each profile.
alter table public.user_workspaces add column if not exists service text not null default 'siwes';
update public.user_workspaces w
set service = case
  when p.services[1] in ('siwes', 'swep', 'projects') then p.services[1]
  else 'siwes'
end
from public.profiles p
where p.user_id = w.user_id;

alter table public.user_workspaces drop constraint if exists user_workspaces_pkey;
alter table public.user_workspaces
  add constraint user_workspaces_pkey primary key (user_id, service);


-- Keep the unified assistant mode persistable alongside the specialised AI modes.
alter table public.ai_conversations drop constraint if exists ai_conversations_mode_check;
alter table public.ai_conversations add constraint ai_conversations_mode_check
  check (mode in ('assistant', 'logbook', 'research', 'diagram', 'report', 'progress', 'academic', 'dashboard_insight'));

-- Keep AI conversation history inside the service account that created it.
alter table public.ai_conversations
  add column if not exists service text not null default 'siwes'
  check (service in ('siwes', 'swep', 'projects'));
update public.ai_conversations c
set service = case when p.services[1] in ('siwes', 'swep', 'projects') then p.services[1] else 'siwes' end
from public.profiles p
where p.user_id = c.user_id;
drop index if exists public.ai_conversations_user_updated_idx;
create index if not exists ai_conversations_user_service_updated_idx
  on public.ai_conversations (user_id, service, updated_at desc);

-- Permit the service-created confirmation notification in the existing email log.
alter table public.email_notifications
  drop constraint if exists email_notifications_email_type_check;
alter table public.email_notifications
  add constraint email_notifications_email_type_check
  check (email_type in (
    'welcome', 'profile_updated', 'password_changed',
    'email_change_requested', 'security_notice', 'service_created'
  ));

commit;
