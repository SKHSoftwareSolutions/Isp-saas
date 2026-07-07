-- Org settings, client plan/PPPoE/archive columns, invoice/payment numbering,
-- router connection fields, message status, storage bucket for org logos, and
-- the transactional Postgres functions that back client creation, monthly
-- invoice generation, and payment recording.

-- ---------------------------------------------------------------------------
-- organizations: settings + per-org sequential counters
-- ---------------------------------------------------------------------------

alter table public.organizations
  add column logo_url text,
  add column whatsapp_sender_name text,
  add column whatsapp_number text,
  add column default_due_day integer not null default 5 check (default_due_day between 1 and 28),
  add column auto_suspend_after_days integer check (auto_suspend_after_days is null or auto_suspend_after_days > 0),
  add column send_payment_thankyou boolean not null default false,
  add column auto_reconnect_on_payment boolean not null default true,
  add column next_invoice_number integer not null default 1,
  add column next_receipt_number integer not null default 1;

-- ---------------------------------------------------------------------------
-- clients: PPPoE password is now stored encrypted (see src/lib/crypto.ts),
-- plus billing day and soft-archival.
-- ---------------------------------------------------------------------------

alter table public.clients rename column password to pppoe_password_encrypted;

alter table public.clients
  add column billing_day integer check (billing_day between 1 and 28),
  add column archived_at timestamptz;

alter table public.clients
  add constraint clients_plan_source_check check (
    (package_id is not null and speed_mbps is null and price_paisa is null)
    or (package_id is null and speed_mbps is not null and price_paisa is not null)
  );

create index if not exists clients_archived_at_idx on public.clients (archived_at);

-- ---------------------------------------------------------------------------
-- invoices: billing period + per-org sequential invoice numbering. The unique
-- constraint on (client_id, period_year, period_month) is what makes
-- generate_monthly_invoices() idempotent — re-running it for a period that's
-- already billed just finds nothing left to do.
-- ---------------------------------------------------------------------------

alter table public.invoices
  add column period_year integer,
  add column period_month integer check (period_month between 1 and 12),
  add column invoice_number integer;

alter table public.invoices
  add constraint invoices_client_period_unique unique (client_id, period_year, period_month),
  add constraint invoices_org_number_unique unique (org_id, invoice_number);

-- ---------------------------------------------------------------------------
-- payments: per-org sequential receipt numbering.
-- ---------------------------------------------------------------------------

alter table public.payments
  add column receipt_number integer;

alter table public.payments
  add constraint payments_org_receipt_unique unique (org_id, receipt_number);

-- ---------------------------------------------------------------------------
-- messages: delivery status, so the WhatsApp-bubble UI can map status -> ✓✓.
-- ---------------------------------------------------------------------------

alter table public.messages
  add column status text not null default 'queued' check (status in ('queued', 'sent', 'delivered', 'read', 'failed'));

-- ---------------------------------------------------------------------------
-- routers: connection details for the (mock, for now) MikroTik client.
-- ---------------------------------------------------------------------------

alter table public.routers
  add column host text,
  add column api_port integer check (api_port between 1 and 65535);

-- ---------------------------------------------------------------------------
-- create_client_with_invoice: one transaction for "add client" — inserts the
-- client row and its first invoice together. SECURITY DEFINER only to let a
-- staff member (not just the owner) bump organizations.next_invoice_number,
-- which is otherwise owner-only to update; the is_org_member check below is
-- what keeps this from being a cross-tenant hole.
-- ---------------------------------------------------------------------------

