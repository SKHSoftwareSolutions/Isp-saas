-- Organizations, membership, and default packages for multi-tenant Rabta.

create extension if not exists "pgcrypto";

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  city text not null,
  phone text not null,
  trial_ends_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.org_members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index if not exists org_members_org_id_idx on public.org_members (org_id);
create index if not exists org_members_user_id_idx on public.org_members (user_id);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  speed_mbps integer not null check (speed_mbps > 0),
  price_paisa bigint not null check (price_paisa > 0),
  created_at timestamptz not null default now()
);

create index if not exists packages_org_id_idx on public.packages (org_id);

-- ---------------------------------------------------------------------------
-- RLS helpers (security definer so policies can consult org_members without
-- recursing back into org_members' own RLS check)
-- ---------------------------------------------------------------------------

create or replace function public.is_org_member(check_org_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.org_members m
    where m.org_id = check_org_id and m.user_id = auth.uid()
  );
$$;

grant execute on function public.is_org_member (uuid) to authenticated;

create or replace function public.current_org_role(check_org_id uuid)
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from public.org_members
  where org_id = check_org_id and user_id = auth.uid()
  limit 1;
$$;

grant execute on function public.current_org_role (uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — enabled on every tenant table, no exceptions.
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.packages enable row level security;

create policy "org members can read their organization"
on public.organizations for select
using (public.is_org_member (id));

create policy "owners can update their organization"
on public.organizations for update
using (public.current_org_role (id) = 'owner')
with check (public.current_org_role (id) = 'owner');

create policy "org members can read their membership rows"
on public.org_members for select
using (public.is_org_member (org_id));

create policy "org members can read their packages"
on public.packages for select
using (public.is_org_member (org_id));

create policy "owners can manage their packages"
on public.packages for all
using (public.current_org_role (org_id) = 'owner')
with check (public.current_org_role (org_id) = 'owner');

-- Deliberately no insert policy on organizations or org_members: a brand new
-- user isn't a member of anything yet, so no RLS policy could ever let them
-- create their own membership row. Organization signup instead goes through
-- create_organization() below, a SECURITY DEFINER function owned by the
-- migration role (which bypasses RLS), so the insert + membership + seed
-- packages happen atomically without needing a client-writable policy.

-- ---------------------------------------------------------------------------
-- Organization signup
-- ---------------------------------------------------------------------------

create or replace function public.create_organization(p_name text, p_city text, p_phone text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
  v_base_slug text;
  v_slug text;
  v_suffix int := 1;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if exists (select 1 from public.org_members where user_id = auth.uid()) then
    raise exception 'User already belongs to an organization';
  end if;

  v_base_slug := trim(both '-' from regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g'));
  if v_base_slug = '' then
    v_base_slug := 'isp';
  end if;
  v_slug := v_base_slug;

  while exists (select 1 from public.organizations where slug = v_slug) loop
    v_suffix := v_suffix + 1;
    v_slug := v_base_slug || '-' || v_suffix;
  end loop;

  insert into public.organizations (name, slug, city, phone, trial_ends_at)
  values (p_name, v_slug, p_city, p_phone, now() + interval '14 days')
  returning id into v_org_id;

  insert into public.org_members (org_id, user_id, role)
  values (v_org_id, auth.uid(), 'owner');

  insert into public.packages (org_id, name, speed_mbps, price_paisa)
  values
    (v_org_id, '10 Mbps Basic', 10, 150000),
    (v_org_id, '20 Mbps Home', 20, 250000),
    (v_org_id, '50 Mbps Business', 50, 500000);

  return v_org_id;
end;
$$;

grant execute on function public.create_organization (text, text, text) to authenticated;
