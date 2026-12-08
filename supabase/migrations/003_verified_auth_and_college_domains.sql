-- ReBook verified authentication and college-domain verification.
-- Run after schema.sql and 002_admin_controls.sql in Supabase SQL Editor.

alter table public.profiles
  add column if not exists role text not null default 'member' check (role in ('member','admin')),
  add column if not exists college_domain text not null default '',
  add column if not exists college_verified boolean not null default false,
  add column if not exists college_verified_at timestamptz;

create table if not exists public.approved_college_domains (
  domain text primary key check (domain = lower(domain) and position('@' in domain) = 0 and position('.' in domain) > 1),
  institution_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);
alter table public.approved_college_domains enable row level security;
revoke all on public.approved_college_domains from anon, authenticated;
grant select, insert, update, delete on public.approved_college_domains to authenticated;
create policy "Members can read active approved domains" on public.approved_college_domains
  for select to authenticated using (is_active = true);

-- Prevent users from granting themselves admin or college-verified status.
revoke insert, update on public.profiles from authenticated;
grant insert (id, display_name, account_type, institution_name, preferred_language) on public.profiles to authenticated;
grant update (display_name, account_type, institution_name, preferred_language, college_domain) on public.profiles to authenticated;

create or replace function public.verify_my_college_domain()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text;
  v_domain text;
  v_institution text;
  v_confirmed_at timestamptz;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  v_email := lower(coalesce(auth.jwt()->>'email',''));
  select email_confirmed_at into v_confirmed_at from auth.users where id = auth.uid();
  if v_confirmed_at is null then
    raise exception 'Verify your email address before verifying your college domain.';
  end if;
  if position('@' in v_email) = 0 then raise exception 'Your account does not have a valid email address.'; end if;
  v_domain := split_part(v_email, '@', 2);
  select institution_name into v_institution from public.approved_college_domains
    where domain = v_domain and is_active = true;
  if v_institution is null then
    update public.profiles set college_domain = v_domain, college_verified = false, college_verified_at = null where id = auth.uid();
    return jsonb_build_object('verified', false, 'message', 'This email domain is not currently approved. Contact ReBook administration.');
  end if;
  update public.profiles set college_domain = v_domain, college_verified = true,
    college_verified_at = now(), account_type = 'institution', institution_name = v_institution
    where id = auth.uid();
  return jsonb_build_object('verified', true, 'institution', v_institution, 'domain', v_domain);
end;
$$;
revoke all on function public.verify_my_college_domain() from public, anon;
grant execute on function public.verify_my_college_domain() to authenticated;

-- Admins can manage the approved domain allowlist. Admin role itself is assigned
-- only by a trusted operator in the SQL Editor, never by a browser client.
create policy "Admins manage approved college domains" on public.approved_college_domains
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Helper: after creating an account and confirming its email, replace the email below
-- with the exact administrator email and run this statement from the Supabase SQL Editor:
-- update public.profiles p set role = 'admin'
-- from auth.users u where p.id = u.id and lower(u.email) = lower('admin@example.com');
-- Add a verified institution domain from SQL Editor, for example:
-- insert into public.approved_college_domains(domain,institution_name)
-- values ('example.edu','Example College') on conflict (domain) do update
-- set institution_name=excluded.institution_name, is_active=true;
