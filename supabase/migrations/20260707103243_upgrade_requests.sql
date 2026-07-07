-- Manual bank-transfer/JazzCash upgrade flow: owners submit a payment proof
-- (amount, reference, optional screenshot), a superadmin reviews and
-- approves/rejects it via set_org_plan().

create table public.upgrade_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  requested_plan text not null check (requested_plan in ('basic', 'pro')),
  amount_paisa bigint not null check (amount_paisa > 0),
  payment_reference text not null,
  screenshot_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id)
);

create index upgrade_requests_org_id_idx on public.upgrade_requests (org_id);
create index upgrade_requests_status_idx on public.upgrade_requests (status);

alter table public.upgrade_requests enable row level security;

create policy "org members can view their org's upgrade requests"
on public.upgrade_requests for select
using (public.is_org_member (org_id));

create policy "owners can submit upgrade requests for their org"
on public.upgrade_requests for insert
with check (public.is_org_member (org_id) and public.current_org_role (org_id) = 'owner');

-- No update/delete policies for authenticated users — review (approve/reject)
-- happens exclusively via the service-role superadmin actions.

-- ---------------------------------------------------------------------------
-- Private storage bucket for payment screenshots — unlike org-assets (logos,
-- intentionally public), these can show banking details, so only the
-- uploading org's owner (and the service-role superadmin, which bypasses
-- RLS) can read them back.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create policy "owners can manage their own org's payment-proofs"
on storage.objects for all
using (
  bucket_id = 'payment-proofs'
  and public.current_org_role(((storage.foldername(name))[1])::uuid) = 'owner'
)
with check (
  bucket_id = 'payment-proofs'
  and public.current_org_role(((storage.foldername(name))[1])::uuid) = 'owner'
);
