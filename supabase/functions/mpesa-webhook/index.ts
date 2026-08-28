import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  try {
    const payload = await req.json()

    // Robust success check (handles all SmartPay variants)
    const success =
      payload.status === "completed" ||
      payload.status === "success" ||
      payload.status === "Success" ||
      payload.status === "successful" ||
      payload.success === true ||
      payload.ResultCode === "0" ||
      payload.resultCode === "0" ||
      payload.transactionStatus === "success"

    if (!success) {
      return new Response(JSON.stringify({ received: true }), {
        headers: { 'Content-Type': 'application/json' },
        status: 200, // Always return 200 to stop retries
      })
    }

    const reference = payload.reference || payload.account_reference || payload.accountRef

    if (reference && reference.startsWith('MILIKI|')) {
      const [, userId, planKey] = reference.split('|')

      // Use Service Role to bypass RLS
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      )

      let rank = 'Starter'
      if (planKey === 'wealth_builder') rank = 'Wealth Builder'
      if (planKey === 'financial_free') rank = 'Financial Free'

      // 🔥 Update ONLY the fields that exist in your profiles table
      const { error } = await supabaseAdmin.from('profiles').update({
        plan: planKey,
        rank: rank,
        // subscription_active: true   <-- REMOVED (column doesn't exist)
      }).eq('id', userId)

      if (error) {
        console.error('Update failed:', error)
        return new Response(JSON.stringify({ error: error.message }), {
          headers: { 'Content-Type': 'application/json' },
          status: 500,
        })
      }

      console.log(`✅ Plan updated to ${planKey} for user ${userId}`)
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error: any) {
    console.error('Webhook error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})