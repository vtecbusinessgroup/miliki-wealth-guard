-- 17:00 UTC = 8:00 PM in Kenya. Applied to the live project on 2026-12-23.
select cron.schedule('miliki-evening-checkin', '0 17 * * *', $job$
  select net.http_post(
    url := replace((select decrypted_secret from vault.decrypted_secrets where name = 'miliki_edge_function_url'),
                   'send-miliki-notifications', 'send-miliki-nudges'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_anon_key'),
      'x-miliki-secret', public.miliki_trigger_secret()),
    body := '{}'::jsonb);
$job$);
