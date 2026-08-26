# MILIKI × SmartPay Pesa — Integration Guide

## 1. Set Secrets (run once)

```bash
# Your SmartPay Bearer token (from the API tab in your SmartPay dashboard)
supabase secrets set SMARTPAY_API_KEY=your_smartpay_api_key_here

# Verify it was stored
supabase secrets list
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically
by the Supabase runtime — you do NOT need to set them manually.

---

## 2. Deploy Both Edge Functions

```bash
# STK Push initiator (called by the app)
supabase functions deploy mpesa-stk --no-verify-jwt

# Webhook receiver (called by SmartPay)
supabase functions deploy mpesa-webhook --no-verify-jwt
```

`--no-verify-jwt` is required because:
- `mpesa-stk` verifies the JWT manually (so it can read user.id / user.email).
- `mpesa-webhook` has no JWT at all — SmartPay calls it directly.

---

## 3. Add the `profiles` Table Columns (if missing)

Run this in the Supabase SQL editor:

```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS plan                TEXT    DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS rank                INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS property_limit      INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS api_limit           INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sms_limit           INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subscription_active BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_payment_code   TEXT,
  ADD COLUMN IF NOT EXISTS last_payment_at     TIMESTAMPTZ;
```

---

## 4. Set Your Project Ref in the App

In `SubscriptionScreen.tsx`, set:

```ts
const SUPABASE_PROJECT_REF = 'abcdefghijklmnop'; // your actual ref
```

Or better, put it in `.env`:

```
EXPO_PUBLIC_SUPABASE_PROJECT_REF=abcdefghijklmnop
```

---

## 5. Test the Integration

### Ping SmartPay (optional sanity check)
```bash
curl https://api.smartpaypesa.com/v1/ping
# Expected: {"success":true,"message":"pong"}
```

### Test the STK function locally
```bash
supabase functions serve mpesa-stk

curl -X POST http://localhost:54321/functions/v1/mpesa-stk \
  -H "Authorization: Bearer <your-user-jwt>" \
  -H "Content-Type: application/json" \
  -d '{"phone":"254712345678","amount":499,"planKey":"wealth_builder"}'
```

### Simulate a webhook (test the upgrade path)
```bash
supabase functions serve mpesa-webhook

curl -X POST http://localhost:54321/functions/v1/mpesa-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "success":    true,
    "status":     "completed",
    "reference":  "MILIKI|<your-user-id>|wealth_builder",
    "amount":     499,
    "phone":      "254712345678",
    "mpesa_code": "TESTCODE123",
    "message":    "The service request is processed successfully."
  }'
```

Then check that the `profiles` row for your user now shows
`plan = 'wealth_builder'` and `subscription_active = true`.

---

## 6. How the Reference Field Works

The STK function encodes:
```
reference = "MILIKI|<userId>|<planKey>"
```

This appears on the M-Pesa receipt (visible to the user) **and** is echoed
back in the SmartPay webhook. The webhook function splits it to identify
which user to upgrade without any extra DB lookups.

---

## 7. What Happens End-to-End

```
User taps "Pay Now"
    │
    ▼
SubscriptionScreen.tsx
  POST /functions/v1/mpesa-stk
  { phone, amount, planKey }
    │
    ▼
mpesa-stk/index.ts
  1. Verifies Supabase JWT → gets userId
  2. POSTs to SmartPay STK endpoint
  3. Returns { success: true, message: "Check your phone…" }
    │
    ▼ (async — user enters PIN on their phone)
SmartPay Pesa
  POSTs result to WEBHOOK_URL
    │
    ▼
mpesa-webhook/index.ts
  1. Checks status === "completed"
  2. Parses reference → userId + planKey
  3. Updates profiles table (admin client, bypasses RLS)
  4. Returns 200 OK to SmartPay
```

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Button stays on "Processing…" | fetch() threw / no catch | Already fixed — catch always calls `setProcessing(false)` |
| `notify.error is not a function` | old code | Fixed — all calls now use `notify.warning()` |
| STK Push returns 401 | Wrong/missing API key | Re-run `supabase secrets set SMARTPAY_API_KEY=…` |
| Webhook fires but profile not updated | Column name mismatch | Check SQL schema vs `PLAN_CONFIG` field names |
| SmartPay keeps retrying webhook | Function returning 4xx/5xx | All error paths now return 200 OK |
