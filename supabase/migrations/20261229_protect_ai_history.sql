-- KOLEVO: protect persisted AI chat history from user deletion.
-- Existing conversations and messages are retained.
begin;
revoke delete on table public.ai_conversations from authenticated;
revoke delete on table public.ai_messages from authenticated;
drop policy if exists "ai_conversations_delete_own" on public.ai_conversations;
drop policy if exists ai_conversations_delete_own on public.ai_conversations;
drop policy if exists "ai_messages_delete_own" on public.ai_messages;
drop policy if exists ai_messages_delete_own on public.ai_messages;
commit;
