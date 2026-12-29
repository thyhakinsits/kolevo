-- KOLEVO lean schema: remove unused email delivery log table.
-- No application code reads from or writes to this table.
begin;
drop table if exists public.email_notifications;
commit;
