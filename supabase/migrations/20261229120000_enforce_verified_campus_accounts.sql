-- CampusConnect email-verification enforcement.
-- Keep pending Auth users and all existing related data intact. Unverified profiles
-- are hidden; they are not deleted. Verified users retain their existing records.

begin;

-- SECURITY DEFINER helper avoids granting authenticated users access to auth.users.
create or replace function public.is_campus_email_verified(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $
  select exists (
    select 1
    from auth.users as campus_user
    where campus_user.id = target_user_id
      and campus_user.email_confirmed_at is not null
  );
$;

revoke all on function public.is_campus_email_verified(uuid) from public, anon;
grant execute on function public.is_campus_email_verified(uuid) to authenticated;

-- A role is only considered active when the matching Supabase Auth user has
-- completed email verification.
create or replace function public.current_campus_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select profile.role
  from public.profiles as profile
  join auth.users as campus_user
    on campus_user.id = profile.id
  where profile.id = (select auth.uid())
    and campus_user.email_confirmed_at is not null
  limit 1;
$$;

revoke all on function public.current_campus_role() from public, anon;
grant execute on function public.current_campus_role() to authenticated;

-- Provision profiles only for confirmed Auth users. The same function is
-- called by both the insert trigger (already-confirmed providers) and the
-- confirmation-update trigger.
create or replace function public.handle_new_campus_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    department,
    graduation_year
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    'Student',
    coalesce(nullif(new.raw_user_meta_data ->> 'department', ''), 'ECE'),
    coalesce(nullif(new.raw_user_meta_data ->> 'graduation_year', ''), '2027')
  )
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

-- Replace the signup trigger and add a trigger for the transition from
-- unconfirmed to confirmed. Existing verified profile rows are not overwritten.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_campus_user();

drop trigger if exists on_auth_user_email_confirmed on auth.users;
create trigger on_auth_user_email_confirmed
after update of email_confirmed_at on auth.users
for each row
when (
  old.email_confirmed_at is null
  and new.email_confirmed_at is not null
)
execute function public.handle_new_campus_user();

-- Restrict direct profile reads to verified Auth users. Staff directory access
-- continues to work for verified Faculty / Placement Cell accounts.
drop policy if exists "Campus profile directory access" on public.profiles;
drop policy if exists "Users can read their profile" on public.profiles;

create policy "Verified campus profile access"
on public.profiles
for select
to authenticated
using (
  (select public.is_campus_email_verified(profiles.id))
  and (
    (select auth.uid()) = id
    or (select public.current_campus_role()) in ('Faculty', 'Placement Cell', 'Main Admin')
  )
);

-- The network RPC is SECURITY DEFINER, so it must explicitly enforce
-- verification for both the requesting user and every returned profile.
create or replace function public.list_campus_network_profiles()
returns table(
  id uuid,
  full_name text,
  campus_uid text,
  department text,
  graduation_year text,
  role text,
  avatar_url text,
  bio text,
  skills text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    coalesce(p.full_name, ''),
    coalesce(p.campus_uid, ''),
    coalesce(p.department, ''),
    coalesce(p.graduation_year::text, ''),
    coalesce(p.role::text, ''),
    p.avatar_url,
    coalesce(p.bio, ''),
    coalesce(p.skills, '')
  from public.profiles as p
  join auth.users as target_user
    on target_user.id = p.id
  join auth.users as requesting_user
    on requesting_user.id = (select auth.uid())
  where
    requesting_user.email_confirmed_at is not null
    and target_user.email_confirmed_at is not null
    and p.id <> (select auth.uid())
    and coalesce(p.account_status, '') = 'Active'
    and coalesce(p.profile_visibility, '') = 'campus'
  order by
    case when coalesce(p.full_name, '') = '' then 1 else 0 end,
    p.full_name asc
  limit 100;
$$;

revoke execute on function public.list_campus_network_profiles()
from public, anon;
grant execute on function public.list_campus_network_profiles()
to authenticated;

notify pgrst, 'reload schema';

commit;
