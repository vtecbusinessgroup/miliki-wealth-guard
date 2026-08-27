import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('Missing Authorization header')

    // Create Supabase client to verify the user
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    const { phone, amount, planKey } = await req.json()

    const SMARTPAY_API_KEY = Deno.env.get('SMARTPAY_API_KEY')
    if (!SMARTPAY_API_KEY) throw new Error('Payment gateway not configured')

    // Format phone to 2547XXXXXXXX
    let formattedPhone = phone.replace('+', '').trim()
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '254' + formattedPhone.slice(1)
    }

    // Embed the User ID and Plan into the reference so the webhook knows who to upgrade!
    const reference = `MILIKI|${user.id}|${planKey}`
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/mpesa-webhook`

    // NOTE: Double-check the exact SmartPay endpoint in your Developer API docs
    const smartpayRes = await fetch('https://api.smartpaypesa.com/v1/stk/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SMARTPAY_API_KEY}`
      },
      body: JSON.stringify({
        phone_number: formattedPhone,
        amount: amount,
        reference: reference,
        callback_url: webhookUrl,
        description: `MILIKI Upgrade - ${planKey}`
      })
    })

    const smartpayData = await smartpayRes.json()

    if (!smartpayRes.ok) {
       throw new Error(smartpayData.message || 'SmartPay API error')
    }

    return new Response(JSON.stringify({ success: true, message: 'STK Push sent successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: any) {
    return new Response(JSON.stringify({ success: false, message: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})

