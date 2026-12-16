-- Tent & Table: run the automatic notices (phone notifications, emails, texts) every 15 minutes.
-- Run this once in Supabase's SQL Editor, after schema.sql (version 22 or later) and after the
-- ed-notify function is deployed. Nothing to fill in: the password it sends is kept in the ed_cron table.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('ed-notify') where exists (select 1 from cron.job where jobname = 'ed-notify');
select cron.schedule('ed-notify', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://pxjqgsqzcychidgghvnt.supabase.co/functions/v1/ed-notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select secret from public.ed_cron where id = 1)),
    body := '{}'::jsonb
  );
$$);

-- Check it: select status_code, created from net._http_response order by created desc limit 5;
-- Stop it:  select cron.unschedule('ed-notify');
