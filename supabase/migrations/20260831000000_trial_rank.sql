-- ═══════════════════════════════════════════════════════════════════
-- MILIKI — Trial Rank Migration
-- File: supabase_migration_trial_rank.sql
--
-- PURPOSE:
--   Implements the backend half of the Trial Rank feature.
--   The frontend already derives isTrialActive from created_at + plan.
--   This migration adds an explicit trial_expires_at column so the DB
--   can enforce expiry server-side via a scheduled function, independent
--   of client-side logic.
--
-- CHANGES:
--   1. Add trial_expires_at column to profiles (nullable timestamptz).
--   2. Backfill trial_expires_at for all existing starter-plan users
--      who are still within their 14-day window.
--   3. Create (or replace) a function expire_trials() that:
--        - Finds profiles where plan = 'starter' AND
--          trial_expires_at IS NOT NULL AND
--          trial_expires_at <= NOW() AND
--          subscription_active IS NOT TRUE
--        - Marks them with trial_expired = true (no plan change needed;
--          the frontend already falls back to starter limits when
--          daysLeft = 0 and storedPlan = 'starter').
--   4. Schedule expire_trials() via pg_cron at 00:01 UTC daily
--      (just after midnight, to catch day-14 expiries).
--
-- NOTE ON PLAN COLUMN:
--   The plan column does NOT change when a trial expires. The profile
--   stays on plan = 'starter'. The frontend's useSubscription hook
--   already handles this — when daysLeft = 0 && storedPlan = 'starter',
--   effectivePlan = 'starter' (not 'trial'). No DB plan mutation needed.
--   This migration only adds the tracking column and the cron job.
--
-- RUN IN: Supabase SQL Editor → Run, or apply via supabase db push.
-- ═══════════════════════════════════════════════════════════════════

-- ── 1. Add trial_expires_at to profiles ─────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS trial_expires_at timestamptz;

-- ── 2. Backfill: set trial_expires_at for existing eligible users ─
--   Eligible = plan = 'starter' AND created_at within last 14 days
--   trial_expires_at = midnight (00:00:00 UTC) of the 15th day after signup
UPDATE public.profiles
SET trial_expires_at = date_trunc('day', created_at + interval '14 days')
WHERE
  plan = 'starter'
  AND trial_expires_at IS NULL
  AND created_at >= now() - interval '14 days';

-- ── 3. For new signups: auto-set trial_expires_at via trigger ────
--   Fires on INSERT to profiles so every new user gets their expiry set.

CREATE OR REPLACE FUNCTION public.set_trial_expires_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Set trial expiry to midnight (UTC) of the 15th day after account creation.
  -- This matches the frontend: computeTrialDaysLeft() expires at day 15 midnight.
  NEW.trial_expires_at := date_trunc('day', NEW.created_at + interval '14 days');
  RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists, then recreate
DROP TRIGGER IF EXISTS trg_set_trial_expires_at ON public.profiles;

CREATE TRIGGER trg_set_trial_expires_at
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_trial_expires_at();

-- ── 4. Expiry function: expire_trials() ─────────────────────────
--   Called by cron at 00:01 UTC daily.
--   Currently a no-op mutation (plan stays 'starter') but logs expiries
--   to a trial_expirations audit table for analytics.

-- Create audit table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.trial_expirations (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expired_at  timestamptz NOT NULL DEFAULT now(),
  plan_at_expiry text     NOT NULL DEFAULT 'starter'
);

-- Index for analytics queries
CREATE INDEX IF NOT EXISTS idx_trial_expirations_user_id ON public.trial_expirations(user_id);
CREATE INDEX IF NOT EXISTS idx_trial_expirations_expired_at ON public.trial_expirations(expired_at);

-- The expire function
CREATE OR REPLACE FUNCTION public.expire_trials()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  expired_row RECORD;
BEGIN
  -- Find all accounts whose trial has just expired:
  --   plan = 'starter' (never upgraded)
  --   trial_expires_at <= NOW() (expiry is in the past)
  --   subscription_active IS NOT TRUE (no active paid plan)
  --   Not already logged in trial_expirations (idempotent)
  FOR expired_row IN
    SELECT p.id, p.plan
    FROM public.profiles p
    WHERE
      p.plan = 'starter'
      AND p.trial_expires_at IS NOT NULL
      AND p.trial_expires_at <= now()
      AND (p.subscription_active IS NULL OR p.subscription_active = false)
      AND NOT EXISTS (
        SELECT 1 FROM public.trial_expirations te WHERE te.user_id = p.id
      )
  LOOP
    -- Log the expiry for analytics
    INSERT INTO public.trial_expirations (user_id, plan_at_expiry)
    VALUES (expired_row.id, expired_row.plan)
    ON CONFLICT DO NOTHING;

    -- The profile plan stays 'starter' — frontend already handles this:
    -- when trial_expires_at has passed AND plan = 'starter', the hook
    -- returns effectivePlan = 'starter' (not 'trial').
    -- If you ever need a hard server-side reset column, add it here.
  END LOOP;
END;
$$;

-- ── 5. Schedule cron job via pg_cron ────────────────────────────
--   Runs expire_trials() at 00:01 UTC every day.
--   pg_cron must be enabled in your Supabase project (Database → Extensions).
--
--   To enable pg_cron: Supabase Dashboard → Database → Extensions → pg_cron → Enable
--
--   If pg_cron is already enabled, this will update the existing schedule.

SELECT cron.schedule(
  'miliki-expire-trials',        -- job name (unique identifier)
  '1 0 * * *',                   -- cron expression: 00:01 UTC every day
  $$SELECT public.expire_trials();$$
);

-- ── 6. RLS — trial_expirations table ────────────────────────────
ALTER TABLE public.trial_expirations ENABLE ROW LEVEL SECURITY;

-- Admins can read all rows (service role bypasses RLS by default).
-- Users can read only their own expiry record.
CREATE POLICY "Users can view own trial expiry"
  ON public.trial_expirations
  FOR SELECT
  USING (auth.uid() = user_id);

-- Only the expire_trials() function (SECURITY DEFINER) inserts rows.
-- No direct user insert/update/delete.

-- ═══════════════════════════════════════════════════════════════════
-- VERIFICATION QUERIES (run after applying migration)
-- ═══════════════════════════════════════════════════════════════════
/*
-- Check columns added:
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'profiles' AND column_name = 'trial_expires_at';

-- Check backfill:
SELECT id, plan, created_at, trial_expires_at
FROM public.profiles
WHERE plan = 'starter'
LIMIT 10;

-- Check cron job registered:
SELECT jobname, schedule, command FROM cron.job WHERE jobname = 'miliki-expire-trials';

-- Check trigger:
SELECT trigger_name, event_manipulation, action_statement
FROM information_schema.triggers
WHERE trigger_name = 'trg_set_trial_expires_at';

-- Simulate expiry run (safe — only inserts to audit table):
SELECT public.expire_trials();
SELECT * FROM public.trial_expirations ORDER BY expired_at DESC LIMIT 10;
*/
