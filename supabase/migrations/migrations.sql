-- =============================================================
-- MILIKI AI v2.6 — Database Migration
-- Run these in your Supabase SQL editor or as migration files.
-- Each block is safe to run multiple times (idempotent).
-- =============================================================


-- ── 1. mali_conversations ────────────────────────────────────────
-- Stores every user + assistant message with structured insights.

CREATE TABLE IF NOT EXISTS mali_conversations (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role        text        NOT NULL CHECK (role IN ('user', 'assistant')),
  content     text        NOT NULL,
  insights    jsonb       DEFAULT NULL,   -- { insights, suggested_actions, forecast }
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Index for fast per-user history queries
CREATE INDEX IF NOT EXISTS mali_conversations_user_id_created_at_idx
  ON mali_conversations (user_id, created_at DESC);

-- Row-Level Security: users can only read/write their own rows
ALTER TABLE mali_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own conversations" ON mali_conversations;
CREATE POLICY "Users manage their own conversations"
  ON mali_conversations
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- ── 2. mali_usage ────────────────────────────────────────────────
-- Tracks daily message counts per user (for plan limit enforcement).

CREATE TABLE IF NOT EXISTS mali_usage (
  id            uuid  PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid  NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date    date  NOT NULL DEFAULT CURRENT_DATE,
  message_count int   NOT NULL DEFAULT 0,
  UNIQUE (user_id, usage_date)
);

CREATE INDEX IF NOT EXISTS mali_usage_user_date_idx
  ON mali_usage (user_id, usage_date DESC);

ALTER TABLE mali_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own usage" ON mali_usage;
CREATE POLICY "Users manage their own usage"
  ON mali_usage
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- ── 3. budgets ───────────────────────────────────────────────────
-- Budget categories with spending limits (new for v2.6 context).
-- Only create if it doesn't already exist in your schema.

CREATE TABLE IF NOT EXISTS budgets (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category      text        NOT NULL,
  limit_amount  numeric(14,2) NOT NULL DEFAULT 0,
  spent_amount  numeric(14,2) NOT NULL DEFAULT 0,
  month         text        NOT NULL DEFAULT to_char(now(), 'YYYY-MM'), -- e.g. '2025-08'
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category, month)
);

CREATE INDEX IF NOT EXISTS budgets_user_month_idx
  ON budgets (user_id, month DESC);

ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own budgets" ON budgets;
CREATE POLICY "Users manage their own budgets"
  ON budgets
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- ── 4. profiles — ensure plan column exists ──────────────────────
-- The v2.6 chat.ts reads profiles.plan as a fallback.
-- Add the column only if it's missing.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'plan'
  ) THEN
    ALTER TABLE profiles ADD COLUMN plan text NOT NULL DEFAULT 'starter'
      CHECK (plan IN ('starter', 'wealth_builder', 'financial_free'));
  END IF;
END $$;


-- ── 5. subscriptions (optional dedicated table) ──────────────────
-- If you store subscriptions separately from profiles, create this.
-- The v2.6 chat.ts queries it first, then falls back to profiles.plan.

CREATE TABLE IF NOT EXISTS subscriptions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan        text        NOT NULL DEFAULT 'starter'
    CHECK (plan IN ('starter', 'wealth_builder', 'financial_free')),
  status      text        NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'cancelled', 'past_due')),
  billing     text        NOT NULL DEFAULT 'monthly'
    CHECK (billing IN ('monthly', 'annually')),
  starts_at   timestamptz NOT NULL DEFAULT now(),
  ends_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscriptions_user_status_idx
  ON subscriptions (user_id, status);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their own subscription" ON subscriptions;
CREATE POLICY "Users read their own subscription"
  ON subscriptions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service-role (your backend) handles inserts/updates — no user write policy needed.
