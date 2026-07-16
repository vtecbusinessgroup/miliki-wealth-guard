-- ============================================================
-- MILIKI — already applied live to "Miliki Project" (bqeffpcdryvdurfzkjyu)
-- Backs the Security & Privacy delete-account flow and the Edit Profile
-- email-change flow, both handled by the new `account-security` edge
-- function, plus the daily `process-scheduled-deletions` cron job.
-- ============================================================

-- profiles.id -> auth.users(id) ON DELETE CASCADE and
-- budgets.user_id -> profiles.id ON DELETE CASCADE already existed on
-- this project (confirmed via pg_constraint) — nothing to add there.
-- Every other user-owned table (goals, transactions, assets,
-- mali_conversations, mali_usage, projections, recurring_transactions,
-- terms_acceptance) already cascades from profiles, so deleting the
-- auth user now cleanly removes everything belonging to them.

alter table public.profiles
  add column if not exists deletion_requested_at timestamptz,
  add column if not exists scheduled_deletion_at timestamptz;

-- Verification codes for account deletion and email change. RLS is
-- enabled with NO policies defined, which denies all access to
-- anon/authenticated roles by default — only the service role (used
-- inside the account-security edge function) can read or write this
-- table. A code readable by the client would defeat its purpose.
create table if not exists public.verification_codes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  purpose      text not null check (purpose in ('account_deletion','email_change')),
  code_hash    text not null,
  target_email text not null,
  new_email    text,
  attempts     int not null default 0,
  max_attempts int not null default 5,
  expires_at   timestamptz not null,
  consumed_at  timestamptz,
  created_at   timestamptz not null default now()
);

alter table public.verification_codes enable row level security;

create index if not exists verification_codes_user_purpose_idx
  on public.verification_codes (user_id, purpose, created_at desc);

create or replace function public.purge_expired_verification_codes()
returns void
language sql
as $function$
  delete from public.verification_codes
  where expires_at < now() - interval '1 day';
$function$;

-- Daily cron: finalize deletions once the 14-day grace period elapses
select cron.unschedule('miliki-process-deletions-daily')
where exists (select 1 from cron.job where jobname = 'miliki-process-deletions-daily');

select cron.schedule(
  'miliki-process-deletions-daily',
  '0 3 * * *',
  $$
  select net.http_post(
    url := 'https://bqeffpcdryvdurfzkjyu.functions.supabase.co/process-scheduled-deletions',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'miliki_anon_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
