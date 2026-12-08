-- ReBook 2.0 admin controls foundation.
-- Run after supabase/schema.sql. Review and test in a non-production Supabase project first.
create table if not exists public.rebook_settings (
  singleton boolean primary key default true check (singleton),
  site_mode text not null default 'public' check (site_mode in ('public','restricted')),
  public_can_browse boolean not null default true,
  public_can_read boolean not null default true,
  registration_enabled boolean not null default true,
  book_submissions_enabled boolean not null default true,
  borrowing_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.rebook_settings(singleton) values (true) on conflict (singleton) do nothing;
alter table public.rebook_settings enable row level security;
revoke all on public.rebook_settings from anon, authenticated;

create table if not exists public.rebook_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  granted_by uuid references auth.users(id)
);
alter table public.rebook_admins enable row level security;
revoke all on public.rebook_admins from anon, authenticated;

create or replace function public.is_rebook_admin()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.rebook_admins where user_id = auth.uid());
$$;
revoke all on function public.is_rebook_admin() from public;
grant execute on function public.is_rebook_admin() to authenticated;

create or replace function public.get_rebook_settings()
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'site_mode', site_mode,
    'public_can_browse', public_can_browse,
    'public_can_read', public_can_read,
    'registration_enabled', registration_enabled,
    'book_submissions_enabled', book_submissions_enabled,
    'borrowing_enabled', borrowing_enabled,
    'updated_at', updated_at
  ) from public.rebook_settings where singleton = true;
$$;
revoke all on function public.get_rebook_settings() from public;
grant execute on function public.get_rebook_settings() to anon, authenticated;

create or replace function public.update_rebook_settings(
  p_site_mode text,
  p_public_can_browse boolean,
  p_public_can_read boolean,
  p_registration_enabled boolean,
  p_book_submissions_enabled boolean,
  p_borrowing_enabled boolean
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_rebook_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_site_mode not in ('public','restricted') then raise exception 'Invalid site mode.'; end if;
  update public.rebook_settings set
    site_mode = p_site_mode,
    public_can_browse = p_public_can_browse,
    public_can_read = p_public_can_read,
    registration_enabled = p_registration_enabled,
    book_submissions_enabled = p_book_submissions_enabled,
    borrowing_enabled = p_borrowing_enabled,
    updated_at = now(), updated_by = auth.uid()
  where singleton = true;
  return public.get_rebook_settings();
end;
$$;
revoke all on function public.update_rebook_settings(text,boolean,boolean,boolean,boolean,boolean) from public;
grant execute on function public.update_rebook_settings(text,boolean,boolean,boolean,boolean,boolean) to authenticated;

-- Enforce key switches in the database, not only in the browser.
drop policy if exists "Users can create their own listings" on public.books;
create policy "Users can create their own listings" on public.books for insert to authenticated
with check (owner_id = auth.uid() and public.is_rebook_admin() or
  (owner_id = auth.uid() and exists(select 1 from public.rebook_settings s where s.singleton and s.site_mode = 'public' and s.book_submissions_enabled)));

-- The registration switch is also checked by the frontend before sign-up.
-- Supabase Auth sign-up itself must additionally be disabled in the Auth dashboard when registration is closed.

create or replace function public.create_book_request(p_book_id uuid, p_message text default '', p_offered_book_title text default '')
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_book public.books%rowtype; v_id uuid; v_allowed boolean;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select (site_mode = 'public' and borrowing_enabled) into v_allowed from public.rebook_settings where singleton = true;
  if not coalesce(v_allowed,false) and not public.is_rebook_admin() then raise exception 'Borrowing and exchange requests are currently disabled.'; end if;
  select * into v_book from public.books where id = p_book_id for update;
  if not found then raise exception 'This book listing no longer exists.'; end if;
  if v_book.owner_id = auth.uid() then raise exception 'You cannot request your own listing.'; end if;
  if v_book.status <> 'available' then raise exception 'This book is no longer available.'; end if;
  if v_book.exchange_type = 'exchange' and length(trim(coalesce(p_offered_book_title,''))) = 0 then raise exception 'Please specify the book you are offering in exchange.'; end if;
  insert into public.book_requests(book_id, owner_id, requester_id, request_type, offered_book_title, message)
  values(v_book.id, v_book.owner_id, auth.uid(), v_book.exchange_type, coalesce(p_offered_book_title,''), left(coalesce(p_message,''),1000)) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_book_request(uuid,text,text) from public;
grant execute on function public.create_book_request(uuid,text,text) to authenticated;

-- IMPORTANT: bootstrap the first admin manually in SQL Editor after a user registers:
-- insert into public.rebook_admins(user_id) select id from auth.users where email = 'YOUR-ADMIN-EMAIL';
-- Never expose or ship a service_role key in the frontend.
