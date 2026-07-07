-- Plan enforcement, server-side. `plan` is null until an org actually
-- upgrades (approved via the superadmin flow) — before that, they're on
-- whatever the trial_ends_at window says. Once `plan` is set, it's
-- permanent (no re-derivation from trial_ends_at), matching real billing:
-- paying customers aren't affected by when their original trial happened to
-- end.

alter table public.organizations
  add column plan text check (plan in ('basic', 'pro'));

-- ---------------------------------------------------------------------------
-- org_plan_status: the single source of truth every limit check reads from.
-- 'trial' (full Pro-equivalent access), 'trial_expired' (read-only until
-- upgraded), or the org's actual paid plan.
-- ---------------------------------------------------------------------------

create or replace function public.org_plan_status(p_org_id uuid)
returns text
language sql
stable
set search_path = public
as $$
  select case
    when o.plan is not null then o.plan
    when o.trial_ends_at > now() then 'trial'
    else 'trial_expired'
  end
  from public.organizations o
  where o.id = p_org_id;
$$;

grant execute on function public.org_plan_status(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- org_client_limit: null = unlimited. Used by create_client_with_invoice
-- below and exposed to the UI (e.g. an "X of 150 clients" indicator).
-- ---------------------------------------------------------------------------

create or replace function public.org_client_limit(p_org_id uuid)
returns integer
language sql
stable
set search_path = public
as $$
  select case public.org_plan_status(p_org_id)
    when 'basic' then 150
    when 'trial_expired' then 0
    else null
  end;
$$;

grant execute on function public.org_client_limit(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- create_client_with_invoice: add the plan-limit check. Errors are prefixed
-- `PLAN_LIMIT:` so the UI can reliably detect them and show an upgrade
-- prompt instead of a generic error toast.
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
  v_status text;
  v_limit integer;
  v_count integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'Not a member of this organization';
  end if;

  v_status := public.org_plan_status(p_org_id);
  if v_status = 'trial_expired' then
    raise exception 'PLAN_LIMIT: Your trial has ended. Upgrade to add new clients.';
  end if;

  v_limit := public.org_client_limit(p_org_id);
  if v_limit is not null then
    select count(*) into v_count from public.clients where org_id = p_org_id and archived_at is null;
    if v_count >= v_limit then
      raise exception 'PLAN_LIMIT: You have reached your plan''s % client limit. Upgrade to add more.', v_limit;
    end if;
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
-- check_can_invite_staff: called before inviteStaffMember (which itself runs
-- via the service-role client and can't enforce RLS-side limits) — this is
-- the actual gate, called from the server action first.
-- ---------------------------------------------------------------------------

create or replace function public.check_can_invite_staff(p_org_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_limit integer;
  v_count integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'Not a member of this organization';
  end if;

  v_status := public.org_plan_status(p_org_id);
  if v_status = 'trial_expired' then
    raise exception 'PLAN_LIMIT: Your trial has ended. Upgrade to invite staff.';
  end if;

  v_limit := case when v_status = 'basic' then 2 else 10 end;
  select count(*) into v_count from public.org_members where org_id = p_org_id;
  if v_count >= v_limit then
    raise exception 'PLAN_LIMIT: You have reached your plan''s % staff limit. Upgrade to add more.', v_limit;
  end if;
end;
$$;

grant execute on function public.check_can_invite_staff(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- enforce_plan_feature_gates: auto-suspend and the public ISP page are
-- Pro/trial-only features. Only fires when a Basic-plan org actually tries
-- to turn one of these on (guards on `is distinct from`), not on unrelated
-- column updates — so this can't accidentally block e.g. a name change.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_plan_feature_gates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  v_status := public.org_plan_status(new.id);
  if v_status = 'basic' then
    if new.auto_suspend_after_days is not null
      and new.auto_suspend_after_days is distinct from old.auto_suspend_after_days then
      raise exception 'PLAN_LIMIT: Auto-suspend is a Pro feature. Upgrade to enable it.';
    end if;
    if new.is_public_page_enabled
      and new.is_public_page_enabled is distinct from old.is_public_page_enabled then
      raise exception 'PLAN_LIMIT: The public ISP page is a Pro feature. Upgrade to enable it.';
    end if;
  end if;
  return new;
end;
$$;

create trigger enforce_plan_feature_gates_trigger
before update on public.organizations
for each row execute function public.enforce_plan_feature_gates();

-- ---------------------------------------------------------------------------
-- set_org_plan: superadmin-only (never granted to authenticated — called
-- exclusively via the service-role client from a superadmin server action).
-- Downgrading to basic resets the two Pro-only features so they can't be
-- left silently enabled after a downgrade.
-- ---------------------------------------------------------------------------

create or replace function public.set_org_plan(p_org_id uuid, p_plan text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_plan not in ('basic', 'pro') then
    raise exception 'Invalid plan: %', p_plan;
  end if;

  update public.organizations
  set
    plan = p_plan,
    auto_suspend_after_days = case when p_plan = 'basic' then null else auto_suspend_after_days end,
    is_public_page_enabled = case when p_plan = 'basic' then false else is_public_page_enabled end
  where id = p_org_id;

  insert into public.activity (org_id, type, message)
  values (p_org_id, 'new', 'Upgraded to the ' || initcap(p_plan) || ' plan');
end;
$$;
-- Intentionally no grant to authenticated/anon — service-role only.
