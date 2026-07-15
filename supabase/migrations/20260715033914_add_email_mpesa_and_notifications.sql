-- ============================================================
-- MILIKI — already applied live to the "Miliki Project" Supabase
-- instance (bqeffpcdryvdurfzkjyu) on 2026-07-15.
-- This file is here so your local repo / migration history matches
-- what's actually running. Drop it into supabase/migrations/ under
-- this exact filename — do NOT re-run it against the same project
-- (it's idempotent via IF NOT EXISTS / OR REPLACE / DROP-then-CREATE,
-- but there's no need).
-- ============================================================

-- 1. Email on profiles, kept in sync with auth.users -----------------
alter table public.profiles
  add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id and p.email is null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $function$
begin
  insert into public.profiles (id, full_name, phone, email)
    values (
      new.id,
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'phone',
      new.email
    )
    on conflict (id) do nothing;
  return new;
end;
$function$;

-- 2. M-Pesa auto-sync fields ------------------------------------------
alter table public.profiles
  add column if not exists mpesa_sync_enabled boolean not null default false,
  add column if not exists mpesa_last_synced_at timestamptz;

-- 3. Keep profiles.rank authoritative and in sync with profiles.plan ---
-- Replaces the old client-side "achievement bump" logic — a Starter user
-- is now Starter in the database itself, not just in the UI.
create or replace function public.sync_rank_with_plan()
returns trigger
language plpgsql
as $function$
begin
  new.rank := case new.plan
    when 'starter'         then 'Starter'
    when 'wealth_builder'  then 'Wealth Builder'
    when 'investor'        then 'Investor'
    when 'financial_free'  then 'Financial Free'
    else 'Starter'
  end;
  return new;
end;
$function$;

drop trigger if exists trg_sync_rank_with_plan on public.profiles;
create trigger trg_sync_rank_with_plan
  before insert or update of plan on public.profiles
  for each row execute function public.sync_rank_with_plan();

update public.profiles set plan = plan;

-- 4. In-app notification feed ------------------------------------------
create table if not exists public.app_notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  category    text not null,
  title       text not null,
  body        text not null,
  read        boolean not null default false,
  email_sent  boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.app_notifications enable row level security;

drop policy if exists "Users read their own notifications" on public.app_notifications;
create policy "Users read their own notifications"
  on public.app_notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Users mark their own notifications read" on public.app_notifications;
create policy "Users mark their own notifications read"
  on public.app_notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists app_notifications_user_created_idx
  on public.app_notifications (user_id, created_at desc);

-- ------------------------------------------------------------
-- Not included here (needs pg_cron + pg_net extensions enabled
-- first under Database → Extensions):
--
-- select cron.schedule(
--   'miliki-wealth-tips-daily',
--   '0 6 * * *',
--   $$
--   select net.http_post(
--     url := 'https://bqeffpcdryvdurfzkjyu.functions.supabase.co/send-miliki-notifications',
--     headers := jsonb_build_object('Authorization', 'Bearer <service-role-or-shared-secret>'),
--     body := '{"category":"wealth_tips"}'::jsonb
--   );
--   $$
-- );
-- (repeat per category on its own cadence — see index.ts header)
