-- KOLEVO Non-Destructive Migration: AI Conversations, Messages & Workspace State
-- Run this script in the Supabase SQL Editor (safe to run multiple times).
-- Does NOT modify or drop existing public.profiles records.

-- 1. AI Conversation Threads (scoped strictly to authenticated owner)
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
create policy "ai_conversations_select_own"
  on public.ai_conversations
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "ai_conversations_insert_own" on public.ai_conversations;
create policy "ai_conversations_insert_own"
  on public.ai_conversations
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "ai_conversations_update_own" on public.ai_conversations;
create policy "ai_conversations_update_own"
  on public.ai_conversations
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "ai_conversations_delete_own" on public.ai_conversations;
create policy "ai_conversations_delete_own"
  on public.ai_conversations
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 2. AI Messages (stores conversation turns & verified grounding sources)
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
create policy "ai_messages_select_own"
  on public.ai_messages
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "ai_messages_insert_own" on public.ai_messages;
create policy "ai_messages_insert_own"
  on public.ai_messages
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.ai_conversations c
      where c.id = conversation_id
        and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "ai_messages_delete_own" on public.ai_messages;
create policy "ai_messages_delete_own"
  on public.ai_messages
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 3. User Workspace JSON Snapshot (optional cloud persistence for SIWES/SWEP/Project records)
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
create policy "user_workspaces_select_own"
  on public.user_workspaces
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "user_workspaces_insert_own" on public.user_workspaces;
create policy "user_workspaces_insert_own"
  on public.user_workspaces
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "user_workspaces_update_own" on public.user_workspaces;
create policy "user_workspaces_update_own"
  on public.user_workspaces
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
