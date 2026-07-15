-- ============================================================
-- MILIKI — already applied live to "Miliki Project" (bqeffpcdryvdurfzkjyu)
-- Fixes the root cause: send-miliki-notifications was written but never
-- deployed, and nothing ever called it — so no email had ever gone out.
-- This migration wires real DB events to it. Drop into
-- supabase/migrations/ for history parity; do not re-run against the
-- same project.
-- ============================================================

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema extensions;

-- Secrets (Vault, never in git) ----------------------------------------
select vault.create_secret(
  'https://bqeffpcdryvdurfzkjyu.functions.supabase.co/send-miliki-notifications',
  'miliki_edge_function_url'
) where not exists (select 1 from vault.secrets where name = 'miliki_edge_function_url');

-- NOTE: the real secret value is only stored in Vault + your Edge
-- Function secrets, not committed here. See chat for the generated value
-- and set it as MILIKI_TRIGGER_SECRET via `supabase secrets set`.
select vault.create_secret(
  '<MILIKI_TRIGGER_SECRET — see chat, do not commit the real value>',
  'miliki_trigger_secret'
) where not exists (select 1 from vault.secrets where name = 'miliki_trigger_secret');

-- Real-time dispatch on new transactions --------------------------------
create or replace function public.fn_notify_transaction()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $function$
declare
  v_url text;
  v_secret text;
  v_prefs jsonb;
  v_enabled boolean;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'miliki_edge_function_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'miliki_trigger_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;

  select notification_preferences into v_prefs from public.profiles where id = new.user_id;
  v_enabled := coalesce((v_prefs->>'transaction_alerts')::boolean, true);

  if v_enabled then
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-miliki-secret', v_secret),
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

drop trigger if exists trg_notify_transaction on public.transactions;
create trigger trg_notify_transaction
  after insert on public.transactions
  for each row execute function public.fn_notify_transaction();

-- Scheduled batch dispatch for Daily / Weekly categories -----------------
select cron.schedule(
  'miliki-wealth-tips-daily',
  '0 6 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_edge_function_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-miliki-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_trigger_secret')
    ),
    body := '{"category":"wealth_tips"}'::jsonb
  );
  $$
) where not exists (select 1 from cron.job where jobname = 'miliki-wealth-tips-daily');

select cron.schedule(
  'miliki-goal-reminders-weekly',
  '0 6 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_edge_function_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-miliki-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_trigger_secret')
    ),
    body := '{"category":"goal_reminders"}'::jsonb
  );
  $$
) where not exists (select 1 from cron.job where jobname = 'miliki-goal-reminders-weekly');

-- miliki_updates and investment_alerts stay event-driven: call the
-- function manually with that category (via SQL editor or a small admin
-- script) whenever you actually ship an update / partner goes live —
-- there's no natural timer cadence for either.
