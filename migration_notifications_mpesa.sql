-- ============================================================
-- MILIKI — supporting schema for SettingsModals.tsx
-- Run this in the Supabase SQL editor (or as a migration file).
-- ============================================================

-- 1. M-Pesa auto-sync fields on profiles ------------------------
alter table public.profiles
  add column if not exists mpesa_sync_enabled boolean not null default false,
  add column if not exists mpesa_last_synced_at timestamptz;

-- 2. In-app notification feed -----------------------------------
create table if not exists public.app_notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  category    text not null,               -- matches NotificationPrefs keys, e.g. 'wealth_tips'
  title       text not null,
  body        text not null,
  read        boolean not null default false,
  email_sent  boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.app_notifications enable row level security;

create policy "Users read their own notifications"
  on public.app_notifications for select
  using (auth.uid() = user_id);

create policy "Users mark their own notifications read"
  on public.app_notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists app_notifications_user_created_idx
  on public.app_notifications (user_id, created_at desc);

-- 3. Schedule the dispatcher Edge Function ------------------------
-- Requires the pg_cron and pg_net extensions (enable both under
-- Database → Extensions in the Supabase dashboard first).
--
-- select cron.schedule(
--   'miliki-notifications-daily',
--   '0 6 * * *',  -- 06:00 UTC daily; the function itself decides who's due
--   $$
--   select net.http_post(
--     url := 'https://<your-project-ref>.functions.supabase.co/send-miliki-notifications',
--     headers := jsonb_build_object('Authorization', 'Bearer <service-role-or-shared-secret>'),
--     body := '{}'::jsonb
--   );
--   $$
-- );
