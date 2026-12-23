-- Applied to the live project on 2026-12-23.
create or replace function public.miliki_trigger_secret() returns text
language sql security definer set search_path = '' stable as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'miliki_trigger_secret'
$$;
revoke all on function public.miliki_trigger_secret() from public, anon, authenticated;
grant execute on function public.miliki_trigger_secret() to service_role;

create or replace function public.fn_notify_transaction() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare
  v_url text;
  v_key text;
  v_enabled boolean;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'miliki_edge_function_url';
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'miliki_anon_key';
  if v_url is null or v_key is null then return new; end if;

  select coalesce((notification_preferences->>'transaction_alerts')::boolean, true)
    into v_enabled from public.profiles where id = new.user_id;
  if not coalesce(v_enabled, true) then return new; end if;

  perform net.http_post(
    url     := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_key,
      'x-miliki-secret', public.miliki_trigger_secret()
    ),
    body    := jsonb_build_object(
      'mode', 'realtime',
      'category', 'transaction_alerts',
      'user_id', new.user_id,
      'context', jsonb_build_object('type', new.type, 'amount', new.amount, 'category', new.category)
    )
  );
  return new;
end;
$function$;

select cron.alter_job(
  jobid,
  command := replace(command, $a$'Content-Type', 'application/json',$a$,
    $b$'Content-Type', 'application/json',
      'x-miliki-secret', public.miliki_trigger_secret(),$b$)
)
from cron.job
where jobname in ('miliki-wealth-tips-daily', 'miliki-goal-reminders-weekly')
  and command not like '%x-miliki-secret%';
