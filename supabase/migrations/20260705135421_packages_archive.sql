-- Packages are archived (not deleted) once referenced by a client, so
-- historical invoices/clients keep their plan reference intact.

alter table public.packages
  add column archived_at timestamptz;