create or replace function public.create_client_with_invoice(
  p_org_id uuid,
  p_name text,
  p_phone text,
  p_cnic text,
  p_address text,
  p_city text,
  p_package_id uuid,
  p_speed_mbps integer,
  p_price_paisa bigint,
  p_router_id uuid,
  p_onu text,
  p_username text,
  p_password_encrypted text,
  p_billing_day integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client_id uuid;
  v_amount_paisa bigint;
  v_due_date date;
  v_billing_day integer;
  v_invoice_number integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'Not a member of this organization';
  end if;

  if p_package_id is not null then
    select price_paisa into v_amount_paisa
    from public.packages
    where id = p_package_id and org_id = p_org_id;

    if v_amount_paisa is null then
      raise exception 'Package not found in this organization';
    end if;
  else
    v_amount_paisa := p_price_paisa;
  end if;

  insert into public.clients (
    org_id, name, phone, cnic, address, city, package_id, speed_mbps, price_paisa,
    router_id, onu, username, pppoe_password_encrypted, billing_day, status
  ) values (
    p_org_id, p_name, p_phone, p_cnic, p_address, p_city, p_package_id, p_speed_mbps, p_price_paisa,
    p_router_id, p_onu, p_username, p_password_encrypted, p_billing_day, 'active'
  )
  returning id into v_client_id;

  v_billing_day := coalesce(p_billing_day, (select default_due_day from public.organizations where id = p_org_id));
  v_due_date := make_date(extract(year from current_date)::int, extract(month from current_date)::int, least(v_billing_day, 28));
  if v_due_date < current_date then
    v_due_date := (v_due_date + interval '1 month')::date;
  end if;

  update public.organizations
  set next_invoice_number = next_invoice_number + 1
  where id = p_org_id
  returning next_invoice_number - 1 into v_invoice_number;

  insert into public.invoices (org_id, client_id, amount_paisa, due_date, period_year, period_month, invoice_number)
  values (
    p_org_id, v_client_id, v_amount_paisa, v_due_date,
    extract(year from v_due_date)::int, extract(month from v_due_date)::int, v_invoice_number
  );

  insert into public.activity (org_id, type, message)
  values (p_org_id, 'new', p_name || ' added as a new client');

  return v_client_id;
end;
$$;

grant execute on function public.create_client_with_invoice (
  uuid, text, text, text, text, text, uuid, integer, bigint, uuid, text, text, text, integer
) to authenticated;

-- ---------------------------------------------------------------------------
-- generate_monthly_invoices: bills every active, non-archived client that
-- doesn't already have an invoice for (p_year, p_month). Safe to re-run.
-- ---------------------------------------------------------------------------

create or replace function public.generate_monthly_invoices(p_org_id uuid, p_year integer, p_month integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_client record;
  v_due_date date;
  v_invoice_number integer;
  v_default_due_day integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'Not a member of this organization';
  end if;

  select default_due_day into v_default_due_day from public.organizations where id = p_org_id;

  for v_client in
    select
      c.id,
      c.billing_day,
      coalesce(pk.price_paisa, c.price_paisa) as effective_price_paisa
    from public.clients c
    left join public.packages pk on pk.id = c.package_id
    where c.org_id = p_org_id
      and c.status = 'active'
      and c.archived_at is null
      and not exists (
        select 1 from public.invoices i
        where i.client_id = c.id and i.period_year = p_year and i.period_month = p_month
      )
  loop
    v_due_date := make_date(p_year, p_month, least(coalesce(v_client.billing_day, v_default_due_day), 28));

    update public.organizations
    set next_invoice_number = next_invoice_number + 1
    where id = p_org_id
    returning next_invoice_number - 1 into v_invoice_number;

    insert into public.invoices (org_id, client_id, amount_paisa, due_date, period_year, period_month, invoice_number)
    values (p_org_id, v_client.id, v_client.effective_price_paisa, v_due_date, p_year, p_month, v_invoice_number);

    v_count := v_count + 1;
  end loop;

  if v_count > 0 then
    insert into public.activity (org_id, type, message)
    values (
      p_org_id, 'new',
      v_count || ' invoice' || case when v_count = 1 then '' else 's' end || ' generated for ' || p_month || '/' || p_year
    );
  end if;

  return v_count;
end;
$$;

grant execute on function public.generate_monthly_invoices (uuid, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- record_payment: inserts the payment with a per-org receipt number, and
-- auto-reconnects a suspended client when their invoice is now fully paid
-- (if the org allows it). Returns whether a reconnect happened so the
-- calling server action knows to also call the (mock) MikroTik client.
-- ---------------------------------------------------------------------------

create or replace function public.record_payment(
  p_org_id uuid,
  p_invoice_id uuid,
  p_amount_paisa bigint,
  p_method text
)
returns table (payment_id uuid, reconnected boolean, client_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id uuid;
  v_receipt_number integer;
  v_invoice public.invoices%rowtype;
  v_paid_paisa bigint;
  v_client public.clients%rowtype;
  v_reconnect boolean := false;
  v_auto_reconnect boolean;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'Not a member of this organization';
  end if;

  select * into v_invoice from public.invoices where id = p_invoice_id and org_id = p_org_id;
  if v_invoice.id is null then
    raise exception 'Invoice not found in this organization';
  end if;

  update public.organizations
  set next_receipt_number = next_receipt_number + 1
  where id = p_org_id
  returning next_receipt_number - 1 into v_receipt_number;

  insert into public.payments (org_id, invoice_id, amount_paisa, method, receipt_number)
  values (p_org_id, p_invoice_id, p_amount_paisa, p_method, v_receipt_number)
  returning id into v_payment_id;

  select coalesce(sum(amount_paisa), 0) into v_paid_paisa from public.payments where invoice_id = p_invoice_id;

  select * into v_client from public.clients where id = v_invoice.client_id;
  select auto_reconnect_on_payment into v_auto_reconnect from public.organizations where id = p_org_id;

  if v_paid_paisa >= v_invoice.amount_paisa and v_client.status = 'suspended' and v_auto_reconnect then
    update public.clients set status = 'active' where id = v_client.id;
    insert into public.activity (org_id, type, message)
    values (p_org_id, 'new', v_client.name || ' automatically reconnected after full payment');
    v_reconnect := true;
  end if;

  return query select v_payment_id, v_reconnect, v_invoice.client_id;
end;
$$;

grant execute on function public.record_payment (uuid, uuid, bigint, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: org logos. Public-read bucket (so <img> tags work without signed
-- URLs); writes are scoped to the org_id folder in the path and gated to
-- owners of that org.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('org-assets', 'org-assets', true)
on conflict (id) do nothing;

create policy "anyone can view org-assets"
on storage.objects for select
using (bucket_id = 'org-assets');

create policy "org owners can manage their org-assets"
on storage.objects for all
using (
  bucket_id = 'org-assets'
  and public.current_org_role(((storage.foldername(name))[1])::uuid) = 'owner'
)
with check (
  bucket_id = 'org-assets'
  and public.current_org_role(((storage.foldername(name))[1])::uuid) = 'owner'
);
