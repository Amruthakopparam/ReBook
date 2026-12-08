-- ReBook: Supabase schema for shared, multi-user deployment.
-- Run in the Supabase SQL Editor. Do this before adding the public anon key to config.js.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  account_type text not null default 'individual' check (account_type in ('individual', 'institution')),
  institution_name text not null default '',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'kn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  author text not null default '' check (char_length(author) <= 160),
  isbn text not null default '' check (char_length(isbn) <= 24),
  category text not null default 'Other',
  language text not null default 'English',
  edition text not null default '',
  book_condition text not null default 'Good' check (book_condition in ('Like new', 'Good', 'Acceptable', 'Heavily used')),
  exchange_type text not null check (exchange_type in ('donate', 'lend', 'exchange')),
  description text not null default '' check (char_length(description) <= 1200),
  cover_url text not null default '',
  handover_note text not null default 'Campus handover',
  status text not null default 'available' check (status in ('available', 'reserved', 'borrowed', 'transferred', 'completed', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.book_requests (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('donate', 'lend', 'exchange')),
  offered_book_title text not null default '',
  message text not null default '' check (char_length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'issued', 'return_requested', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check (owner_id <> requester_id),
  check (request_type <> 'exchange' or char_length(offered_book_title) > 0)
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  author text not null default '' check (char_length(author) <= 160),
  category text not null default '',
  notes text not null default '' check (char_length(notes) <= 500),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists books_status_created_idx on public.books(status, created_at desc);
create index if not exists books_owner_idx on public.books(owner_id);
create index if not exists requests_owner_created_idx on public.book_requests(owner_id, created_at desc);
create index if not exists requests_requester_created_idx on public.book_requests(requester_id, created_at desc);
create index if not exists wishlists_active_created_idx on public.wishlists(is_active, created_at desc);
create unique index if not exists one_active_request_per_user_book
  on public.book_requests(book_id, requester_id)
  where status in ('pending', 'accepted', 'issued', 'return_requested');

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, account_type, institution_name, preferred_language)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data->>'account_type' = 'institution' then 'institution' else 'individual' end,
    coalesce(new.raw_user_meta_data->>'institution_name', ''),
    case when new.raw_user_meta_data->>'preferred_language' = 'kn' then 'kn' else 'en' end
  ) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_rebook on auth.users;
create trigger on_auth_user_created_rebook after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.book_requests enable row level security;
alter table public.wishlists enable row level security;

-- Explicit table grants: authenticated users can discover books and public profiles,
-- while circulation transitions remain RPC-only.
grant usage on schema public to authenticated;
revoke all on public.profiles, public.books, public.book_requests, public.wishlists from anon;
revoke all on public.profiles, public.books, public.book_requests, public.wishlists from authenticated;
grant select on public.profiles, public.books, public.book_requests, public.wishlists to authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.wishlists to authenticated;

drop policy if exists "Authenticated users can read public profiles" on public.profiles;
create policy "Authenticated users can read public profiles" on public.profiles for select to authenticated using (true);
drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Authenticated users can discover books" on public.books;
create policy "Authenticated users can discover books" on public.books for select to authenticated using (true);
drop policy if exists "Users can create their own listings" on public.books;
create policy "Users can create their own listings" on public.books for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "Owners can update their own listings" on public.books;
create policy "Owners can update their own listings" on public.books for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owners can remove inactive listings" on public.books;
create policy "Owners can remove inactive listings" on public.books for delete to authenticated using (owner_id = auth.uid() and status not in ('reserved', 'borrowed'));

-- Clients may edit descriptive columns, but cannot directly change ownership or circulation status.
revoke insert, update, delete on public.books from anon, authenticated;
grant insert (owner_id, title, author, isbn, category, language, edition, book_condition, exchange_type, description, cover_url, handover_note)
  on public.books to authenticated;
grant update (title, author, isbn, category, language, edition, book_condition, exchange_type, description, cover_url, handover_note)
  on public.books to authenticated;

drop policy if exists "Users can see requests they participate in" on public.book_requests;
create policy "Users can see requests they participate in" on public.book_requests for select to authenticated using (owner_id = auth.uid() or requester_id = auth.uid());
-- Requests can only be created and changed through the transaction-safe RPC functions below.

drop policy if exists "Authenticated users can see active wishlists" on public.wishlists;
create policy "Authenticated users can see active wishlists" on public.wishlists for select to authenticated using (is_active = true or user_id = auth.uid());
drop policy if exists "Users can create their own wishlist entries" on public.wishlists;
create policy "Users can create their own wishlist entries" on public.wishlists for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can update their own wishlist entries" on public.wishlists;
create policy "Users can update their own wishlist entries" on public.wishlists for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Users can delete their own wishlist entries" on public.wishlists;
create policy "Users can delete their own wishlist entries" on public.wishlists for delete to authenticated using (user_id = auth.uid());

create or replace function public.create_book_request(p_book_id uuid, p_message text default '', p_offered_book_title text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_book public.books%rowtype; v_id uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into v_book from public.books where id = p_book_id for update;
  if not found then raise exception 'This book listing no longer exists.'; end if;
  if v_book.owner_id = auth.uid() then raise exception 'You cannot request your own listing.'; end if;
  if v_book.status <> 'available' then raise exception 'This book is no longer available.'; end if;
  if v_book.exchange_type = 'exchange' and length(trim(coalesce(p_offered_book_title, ''))) = 0 then
    raise exception 'Please specify the book you are offering in exchange.';
  end if;
  insert into public.book_requests (book_id, owner_id, requester_id, request_type, offered_book_title, message)
  values (v_book.id, v_book.owner_id, auth.uid(), v_book.exchange_type, coalesce(p_offered_book_title, ''), left(coalesce(p_message, ''), 1000))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.respond_to_book_request(p_request_id uuid, p_accept boolean)
returns text language plpgsql security definer set search_path = public as $$
declare v_req public.book_requests%rowtype; v_book public.books%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into v_req from public.book_requests where id = p_request_id for update;
  if not found or v_req.owner_id <> auth.uid() then raise exception 'Only the listing owner can respond.'; end if;
  if v_req.status <> 'pending' then raise exception 'This request has already been handled.'; end if;
  if p_accept then
    select * into v_book from public.books where id = v_req.book_id for update;
    if not found or v_book.status <> 'available' then raise exception 'This book is no longer available.'; end if;
    update public.books set status = 'reserved', updated_at = now() where id = v_req.book_id;
    update public.book_requests set status = 'accepted', updated_at = now() where id = p_request_id;
    return 'accepted';
  else
    update public.book_requests set status = 'rejected', updated_at = now() where id = p_request_id;
    return 'rejected';
  end if;
end;
$$;

create or replace function public.mark_book_handed_over(p_request_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_req public.book_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into v_req from public.book_requests where id = p_request_id for update;
  if not found or v_req.owner_id <> auth.uid() then raise exception 'Only the listing owner can confirm handover.'; end if;
  if v_req.status <> 'accepted' then raise exception 'This request is not awaiting handover.'; end if;
  if v_req.request_type = 'lend' then
    update public.book_requests set status = 'issued', updated_at = now() where id = p_request_id;
    update public.books set status = 'borrowed', updated_at = now() where id = v_req.book_id;
    return 'issued';
  else
    update public.book_requests set status = 'completed', completed_at = now(), updated_at = now() where id = p_request_id;
    update public.books set status = 'transferred', updated_at = now() where id = v_req.book_id;
    return 'completed';
  end if;
end;
$$;

create or replace function public.request_book_return(p_request_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_req public.book_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into v_req from public.book_requests where id = p_request_id for update;
  if not found or v_req.requester_id <> auth.uid() then raise exception 'Only the borrower can request a return.'; end if;
  if v_req.request_type <> 'lend' or v_req.status <> 'issued' then raise exception 'This loan cannot be returned in its current state.'; end if;
  update public.book_requests set status = 'return_requested', updated_at = now() where id = p_request_id;
  return 'return_requested';
end;
$$;

create or replace function public.confirm_book_return(p_request_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_req public.book_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into v_req from public.book_requests where id = p_request_id for update;
  if not found or v_req.owner_id <> auth.uid() then raise exception 'Only the listing owner can confirm the return.'; end if;
  if v_req.request_type <> 'lend' or v_req.status <> 'return_requested' then raise exception 'This book is not awaiting return confirmation.'; end if;
  update public.book_requests set status = 'completed', completed_at = now(), updated_at = now() where id = p_request_id;
  update public.books set status = 'available', updated_at = now() where id = v_req.book_id;
  return 'completed';
end;
$$;

create or replace function public.withdraw_book_listing(p_book_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_book public.books%rowtype;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select * into v_book from public.books where id = p_book_id for update;
  if not found or v_book.owner_id <> auth.uid() then raise exception 'Only the listing owner can withdraw this book.'; end if;
  if v_book.status in ('reserved', 'borrowed') then raise exception 'This book has an active transaction and cannot be withdrawn.'; end if;
  update public.books set status = 'withdrawn', updated_at = now() where id = p_book_id;
  return 'withdrawn';
end;
$$;

revoke all on function public.withdraw_book_listing(uuid) from public;
grant execute on function public.withdraw_book_listing(uuid) to authenticated;

revoke all on function public.create_book_request(uuid, text, text) from public;
revoke all on function public.respond_to_book_request(uuid, boolean) from public;
revoke all on function public.mark_book_handed_over(uuid) from public;
revoke all on function public.request_book_return(uuid) from public;
revoke all on function public.confirm_book_return(uuid) from public;
grant execute on function public.create_book_request(uuid, text, text) to authenticated;
grant execute on function public.respond_to_book_request(uuid, boolean) to authenticated;
grant execute on function public.mark_book_handed_over(uuid) to authenticated;
grant execute on function public.request_book_return(uuid) to authenticated;
grant execute on function public.confirm_book_return(uuid) to authenticated;

-- Keep profile data lean: no personal home addresses or phone numbers are required.
