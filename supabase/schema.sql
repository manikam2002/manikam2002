-- Maniks View Links - Supabase Database Schema & Security Policies
--
-- SETUP STEPS:
-- 1. Create a Supabase project (free tier).
-- 2. Disable public signups:
--    Authentication -> Sign In / Providers -> Email -> Turn OFF "Allow new users to sign up"
--    (or Authentication -> Providers -> Email -> disable Signups / Confirm email as needed).
-- 3. Create your single admin account:
--    Authentication -> Users -> Add user -> Create new user (with email & strong password, Auto Confirm User ON).
-- 4. Copy your admin user's "User UID" (UUID).
-- 5. Replace ALL occurrences of 00000000-0000-0000-0000-000000000000 below with your real User UID.
-- 6. Run this entire script in: Supabase Dashboard -> SQL Editor -> New query -> Run.

-- Ensure pgcrypto is available for gen_random_uuid() (enabled by default in Supabase).
create extension if not exists pgcrypto;

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint links_title_length check (char_length(trim(title)) between 1 and 200),
  constraint links_url_length check (char_length(trim(url)) between 1 and 2048),
  constraint links_url_http_only check (url ~* '^https?://[^[:space:]/]+([^[:space:]]*)$')
);

-- Fast index matching the public display order (lower sort_order first, then newest first).
create index if not exists links_sort_order_created_at_idx
  on public.links (sort_order asc, created_at desc);

-- Automatically maintain updated_at on every update.
create or replace function public.set_links_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists trg_links_set_updated_at on public.links;
create trigger trg_links_set_updated_at
  before update on public.links
  for each row
  execute function public.set_links_updated_at();

-- Explicit table grants (defense in depth alongside RLS).
revoke all on table public.links from anon;
revoke all on table public.links from authenticated;
grant select on table public.links to anon, authenticated;
grant insert, update, delete on table public.links to authenticated;

-- Enable Row Level Security (RLS).
alter table public.links enable row level security;

-- Drop existing policies so this script can be safely re-run.
drop policy if exists "Public can read links" on public.links;
drop policy if exists "Admin can insert links" on public.links;
drop policy if exists "Admin can update links" on public.links;
drop policy if exists "Admin can delete links" on public.links;

-- Anyone (logged out or logged in) can view links.
create policy "Public can read links"
  on public.links
  for select
  using (true);

-- IMPORTANT: Replace 00000000-0000-0000-0000-000000000000 with your admin User UID.
-- By default this fails closed so nobody can write until you set your real UUID.
create policy "Admin can insert links"
  on public.links
  for insert
  to authenticated
  with check ((select auth.uid()) = '00000000-0000-0000-0000-000000000000'::uuid);

create policy "Admin can update links"
  on public.links
  for update
  to authenticated
  using ((select auth.uid()) = '00000000-0000-0000-0000-000000000000'::uuid)
  with check ((select auth.uid()) = '00000000-0000-0000-0000-000000000000'::uuid);

create policy "Admin can delete links"
  on public.links
  for delete
  to authenticated
  using ((select auth.uid()) = '00000000-0000-0000-0000-000000000000'::uuid);

-- Enable Supabase Realtime so open public tabs update automatically on any change.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'links'
     )
  then
    alter publication supabase_realtime add table public.links;
  end if;
end $$;
