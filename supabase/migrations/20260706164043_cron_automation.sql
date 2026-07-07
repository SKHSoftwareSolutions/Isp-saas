-- Scheduled automation: idempotency guard table for reminders, plus pg_cron
-- schedules that invoke the four Edge Functions in supabase/functions/.
-- All times below are UTC; see the comment on each schedule for the
-- corresponding PKT (UTC+5) time.

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault;

-- ---------------------------------------------------------------------------
-- reminder_log: guards payment-reminders against sending the same template
-- for the same invoice twice on the same day, even if the function reruns.
-- ---------------------------------------------------------------------------

create table if not exists public.reminder_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  template text not null,
  sent_on_date date not null,
  created_at timestamptz not null default now(),
  unique (invoice_id, template, sent_on_date)
);

create index if not exists reminder_log_org_id_idx on public.reminder_log (org_id);

alter table public.reminder_log enable row level security;

create policy "org members can read their reminder log"
on public.reminder_log for select
using (public.is_org_member (org_id));

-- ---------------------------------------------------------------------------
-- set_cron_secret: lets the (service-role only) setup script store the
-- shared secret cron jobs and the "Run reminders now" button send as a
-- bearer token, without that secret ever appearing in a committed migration.
-- Not granted to anon/authenticated — call only via the service-role client.
-- ---------------------------------------------------------------------------

create or replace function public.set_cron_secret(p_secret text)
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
begin
  if exists (select 1 from vault.secrets where name = 'cron_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'cron_secret'), p_secret);
  else
    perform vault.create_secret(p_secret, 'cron_secret');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cron schedules. Each calls its Edge Function with the shared secret as a
-- bearer token; the function itself re-checks the secret before doing
-- anything (see supabase/functions/*/index.ts).
-- ---------------------------------------------------------------------------

select
  cron.schedule(
    'generate-invoices-daily-check',
    '30 19 * * *', -- 00:30 PKT next day; the function no-ops unless it's the 1st in PKT
    $$
    select net.http_post(
      url := 'https://utbdbimvexufyeteyrvk.supabase.co/functions/v1/generate-invoices',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
      )
    );
    $$
  );

select
  cron.schedule(
    'payment-reminders-daily',
    '0 5 * * *', -- 10:00 PKT
    $$
    select net.http_post(
      url := 'https://utbdbimvexufyeteyrvk.supabase.co/functions/v1/payment-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
      )
    );
    $$
  );

select
  cron.schedule(
    'overdue-sweep-daily',
    '30 5 * * *', -- 10:30 PKT
    $$
    select net.http_post(
      url := 'https://utbdbimvexufyeteyrvk.supabase.co/functions/v1/overdue-sweep',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
      )
    );
    $$
  );

select
  cron.schedule(
    'router-health-every-15-min',
    '*/15 * * * *',
    $$
    select net.http_post(
      url := 'https://utbdbimvexufyeteyrvk.supabase.co/functions/v1/router-health',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
      )
    );
    $$
  );
