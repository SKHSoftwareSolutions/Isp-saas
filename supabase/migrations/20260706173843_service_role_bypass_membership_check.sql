-- is_org_member() previously only checked org_members for auth.uid(), which
-- is always NULL for service-role callers (no user session) — meaning the
-- Edge Functions calling generate_monthly_invoices()/record_payment() as
-- service_role would always get "Not a member of this organization". Since
-- service_role already bypasses RLS everywhere else in the app, letting it
-- also satisfy this explicit membership check doesn't grant it anything new.

create or replace function public.is_org_member(check_org_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select
    auth.role() = 'service_role'
    or exists (
      select 1 from public.org_members m
      where m.org_id = check_org_id and m.user_id = auth.uid()
    );
$$;
