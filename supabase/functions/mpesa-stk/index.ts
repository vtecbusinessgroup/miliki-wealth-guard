/**
 * supabase/functions/mpesa-stk/index.ts
 *
 * Receives a checkout request from the MILIKI app, validates the JWT,
 * then fires an STK Push via the SmartPay Pesa REST API.
 *
 * Environment variables required (set via Supabase CLI):
 *   SMARTPAY_API_KEY          – your SmartPay Bearer token
 *   SUPABASE_URL              – injected automatically by the runtime
 *   SUPABASE_ANON_KEY         – injected automatically by the runtime
 *
 * Deploy:
 *   supabase functions deploy mpesa-stk --no-verify-jwt
 *   (JWT is verified manually below so we can extract the user ID)
 */

import { serve }        from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// ─── Constants ────────────────────────────────────────────────────────────────

const SMARTPAY_STK_URL =
  'https://api.smartpaypesa.com/v1/stk/push';

// Your Supabase project's public URL — used to build the webhook callback URL.
// The runtime injects SUPABASE_URL automatically; fall back just in case.
const SUPABASE_URL      = Deno.env.get('SUPABASE_URL')      ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SMARTPAY_API_KEY  = Deno.env.get('SMARTPAY_API_KEY')  ?? '';

// The webhook function that SmartPay will POST the result to
const WEBHOOK_URL = `${SUPABASE_URL}/functions/v1/mpesa-webhook`;

// ─── CORS headers (adjust origin to your app's domain in production) ──────────

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

// ─── Helper ───────────────────────────────────────────────────────────────────

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

// ─── Handler ──────────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (req.method !== 'POST') {
    return json({ success: false, message: 'Method not allowed' }, 405);
  }

  // ── 1. Validate environment ────────────────────────────────────────────────
  if (!SMARTPAY_API_KEY) {
    console.error('[mpesa-stk] SMARTPAY_API_KEY is not set');
    return json({ success: false, message: 'Payment gateway not configured.' }, 500);
  }

  // ── 2. Authenticate the caller via Supabase JWT ────────────────────────────
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return json({ success: false, message: 'Missing authorization token.' }, 401);
  }

  const jwt = authHeader.replace('Bearer ', '');

  // Create a Supabase client that impersonates the calling user
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    console.error('[mpesa-stk] Auth error:', userError?.message);
    return json({ success: false, message: 'Unauthorized.' }, 401);
  }

  const userId    = user.id;
  const userEmail = user.email ?? '';

  // ── 3. Parse & validate request body ──────────────────────────────────────
  let body: { phone?: string; amount?: number; planKey?: string };
  try {
    body = await req.json();
  } catch {
    return json({ success: false, message: 'Invalid JSON body.' }, 400);
  }

  const { phone, amount, planKey } = body;

  if (!phone || !amount || !planKey) {
    return json({ success: false, message: 'phone, amount, and planKey are required.' }, 400);
  }

  // Phone must be 2547XXXXXXXX or 2541XXXXXXXX (12 digits)
  if (!/^254[17]\d{8}$/.test(phone)) {
    return json({ success: false, message: 'Invalid phone number format. Use 2547XXXXXXXX.' }, 400);
  }

  if (amount < 1) {
    return json({ success: false, message: 'Amount must be at least KES 1.' }, 400);
  }

  // ── 4. Build the SmartPay STK Push payload ─────────────────────────────────
  //
  // SmartPay reference field: encode userId + planKey so the webhook can
  // identify who to upgrade without any extra database lookup.
  // Format: "MILIKI|<userId>|<planKey>"  (pipe-separated, max ~100 chars)
  //
  const reference = `MILIKI|${userId}|${planKey}`;

  const smartpayPayload = {
    phone,                          // 2547XXXXXXXX
    amount,                         // integer, KES
    reference,                      // visible on M-Pesa receipt & webhook metadata
    description: `MILIKI ${planKey.replace(/_/g, ' ')} subscription`,
    callback_url: WEBHOOK_URL,      // SmartPay POSTs result here
    // notify_email and notify_phone can be omitted; SmartPay will use
    // whatever you configured on the API account's notification settings.
  };

  console.log('[mpesa-stk] Initiating STK Push', {
    userId,
    planKey,
    phone: phone.slice(0, 7) + '…',   // partial log — never log full phone
    amount,
  });

  // ── 5. Call SmartPay ───────────────────────────────────────────────────────
  let smartpayRes: Response;
  try {
    smartpayRes = await fetch(SMARTPAY_STK_URL, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${SMARTPAY_API_KEY}`,
      },
      body: JSON.stringify(smartpayPayload),
    });
  } catch (networkErr) {
    console.error('[mpesa-stk] Network error reaching SmartPay:', networkErr);
    return json(
      { success: false, message: 'Could not reach payment gateway. Try again later.' },
      502,
    );
  }

  let smartpayData: Record<string, unknown>;
  try {
    smartpayData = await smartpayRes.json();
  } catch {
    console.error('[mpesa-stk] SmartPay returned non-JSON response, status:', smartpayRes.status);
    return json({ success: false, message: 'Unexpected response from payment gateway.' }, 502);
  }

  if (!smartpayRes.ok || smartpayData.success === false) {
    console.error('[mpesa-stk] SmartPay rejected the request:', smartpayData);
    return json(
      {
        success: false,
        message: (smartpayData.message as string) ?? 'Payment initiation failed.',
      },
      smartpayRes.status,
    );
  }

  // ── 6. Return success to the app ──────────────────────────────────────────
  // The payment is NOT complete yet — the user still needs to enter their PIN.
  // The webhook will fire once they do.
  return json({
    success:   true,
    message:   'STK Push sent. Please check your phone and enter your M-Pesa PIN.',
    reference,
    // Forward any tracking ID SmartPay returns (field name varies)
    trackingId: smartpayData.transaction_id ?? smartpayData.id ?? null,
  });
});
