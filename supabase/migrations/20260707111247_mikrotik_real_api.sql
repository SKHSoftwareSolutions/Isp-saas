-- Real RouterOS v7 REST API credentials, per router. Password encrypted at
-- rest with the same AES-256-GCM scheme as PPPoE passwords and WhatsApp
-- tokens (src/lib/crypto.ts / supabase/functions/_shared/crypto.ts).
-- allow_self_signed_cert defaults true because MikroTik routers ship with a
-- self-signed cert on www-ssl out of the box — most ISP owners won't have
-- replaced it with a real one. See docs/connect-mikrotik.md.

alter table public.routers
  add column api_username text,
  add column api_password_encrypted text,
  add column allow_self_signed_cert boolean not null default true;

-- ---------------------------------------------------------------------------
-- pending_router_actions: when a suspend/reconnect can't reach the router
-- (offline, wrong credentials, etc.), the action is queued here instead of
-- silently failing. router-health retries unresolved rows every 15 minutes
-- once the router is reachable again; the UI shows a "pending on router"
-- badge for the affected client in the meantime.
-- ---------------------------------------------------------------------------

create table public.pending_router_actions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  router_id uuid not null references public.routers (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  username text not null,
  action text not null check (action in ('disable', 'enable')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  last_error text
);

create index pending_router_actions_org_id_idx on public.pending_router_actions (org_id);
create index pending_router_actions_unresolved_idx on public.pending_router_actions (router_id) where resolved_at is null;

alter table public.pending_router_actions enable row level security;

create policy "org members can view their pending router actions"
on public.pending_router_actions for select
using (public.is_org_member (org_id));

create policy "org members can queue a pending router action"
on public.pending_router_actions for insert
with check (public.is_org_member (org_id));

-- No update/delete policy for authenticated — only router-health (service-role) resolves these.
