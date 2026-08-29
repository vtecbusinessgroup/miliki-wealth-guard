import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    // ── 1. Auth: verify the calling user is logged in ────────────
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('Missing Authorization header')

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    // ── 2. Parse and validate request body ──────────────────────
    const { phone, amount, planKey } = await req.json()

    if (!phone || !amount || !planKey) {
      throw new Error('Missing required fields: phone, amount, planKey')
    }

    const VALID_PLANS = ['wealth_builder', 'financial_free']
    if (!VALID_PLANS.includes(planKey)) {
      throw new Error(`Invalid planKey: ${planKey}`)
    }

    // ── 3. Validate API key is configured ────────────────────────
    const SMARTPAY_API_KEY = Deno.env.get('SMARTPAY_API_KEY')
    if (!SMARTPAY_API_KEY) throw new Error('Payment gateway not configured')

    // ── 4. Normalize phone to 254XXXXXXXXX format ────────────────
    let formattedPhone = phone.replace(/[^0-9]/g, '').trim()
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '254' + formattedPhone.slice(1)
    } else if (formattedPhone.startsWith('7') || formattedPhone.startsWith('1')) {
      formattedPhone = '254' + formattedPhone
    }
    // If it already starts with 254, leave it as-is
    if (!formattedPhone.startsWith('254') || formattedPhone.length !== 12) {
      throw new Error('Invalid Kenyan phone number. Use format: 0712345678')
    }

    // ── 5. Build reference and webhook URL ───────────────────────
    // Format: MILIKI|<userId>|<planKey>
    // This exact string is what the webhook parses to identify who to upgrade.
    const reference  = `MILIKI|${user.id}|${planKey}`
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/mpesa-webhook`

    console.log(`STK: Initiating for user ${user.id}, plan ${planKey}, phone ${formattedPhone}`)
    console.log(`STK: Reference = ${reference}`)
    console.log(`STK: Webhook URL = ${webhookUrl}`)

    // ── 6. Call SmartPay STK Push API ────────────────────────────
    // IMPORTANT: We use "ref" (not "reference") because that's what SmartPay
    // accepts per their docs. The webhook reads "payload.ref" to match.
    const smartpayRes = await fetch('https://api.smartpaypesa.com/v1/stk/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SMARTPAY_API_KEY}`,
      },
      body: JSON.stringify({
        phone:        formattedPhone,
        amount:       amount,
        ref:          reference,       // ← "ref" is what SmartPay echoes back in the webhook
        desc:         'MILIKI Upgrade',
        callback_url: webhookUrl,
      }),
    })

    const smartpayData = await smartpayRes.json()
    console.log('STK: SmartPay response:', JSON.stringify(smartpayData))

    if (!smartpayRes.ok) {
      throw new Error(
        smartpayData.message || smartpayData.error || `SmartPay API error (${smartpayRes.status})`
      )
    }

    // ── 7. Success ───────────────────────────────────────────────
    return new Response(
      JSON.stringify({ success: true, message: 'STK Push sent successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    console.error('STK: Error:', error.message)
    return new Response(
      JSON.stringify({ success: false, message: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    )
  }
})
