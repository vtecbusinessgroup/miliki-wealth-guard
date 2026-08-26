# MILIKI AI — Setup & Deployment Guide

## 1. Set Supabase Secrets

Run these commands in your terminal (requires Supabase CLI linked to your project):

```bash
# Required for email reports
supabase secrets set RESEND_API_KEY=re_your_api_key_here

# Required for AI chat (get from Google AI Studio)
supabase secrets set GEMINI_API_KEY=AIza_your_key_here

# Verify secrets are set
supabase secrets list
```

---

## 2. Deploy Edge Functions

```bash
# Deploy email report function
supabase functions deploy email-financial-report

# Deploy AI chat function
supabase functions deploy mali-chat
```

---

## 3. Frontend .env

Add to your `.env` (or `.env.local`):

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

---

## 4. Required Supabase Table Schema

Ensure these tables exist in your Supabase project:

```sql
-- profiles table (extend if already exists)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS net_worth NUMERIC DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS wealth_score INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_plan TEXT DEFAULT 'Starter';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio JSONB DEFAULT '[]';

-- budgets table
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  monthly_income NUMERIC DEFAULT 0,
  total_spent NUMERIC DEFAULT 0,
  expense_categories JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- goals table
CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount NUMERIC DEFAULT 0,
  current_amount NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS policies
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own budgets" ON budgets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users read own goals" ON goals FOR SELECT USING (auth.uid() = user_id);
```

---

## 5. Resend Domain Setup

If using `reports@vtecgroup.co.ke`:
1. Go to resend.com → Domains → Add Domain
2. Add the DNS records Resend gives you to your domain registrar
3. Wait for verification (usually < 5 minutes)
4. Update `from:` in `email-financial-report/index.ts` to `MILIKI AI <reports@vtecgroup.co.ke>`

Until verified, `onboarding@resend.dev` works for testing.

---

## 6. Gemini Model Notes

The function uses `gemini-2.5-flash`. If you hit quota limits, swap to:
- `gemini-2.5-flash-lite` — faster, cheaper, still excellent
- `gemini-1.5-flash` — fallback for high-volume

Change the model string in `mali-chat/index.ts` line:
```ts
const url = `...models/gemini-2.5-flash:generateContent?key=...`
```
