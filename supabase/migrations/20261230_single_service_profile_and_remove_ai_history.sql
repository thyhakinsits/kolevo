-- KOLEVO single-service profile model and session-only AI.
-- Corrected dollar-quoting syntax (`as $$` ... `$$;`) in handle_new_auth_user().
-- Existing student profile and workspace data are retained. Storage buckets are untouched.
-- Run manually in the Supabase SQL Editor only if you have not already applied this migration.
begin;

alter table public.profiles
  add column if not exists service_type text,
  add column if not exists service_data jsonb not null default '{}'::jsonb;

-- Keep the existing service for each account when legacy service rows exist.
do $$
begin
  if to_regclass('public.service_accounts') is not null then
    execute $copy$
      with chosen_service as (
        select distinct on (user_id) user_id, service, coalesce(profile_data, '{}'::jsonb) as profile_data
        from public.service_accounts
        order by user_id, created_at asc
      )
      update public.profiles p
      set service_type = coalesce(p.service_type, cs.service),
          service_data = case when p.service_data = '{}'::jsonb then cs.profile_data else p.service_data end,
          updated_at = now()
      from chosen_service cs
      where cs.user_id = p.user_id
    $copy$;
  end if;
end $$;

-- Retain the previously selected service when no service_accounts row exists.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='services') then
    execute $copy$
      update public.profiles
      set service_type = coalesce(
        service_type,
        nullif(to_jsonb(services) ->> 0, '')
      )
    $copy$;
  end if;
end $$;

-- Preserve the former profile settings and service setup inside the consolidated JSON field.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='settings')
     and exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='service_setup') then
    execute $copy$
      update public.profiles
      set service_data = coalesce(service_data, '{}'::jsonb) ||
        jsonb_build_object(
          'settings', coalesce(nullif(settings, '{}'::jsonb), service_data -> 'settings', '{}'::jsonb),
          'service_setup', coalesce(nullif(service_setup, '{}'::jsonb), service_data -> 'service_setup', '{}'::jsonb)
        )
    $copy$;
  elsif exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='settings') then
    execute 'update public.profiles set service_data = coalesce(service_data, ''{}''::jsonb) || jsonb_build_object(''settings'', coalesce(nullif(settings, ''{}''::jsonb), service_data -> ''settings'', ''{}''::jsonb))';
  end if;
end $$;

-- Preserve former institution_type inside service_data before dropping the legacy column.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='institution_type') then
    execute $copy$
      update public.profiles
      set service_data = coalesce(service_data, '{}'::jsonb) ||
        case when nullif(trim(coalesce(institution_type, '')), '') is not null
          then jsonb_build_object('institution_type', trim(institution_type))
          else '{}'::jsonb
        end
    $copy$;
  end if;
end $$;

update public.profiles
set service_type = coalesce(service_type, 'siwes'),
    service_data = coalesce(service_data, '{}'::jsonb)
where service_type is null or service_data is null;

alter table public.profiles
  alter column service_type set default 'siwes',
  alter column service_type set not null;

alter table public.profiles drop constraint if exists profiles_service_type_check;
alter table public.profiles add constraint profiles_service_type_check
  check (service_type in ('siwes', 'swep', 'projects'));

drop view if exists public.student_accounts;
drop table if exists public.service_accounts cascade;

-- Email is owned by Supabase Auth. Account and academic data live in profiles.
alter table public.profiles
  drop column if exists username,
  drop column if exists institution_type,
  drop column if exists role,
  drop column if exists email,
  drop column if exists services,
  drop column if exists settings,
  drop column if exists service_setup;

-- Keep automatic Supabase Auth profile creation compatible with the final columns.
-- FIXED: uses valid PostgreSQL dollar-quoting (`as $$` ... `$$;`) instead of single `$`.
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
    user_id, full_name, avatar_url, institution, department, level, matric_id, updated_at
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

drop table if exists public.email_notifications cascade;

-- AI messages are never persisted to the database when this migration is applied.
drop table if exists public.ai_messages cascade;
drop table if exists public.ai_conversations cascade;

commit;
