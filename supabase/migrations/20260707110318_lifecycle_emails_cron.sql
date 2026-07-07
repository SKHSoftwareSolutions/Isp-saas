select
  cron.schedule(
    'lifecycle-emails-daily',
    '0 6 * * *', -- 11:00 PKT
    $$
    select net.http_post(
      url := 'https://utbdbimvexufyeteyrvk.supabase.co/functions/v1/lifecycle-emails',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
      )
    );
    $$
  );
