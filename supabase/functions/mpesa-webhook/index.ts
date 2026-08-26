/**
 * supabase/functions/mpesa-webhook/index.ts
 *
 * Receives the payment result callback from SmartPay Pesa.
 * On success, upgrades the user's plan in the `profiles` table.
 *
 * Environment variables required:
 *   SUPABASE_URL               – injected automatically by the runtime
 *   SUPABASE_SERVICE_ROLE_KEY  – injected automatically by the runtime
 *
 * Deploy:
 *   supabase functions deploy mpesa-webhook --no-verify-jwt
 *   (SmartPay calls this endpoint — no user JWT is present)
 */

import { serve }        from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// ─── Environment ──────────────────────────────────────────────────────────────

const SUPABASE_URL               = Deno.env.get('SUPABASE_URL')               ?? '';
const SUPABASE_SERVICE_ROLE_KEY  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')  ?? '';

// ─── Plan → profile field mapping ────────────────────────────────────────────
//
// Adjust these values to match your actual plans and RLS columns.
// `rank` is used for ordering / display; adjust as needed.
// `property_limit` / `api_limit` / `sms_limit` should match your schema.

type PlanKey = 'wealth_builder' | 'empire' | 'enterprise';

interface PlanProfile {
  plan:            PlanKey;
  rank:            number;
  property_limit:  number;
  api_limit:       number;
  sms_limit:       number;
  subscription_active: boolean;
}

const PLAN_CONFIG: Record<PlanKey, PlanProfile> = {
  wealth_builder: {
    plan:                'wealth_builder',
    rank:                1,
    property_limit:      5,
    api_limit:           0,        // no API access on this tier
    sms_limit:           200,
    subscription_active: true,
  },
  empire: {
    plan:                'empire',
    rank:                2,
    property_limit:      20,
    api_limit:           5000,
    sms_limit:           1000,
    subscription_active: true,
  },
  enterprise: {
    plan:                'enterprise',
    rank:                3,
    property_limit:      999999,   // effectively unlimited
    api_limit:           999999,
    sms_limit:           999999,
    subscription_active: true,
  },
};

// ─── Helper ───────────────────────────────────────────────────────────────────

function ok(message = 'OK') {
  return new Response(JSON.stringify({ success: true, message }), {
    status:  200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function err(message: string, status = 400) {
  return new Response(JSON.stringify({ success: false, message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// ─── Parse the reference field ───────────────────────────────────────────────
// Format set in mpesa-stk: "MILIKI|<userId>|<planKey>"

function parseReference(ref: string): { userId: string; planKey: PlanKey } | null {
  const parts = ref.split('|');
  if (parts.length !== 3 || parts[0] !== 'MILIKI') return null;
  const [, userId, planKey] = parts;
  if (!userId || !(planKey in PLAN_CONFIG)) return null;
  return { userId, planKey: planKey as PlanKey };
}

// ─── Handler ──────────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  // SmartPay sends POST; ignore anything else gracefully
  // (return 200 so SmartPay doesn't retry on a 405)
  if (req.method !== 'POST') {
    return ok('Nothing to do');
  }

  // ── 1. Parse the webhook payload ──────────────────────────────────────────
  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    console.error('[mpesa-webhook] Could not parse JSON body');
    // Return 200 anyway — a 4xx would cause SmartPay to retry forever
    return ok('Bad body — ignored');
  }

  console.log('[mpesa-webhook] Received payload:', JSON.stringify(payload));

  // ── 2. Check payment status ───────────────────────────────────────────────
  //
  // SmartPay Pesa callback payload shape (based on their API docs):
  //
  //   {
  //     "success":     true,
  //     "status":      "completed",   // or "failed" / "cancelled"
  //     "reference":   "MILIKI|<uid>|<plan>",
  //     "amount":      499,
  //     "phone":       "254712345678",
  //     "mpesa_code":  "QGH1234XYZ",
  //     "message":     "The service request is processed successfully."
  //   }
  //
  // Adjust field names if SmartPay uses different keys once you test live.

  const status    = (payload.status    as string | undefined) ?? '';
  const reference = (payload.reference as string | undefined) ?? '';

  if (status !== 'completed') {
    // Payment failed or was cancelled — log and acknowledge without acting
    console.log(`[mpesa-webhook] Payment not completed. Status: "${status}". Ref: "${reference}"`);
    return ok('Payment not completed — no action taken');
  }

  // ── 3. Parse the reference to get userId + planKey ────────────────────────
  const parsed = parseReference(reference);
  if (!parsed) {
    console.error('[mpesa-webhook] Unrecognised reference format:', reference);
    return ok('Unrecognised reference — ignored');
  }

  const { userId, planKey } = parsed;
  const profileUpdate       = PLAN_CONFIG[planKey];

  console.log(`[mpesa-webhook] Upgrading user ${userId} to plan "${planKey}"`);

  // ── 4. Update profiles using the service-role client (bypasses RLS) ───────
  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { error: updateError } = await adminClient
    .from('profiles')
    .update({
      plan:                profileUpdate.plan,
      rank:                profileUpdate.rank,
      property_limit:      profileUpdate.property_limit,
      api_limit:           profileUpdate.api_limit,
      sms_limit:           profileUpdate.sms_limit,
      subscription_active: profileUpdate.subscription_active,
      // Record the M-Pesa transaction code for receipts / audits
      last_payment_code:   (payload.mpesa_code as string | undefined) ?? null,
      last_payment_at:     new Date().toISOString(),
    })
    .eq('id', userId);

  if (updateError) {
    // Log the error but still return 200 so SmartPay doesn't flood us with retries.
    // You should set up an alerting/monitoring system to catch these failures.
    console.error('[mpesa-webhook] DB update failed:', updateError.message);
    return ok('DB error logged — acknowledged');
  }

  console.log(`[mpesa-webhook] ✅ User ${userId} successfully upgraded to "${planKey}"`);
  return ok('Plan upgraded successfully');
});
