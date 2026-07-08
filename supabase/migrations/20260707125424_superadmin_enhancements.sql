-- Superadmin dashboard enhancements: an emergency suspend switch per org,
-- and a visible audit trail of every superadmin action (previously only in
-- server logs, not visible in the app itself).

alter table public.organizations
  add column suspended boolean not null default false,
  add column suspended_reason text;

create table public.superadmin_audit_log (
  id bigint generated always as identity primary key,
  admin_email text not null,
  action text not null,
  org_id uuid references public.organizations (id) on delete set null,
  detail text,
  created_at timestamptz not null default now()
);

create index superadmin_audit_log_created_at_idx on public.superadmin_audit_log (created_at desc);

alter table public.superadmin_audit_log enable row level security;
-- No policies — service-role only (written and read exclusively from
-- requireSuperadmin()-gated code, same as the rest of src/data/superadmin.ts).
