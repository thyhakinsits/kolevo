-- KOLEVO student profile cleanup.
-- Keep shared identity/academic fields in profiles and service-specific setup in service_accounts.profile_data.
begin;

-- Keep only service-specific setup and preferences in service_accounts.
-- Shared student identity/academic fields live in public.profiles.
update public.service_accounts
set profile_data = coalesce(profile_data, '{}'::jsonb)
  - 'email' - 'full_name' - 'avatar_url' - 'institution' - 'department'
  - 'level' - 'matric_id' - 'username' - 'institution_type' - 'role' - 'services' - 'created_at' - 'updated_at',
  updated_at = now();

-- Keep the auth trigger working with the reduced profiles table.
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

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

alter table public.profiles
  drop column if exists email,
  drop column if exists username,
  drop column if exists role,
  drop column if exists institution_type,
  drop column if exists services,
  drop column if exists service_setup,
  drop column if exists settings;

-- A single, readable row per student service account for the Supabase Table Editor.
create or replace view public.student_accounts
with (security_invoker = true)
as
select
  p.user_id,
  p.full_name as student_name,
  p.avatar_url,
  p.matric_id,
  p.institution,
  p.department,
  p.level,
  sa.service as service_type,
  coalesce(sa.profile_data, '{}'::jsonb) as service_details,
  p.created_at,
  p.updated_at
from public.profiles p
left join public.service_accounts sa on sa.user_id = p.user_id;

revoke all on public.student_accounts from anon;
revoke all on public.student_accounts from public;
grant select on public.student_accounts to authenticated;

commit;
