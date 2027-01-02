-- Non-destructive migration: Legacy Clerk profiles -> Supabase Auth profiles
-- Safe to run multiple times (idempotent). Does NOT drop tables or delete records.
--
-- What this migration does:
--   1. Preserves every existing row in public.profiles and all academic/service/settings columns.
--   2. If the legacy table uses clerk_user_id as its PRIMARY KEY, adds a UUID `id` primary key
--      and makes `clerk_user_id` nullable so new Supabase Auth sign-ups work seamlessly while
--      keeping legacy records untouched for email-verified account linking.
--   3. Adds `user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE` (NULL allowed
--      for legacy unlinked rows; PostgreSQL UNIQUE permits multiple NULLs).
--   4. Updates RLS policies from Clerk JWT `sub` claim to Supabase Auth `auth.uid()`.
--   5. Adds an `auth.users` insert trigger that links unlinked legacy profiles by verified email
--      or creates a new student profile row safely.

begin;

create extension if not exists pgcrypto;

-- 1. If public.profiles exists with legacy clerk_user_id PK, promote a surrogate UUID PK non-destructively.
do $$
declare
  has_profiles boolean;
  has_user_id boolean;
  has_clerk_col boolean;
  has_id_col boolean;
  pk_name text;
  pk_uses_clerk boolean := false;
begin
  select exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'profiles'
  ) into has_profiles;

  if not has_profiles then
    raise notice 'public.profiles does not exist yet — run supabase/schema.sql instead.';
    return;
  end if;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'user_id'
  ) into has_user_id;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'clerk_user_id'
  ) into has_clerk_col;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'id'
  ) into has_id_col;

  if has_clerk_col then
    select c.conname,
           exists (
             select 1
             from unnest(c.conkey) as k(attnum)
             join information_schema.columns col
               on col.table_schema = 'public'
              and col.table_name = 'profiles'
              and col.ordinal_position = k.attnum
             where col.column_name = 'clerk_user_id'
           )
      into pk_name, pk_uses_clerk
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'profiles'
      and c.contype = 'p'
    limit 1;

    if pk_uses_clerk then
      if not has_id_col then
        alter table public.profiles add column id uuid default gen_random_uuid();
      end if;
      update public.profiles set id = gen_random_uuid() where id is null;
      alter table public.profiles alter column id set not null;
      execute format('alter table public.profiles drop constraint %I', pk_name);
      alter table public.profiles add primary key (id);
      alter table public.profiles alter column clerk_user_id drop not null;
      create unique index if not exists profiles_clerk_user_id_legacy_key
        on public.profiles (clerk_user_id)
        where clerk_user_id is not null;
    end if;
  end if;

  if not has_user_id then
    alter table public.profiles
      add column user_id uuid references auth.users (id) on delete cascade;
  end if;
end;
$$;

-- 2. Ensure a non-partial UNIQUE constraint on user_id (required for ON CONFLICT (user_id)).
--    Allows multiple NULL values for legacy unlinked rows while enforcing 1:1 with auth.users.
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'profiles'
      and c.conname = 'profiles_user_id_key'
  ) then
    alter table public.profiles
      add constraint profiles_user_id_key unique (user_id);
  end if;
end;
$$;

-- 3. Helpful index for verified email matching of legacy unlinked rows (optional / fast lookup).
create index if not exists profiles_lower_email_unlinked_idx
  on public.profiles (lower(email))
  where user_id is null and email is not null;

-- 4. Enforce RLS strictly with Supabase Auth (auth.uid()).
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on public.profiles from anon;
revoke all on public.profiles from public;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'student'
  );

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

-- 5. Automatically link or create a student profile when a Supabase Auth user signs up.
--    Links ONLY when the new auth user's email is confirmed AND an unlinked row matches.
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
  linked_count integer := 0;
begin
  if new.email_confirmed_at is not null and new.email is not null then
    update public.profiles
       set user_id = new.id,
           avatar_url = coalesce(avatar_url, derived_avatar),
           updated_at = now()
     where user_id is null
       and lower(email) = lower(new.email);
    get diagnostics linked_count = row_count;
    if linked_count > 0 then
      return new;
    end if;
  end if;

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

commit;
