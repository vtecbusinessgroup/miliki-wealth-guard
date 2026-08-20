-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: add_device_tokens_push_infrastructure
-- MILIKI Push Notification Infrastructure
--
-- 1. public.device_tokens  — stores FCM/APNs tokens per user per device
-- 2. RLS policies          — users own their tokens; service_role has full access
-- 3. fn_notify_transaction — extended to fan-out FCM tokens to notify edge fn
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. DEVICE TOKENS TABLE
CREATE TABLE IF NOT EXISTS public.device_tokens (
  id                 uuid        NOT NULL DEFAULT gen_random_uuid(),
  user_id            uuid        NOT NULL,
  token              text        NOT NULL,
  platform           text        NOT NULL DEFAULT 'android',
  device_fingerprint text        NOT NULL,
  is_active          boolean     NOT NULL DEFAULT true,
  app_version        text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT device_tokens_pkey PRIMARY KEY (id),
  CONSTRAINT device_tokens_user_device_unique UNIQUE (user_id, device_fingerprint),
  CONSTRAINT device_tokens_platform_check
    CHECK (platform IN ('android', 'ios', 'web')),
  CONSTRAINT device_tokens_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_device_tokens_user_active
  ON public.device_tokens (user_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_device_tokens_token
  ON public.device_tokens (token);

CREATE OR REPLACE FUNCTION update_device_token_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_device_tokens_updated_at
  BEFORE UPDATE ON public.device_tokens
  FOR EACH ROW EXECUTE FUNCTION update_device_token_updated_at();

-- 2. ROW LEVEL SECURITY
ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "device_tokens_insert_own"
  ON public.device_tokens FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "device_tokens_select_own"
  ON public.device_tokens FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "device_tokens_update_own"
  ON public.device_tokens FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "device_tokens_delete_own"
  ON public.device_tokens FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "device_tokens_service_role_all"
  ON public.device_tokens FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 3. UPDATED fn_notify_transaction (adds device_tokens fan-out)
CREATE OR REPLACE FUNCTION public.fn_notify_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_url     text;
  v_key     text;
  v_prefs   jsonb;
  v_enabled boolean;
  v_tokens  jsonb;
BEGIN
  SELECT decrypted_secret INTO v_url
    FROM vault.decrypted_secrets WHERE name = 'miliki_edge_function_url';
  SELECT decrypted_secret INTO v_key
    FROM vault.decrypted_secrets WHERE name = 'miliki_anon_key';

  IF v_url IS NULL OR v_key IS NULL THEN RETURN NEW; END IF;

  SELECT notification_preferences INTO v_prefs
    FROM public.profiles WHERE id = NEW.user_id;
  v_enabled := COALESCE((v_prefs->>'transaction_alerts')::boolean, true);

  IF NOT v_enabled THEN RETURN NEW; END IF;

  SELECT COALESCE(
    jsonb_agg(jsonb_build_object('token', token, 'platform', platform)),
    '[]'::jsonb
  )
  INTO v_tokens
  FROM public.device_tokens
  WHERE user_id = NEW.user_id AND is_active = true;

  PERFORM net.http_post(
    url     := v_url,
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer ' || v_key
    ),
    body    := jsonb_build_object(
      'mode',          'realtime',
      'category',      'transaction_alerts',
      'user_id',       NEW.user_id,
      'device_tokens', v_tokens,
      'context',       jsonb_build_object(
        'type',     NEW.type,
        'amount',   NEW.amount,
        'category', NEW.category
      )
    )
  );

  RETURN NEW;
END;
$$;

-- 4. COMMENTS
COMMENT ON TABLE public.device_tokens IS
  'FCM/APNs push tokens. One row per (user, device_fingerprint). '
  'Consumed by fn_notify_transaction → notify edge function for FCM fan-out.';

COMMENT ON COLUMN public.device_tokens.device_fingerprint IS
  'Stable per-install ID from @capacitor/device Device.getId().identifier. '
  'Ensures re-installs upsert rather than insert a duplicate row.';

COMMENT ON COLUMN public.device_tokens.platform IS
  'android | ios | web. Drives FCM vs APNs routing in the notify edge function.';

COMMENT ON COLUMN public.device_tokens.is_active IS
  'Set false by edge function when FCM returns registration-token-not-registered. '
  'Prevents stale fan-out without deleting audit history.';

COMMENT ON COLUMN public.profiles.notification_preferences IS
  'JSONB map of notification category toggles. '
  'Keys: goal_reminders, wealth_tips, transaction_alerts, miliki_updates, investment_alerts. '
  'Read by fn_notify_transaction trigger before firing alerts.';

COMMENT ON COLUMN public.profiles.mpesa_sync_enabled IS
  'True when user has enabled M-Pesa Auto-Sync. '
  'Native: triggers MilikiNative.readMpesaSms() bridge. '
  'Web: falls back to clipboard/manual paste flow.';

COMMENT ON COLUMN public.profiles.mpesa_last_synced_at IS
  'Timestamp of last successful M-Pesa sync. Updated by frontend after each sync run.';

