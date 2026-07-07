-- create_organization() now also records the owner's CNIC. The new
-- parameter is appended with a default so the old call signature still
-- works during rollout.

create or replace function public.create_organization(
  p_name text,
  p_city text,
  p_phone text,
  p_owner_cnic text default null
)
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

  insert into public.organizations (name, slug, city, phone, owner_cnic, trial_ends_at)
  values (p_name, v_slug, p_city, p_phone, p_owner_cnic, now() + interval '14 days')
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

grant execute on function public.create_organization (text, text, text, text) to authenticated;
