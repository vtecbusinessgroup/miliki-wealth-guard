import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  try {
    const payload = await req.json()

    // Smartpay sends a status and the reference we attached earlier
    if (payload.status === "completed" || payload.status === "Success" || payload.success === true) {
      const reference = payload.reference || payload.account_reference
      
      if (reference && reference.startsWith('MILIKI|')) {
        const [, userId, planKey] = reference.split('|')

        // Initialize Supabase Admin client to bypass Row Level Security rules
        const supabaseAdmin = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        let rank = 'Starter'
        if (planKey === 'wealth_builder') rank = 'Wealth Builder'
        if (planKey === 'financial_free') rank = 'Financial Free'

        // Upgrade the user in the database!
        await supabaseAdmin.from('profiles').update({
          plan: planKey,
          rank: rank,
          subscription_active: true
        }).eq('id', userId)
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})

