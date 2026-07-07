-- Core tenant tables: clients, invoices, payments, routers, activity log,
-- WhatsApp message log — plus the invoice_balances and public_isp_pages views.

create table if not exists public.routers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  model text not null,
  area text not null,
  online boolean not null default true,
  last_sync_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists routers_org_id_idx on public.routers (org_id);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  phone text not null,
  cnic text,
  address text not null,
  city text,
  package_id uuid references public.packages (id) on delete set null,
  speed_mbps integer check (speed_mbps > 0),
  price_paisa bigint check (price_paisa > 0),
  status text not null default 'active' check (status in ('active', 'suspended')),
  router_id uuid references public.routers (id) on delete set null,
  onu text,
  username text,
  password text,
  joined_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists clients_org_id_idx on public.clients (org_id);
create index if not exists clients_router_id_idx on public.clients (router_id);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  amount_paisa bigint not null check (amount_paisa > 0),
  issued_date date not null default current_date,
  due_date date not null,
  created_at timestamptz not null default now()
);

create index if not exists invoices_org_id_idx on public.invoices (org_id);
create index if not exists invoices_client_id_idx on public.invoices (client_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  amount_paisa bigint not null check (amount_paisa > 0),
  method text not null check (method in ('cash', 'jazzcash', 'easypaisa', 'bank_transfer')),
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists payments_org_id_idx on public.payments (org_id);
create index if not exists payments_invoice_id_idx on public.payments (invoice_id);

create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  type text not null check (type in ('paid', 'partial', 'remind', 'suspend', 'new')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists activity_org_id_idx on public.activity (org_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  direction text not null check (direction in ('outbound', 'inbound')),
  body text not null,
  sent_at timestamptz not null default now()
);

create index if not exists messages_org_id_idx on public.messages (org_id);
create index if not exists messages_client_id_idx on public.messages (client_id);

-- ---------------------------------------------------------------------------
-- Row Level Security — every tenant table, no exceptions. Any org member
-- (owner or staff) can read and write rows in their own org.
-- ---------------------------------------------------------------------------

alter table public.routers enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.activity enable row level security;
alter table public.messages enable row level security;

create policy "org members can manage their routers"
on public.routers for all
using (public.is_org_member (org_id))
with check (public.is_org_member (org_id));

create policy "org members can manage their clients"
on public.clients for all
using (public.is_org_member (org_id))
with check (public.is_org_member (org_id));

create policy "org members can manage their invoices"
on public.invoices for all
using (public.is_org_member (org_id))
with check (public.is_org_member (org_id));

create policy "org members can manage their payments"
on public.payments for all
using (public.is_org_member (org_id))
with check (public.is_org_member (org_id));

create policy "org members can manage their activity"
on public.activity for all
using (public.is_org_member (org_id))
with check (public.is_org_member (org_id));

create policy "org members can manage their messages"
on public.messages for all
using (public.is_org_member (org_id))
with check (public.is_org_member (org_id));

-- ---------------------------------------------------------------------------
-- invoice_balances: aggregates payments per invoice. security_invoker means
-- this view runs with the CALLING role's privileges, so the RLS policies on
-- invoices/payments above still apply per caller — without it, a view owned
-- by the migration role (which has BYPASSRLS) would leak every org's invoices.
-- ---------------------------------------------------------------------------

create view public.invoice_balances
with (security_invoker = true) as
select
  i.id as invoice_id,
  i.org_id,
  i.client_id,
  i.amount_paisa,
  coalesce(sum(p.amount_paisa), 0)::bigint as paid_paisa,
  (i.amount_paisa - coalesce(sum(p.amount_paisa), 0))::bigint as balance_paisa,
  i.due_date,
  case
    when coalesce(sum(p.amount_paisa), 0) >= i.amount_paisa then 'paid'
    when coalesce(sum(p.amount_paisa), 0) > 0 then 'partial'
    when (i.amount_paisa - coalesce(sum(p.amount_paisa), 0)) > 0 and i.due_date < current_date then 'overdue'
    else 'unpaid'
  end as status
from public.invoices i
left join public.payments p on p.invoice_id = i.id
group by i.id, i.org_id, i.client_id, i.amount_paisa, i.due_date;

grant select on public.invoice_balances to authenticated;

-- ---------------------------------------------------------------------------
-- public_isp_pages: intentionally public (no security_invoker, so it runs as
-- the view owner and bypasses per-org RLS by design) — a narrow, curated set
-- of non-sensitive columns meant for an unauthenticated status page. Never
-- add client, billing, or contact columns to this view.
-- ---------------------------------------------------------------------------

create view public.public_isp_pages as
select
  o.id as org_id,
  o.slug,
  o.name,
  o.city,
  count(r.id) filter (where r.online) as routers_online,
  count(r.id) as routers_total
from public.organizations o
left join public.routers r on r.org_id = o.id
group by o.id, o.slug, o.name, o.city;

grant select on public.public_isp_pages to anon, authenticated;
