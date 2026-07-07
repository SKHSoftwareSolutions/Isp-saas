-- Lifecycle emails (welcome, trial-3-days-left, trial-expired, upgraded),
-- sent by a daily Edge Function. `upgraded_at` lets that function find orgs
-- that upgraded in the last day; `lifecycle_emails_sent` is the idempotency
-- guard (same pattern as reminder_log) — `detail` distinguishes repeat
-- "upgraded" events by plan, since an org can upgrade more than once.

alter table public.organizations
  add column upgraded_at timestamptz;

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
    upgraded_at = now(),
    auto_suspend_after_days = case when p_plan = 'basic' then null else auto_suspend_after_days end,
    is_public_page_enabled = case when p_plan = 'basic' then false else is_public_page_enabled end
  where id = p_org_id;

  insert into public.activity (org_id, type, message)
  values (p_org_id, 'new', 'Upgraded to the ' || initcap(p_plan) || ' plan');
end;
$$;
-- Intentionally no grant to authenticated/anon — service-role only.

create table public.lifecycle_emails_sent (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations (id) on delete cascade,
  email_type text not null check (email_type in ('welcome', 'trial_3_days_left', 'trial_expired', 'upgraded')),
  detail text not null default '',
  sent_at timestamptz not null default now(),
  unique (org_id, email_type, detail)
);

alter table public.lifecycle_emails_sent enable row level security;
-- No policies — this is purely an Edge Function bookkeeping table, read and
-- written only via the service-role client.
