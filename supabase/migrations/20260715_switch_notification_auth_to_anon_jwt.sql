-- ============================================================
-- MILIKI — already applied live to "Miliki Project" (bqeffpcdryvdurfzkjyu)
--
-- ROOT CAUSE of "nothing sent yet": the previous migration required a
-- custom x-miliki-secret header that only a manually-set Edge Function
-- secret could satisfy. That secret was never set, so every call from
-- the transaction trigger came back 401 Unauthorized and never even
-- reached the point of writing to app_notifications. Confirmed directly
-- against net._http_response on the live project.
--
-- FIX: switched auth to Supabase's own gateway (verify_jwt = true on the
-- edge function) using the project's anon key as a normal Bearer JWT —
-- no manual secret provisioning required at all. Verified end-to-end
-- with a live test transaction: pg_net → 200 OK → app_notifications row
-- written. Only RESEND_API_KEY (a third-party secret only you can set)
-- is still needed for the email leg specifically.
-- ============================================================

select vault.create_secret(
  '<the project anon key — see Settings > API > Project API keys > anon/public in your Supabase dashboard>',
  'miliki_anon_key'
) where not exists (select 1 from vault.secrets where name = 'miliki_anon_key');

create or replace function public.fn_notify_transaction()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $function$
declare
  v_url text;
  v_key text;
  v_prefs jsonb;
  v_enabled boolean;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'miliki_edge_function_url';
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'miliki_anon_key';
  if v_url is null or v_key is null then
    return new;
  end if;

  select notification_preferences into v_prefs from public.profiles where id = new.user_id;
  v_enabled := coalesce((v_prefs->>'transaction_alerts')::boolean, true);

  if v_enabled then
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_key),
      body := jsonb_build_object(
        'mode', 'realtime',
        'category', 'transaction_alerts',
        'user_id', new.user_id,
        'context', jsonb_build_object('type', new.type, 'amount', new.amount, 'category', new.category)
      )
    );
  end if;

  return new;
end;
$function$;

select cron.unschedule('miliki-wealth-tips-daily') where exists (select 1 from cron.job where jobname = 'miliki-wealth-tips-daily');
select cron.unschedule('miliki-goal-reminders-weekly') where exists (select 1 from cron.job where jobname = 'miliki-goal-reminders-weekly');

select cron.schedule(
  'miliki-wealth-tips-daily', '0 6 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_edge_function_url'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_anon_key')),
    body := '{"category":"wealth_tips"}'::jsonb
  );
  $$
);

select cron.schedule(
  'miliki-goal-reminders-weekly', '0 6 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_edge_function_url'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_anon_key')),
    body := '{"category":"goal_reminders"}'::jsonb
  );
  $$
);
