import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  try {
    // ── 1. Webhook secret verification ──────────────────────────
    // Set SMARTPAY_WEBHOOK_SECRET in your Supabase Edge Function secrets.
    // In SmartPay dashboard, configure the same value as your webhook secret.
    const webhookSecret = Deno.env.get('SMARTPAY_WEBHOOK_SECRET')
    if (webhookSecret) {
      const incomingSecret =
        req.headers.get('x-smartpay-secret') ||
        req.headers.get('x-webhook-secret') ||
        req.headers.get('authorization')?.replace('Bearer ', '')

      if (incomingSecret !== webhookSecret) {
        console.error('WEBHOOK: Unauthorized — secret mismatch')
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          headers: { 'Content-Type': 'application/json' },
          status: 401,
        })
      }
    }

    // ── 2. Parse payload ─────────────────────────────────────────
    const payload = await req.json()

    // LOG the full payload so you can confirm SmartPay's exact field names
    // in your Supabase Edge Function logs. Remove this log once confirmed.
    console.log('WEBHOOK PAYLOAD:', JSON.stringify(payload))

    // ── 3. Determine success ─────────────────────────────────────
    // SmartPay may use different casing/field names. We cover all known variants.
    const isSuccess =
      payload.status === 'completed'   ||
      payload.status === 'Completed'   ||
      payload.status === 'SUCCESS'     ||
      payload.status === 'Success'     ||
      payload.status === 'success'     ||
      payload.ResultCode === 0         ||   // Daraja-style passthrough
      payload.result_code === 0        ||
      payload.success === true

    if (!isSuccess) {
      console.log('WEBHOOK: Payment not successful, status =', payload.status ?? payload.ResultCode)
      return new Response(JSON.stringify({ received: true, upgraded: false }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // ── 4. Extract reference ─────────────────────────────────────
    // FIX: We sent the reference as "ref" in mpesa-stk, so SmartPay echoes
    // it back as "ref". The old code only checked "reference" and
    // "account_reference" — both undefined — so upgrades never ran.
    const reference =
      payload.ref              ||   // ← PRIMARY: matches what we sent
      payload.reference        ||   // fallback
      payload.account_reference||   // fallback
      payload.AccountReference      // Daraja-style fallback

    console.log('WEBHOOK: reference =', reference)

    if (!reference || !reference.startsWith('MILIKI|')) {
      console.warn('WEBHOOK: No valid MILIKI reference found in payload')
      return new Response(JSON.stringify({ received: true, upgraded: false }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // ── 5. Parse userId and planKey from reference ───────────────
    const parts = reference.split('|')
    if (parts.length !== 3) {
      console.error('WEBHOOK: Malformed reference:', reference)
      return new Response(JSON.stringify({ received: true, upgraded: false }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    const [, userId, planKey] = parts

    const VALID_PLANS = ['wealth_builder', 'financial_free']
    if (!VALID_PLANS.includes(planKey)) {
      console.error('WEBHOOK: Invalid planKey:', planKey)
      return new Response(JSON.stringify({ received: true, upgraded: false }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // ── 6. Map plan key → display rank ──────────────────────────
    const RANK_MAP: Record<string, string> = {
      wealth_builder: 'Wealth Builder',
      financial_free: 'Financial Free',
    }
    const rank = RANK_MAP[planKey]

    // ── 7. Extract amount paid for record-keeping ─────────────────
    const amountPaid =
      payload.amount          ||
      payload.Amount          ||
      payload.TransAmount     ||
      null

    // ── 8. Supabase admin client (bypasses RLS) ──────────────────
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // ── 9. Upgrade the profile ───────────────────────────────────
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({
        plan:                planKey,
        rank:                rank,
        subscription_active: true,
        // Optional: record when this renewal is due (30 days from now)
        subscription_expires_at: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ).toISOString(),
      })
      .eq('id', userId)

    if (updateError) {
      console.error('WEBHOOK: Profile update failed:', updateError.message)
      // Still return 200 so SmartPay doesn't retry indefinitely on a DB error.
      // You can set up a retry queue separately if needed.
      return new Response(JSON.stringify({ received: true, upgraded: false, error: updateError.message }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // ── 10. Log transaction for audit trail ──────────────────────
    // Optional but strongly recommended — requires a "payment_logs" table.
    // CREATE TABLE payment_logs (
    //   id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    //   user_id uuid REFERENCES profiles(id),
    //   plan_key text,
    //   amount numeric,
    //   reference text,
    //   created_at timestamptz DEFAULT now()
    // );
    await supabaseAdmin.from('payment_logs').insert({
      user_id:   userId,
      plan_key:  planKey,
      amount:    amountPaid,
      reference: reference,
    }).then(({ error }) => {
      if (error) console.warn('WEBHOOK: Could not log payment (non-fatal):', error.message)
    })

    console.log(`WEBHOOK: ✅ User ${userId} upgraded to ${planKey}`)

    return new Response(JSON.stringify({ received: true, upgraded: true }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error: any) {
    console.error('WEBHOOK: Unhandled error:', error.message)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
