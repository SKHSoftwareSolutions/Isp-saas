-- Public ISP pages (/isp/[slug]): an opt-out toggle, plus logo/WhatsApp
-- number on the existing public view and a new anon-readable packages view
-- so the public page can show pricing without exposing anything tenant-private.

alter table public.organizations
  add column is_public_page_enabled boolean not null default true;

-- Appending columns only (never reordering/removing) so `create or replace
-- view` stays compatible with the existing public_isp_pages view.
create or replace view public.public_isp_pages as
select
  o.id as org_id,
  o.slug,
  o.name,
  o.city,
  count(r.id) filter (where r.online) as routers_online,
  count(r.id) as routers_total,
  o.logo_url,
  o.whatsapp_number
from public.organizations o
left join public.routers r on r.org_id = o.id
where o.is_public_page_enabled
group by o.id, o.slug, o.name, o.city, o.logo_url, o.whatsapp_number;

create view public.public_isp_packages as
select
  p.org_id,
  p.id as package_id,
  p.name,
  p.speed_mbps,
  p.price_paisa
from public.packages p
join public.organizations o on o.id = p.org_id
where o.is_public_page_enabled and p.archived_at is null
order by p.price_paisa;

grant select on public.public_isp_packages to anon, authenticated;
