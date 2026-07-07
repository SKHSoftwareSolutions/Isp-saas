-- The ISP owner's CNIC, collected at signup (or in /onboarding for
-- Google-OAuth signups) for identity/KYC purposes.

alter table public.organizations
  add column owner_cnic text;

alter table public.organizations
  add constraint organizations_owner_cnic_format check (owner_cnic is null or owner_cnic ~ '^\d{13}$');
