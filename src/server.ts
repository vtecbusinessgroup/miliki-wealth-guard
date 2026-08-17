// server.ts
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
// We need to import createClient for Supabase Admin on the server side
import { createClient } from '@supabase/supabase-js';

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: any, ctx: any) {
    const url = new URL(request.url);

    // ✅ Step 1: NEW - SmartPay Webhook Handler
    if (url.pathname === "/api/payments/webhook" && request.method === "POST") {
      try {
        // 1. Parse incoming JSON from SmartPay
        const body = await request.json();
        console.log("[Webhook] Received payment update:", body);

        // 2. Check if payment was successful (SmartPay returns { success: true })
        // IMPORTANT: Verify the exact field names from SmartPay's documentation 
        // (based on their examples, they use 'success' boolean and 'phone'/'amount' strings/numbers)
        if (body.success !== true) {
          return new Response(JSON.stringify({ received: true, action: "ignored_failure" }), { status: 200 });
        }

        // 3. Extract data to determine which user and plan
        // SmartPay returns 'phone' and 'amount' in their API responses. 
        // Ensure your SmartPay dashboard sends these in the webhook callback.
        const phone = body.phone; // e.g., "254712345678"
        const amount = body.amount; // e.g., 249

        if (!phone || !amount) {
          console.error("[Webhook] Missing phone or amount in webhook payload");
          return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
        }

        // 4. Map the amount to the corresponding plan key
        const MONTHLY_PRICES = { wealth_builder: 249, financial_free: 499 };
        const ANNUAL_PRICES  = { wealth_builder: 2490, financial_free: 4990 };
        let planKey: string | null = null;

        if (amount === MONTHLY_PRICES.wealth_builder || amount === ANNUAL_PRICES.wealth_builder) {
          planKey = "wealth_builder";
        } else if (amount === MONTHLY_PRICES.financial_free || amount === ANNUAL_PRICES.financial_free) {
          planKey = "financial_free";
        }

        if (!planKey) {
          console.error(`[Webhook] Invalid amount received: KES ${amount}`);
          return new Response(JSON.stringify({ error: "Invalid amount" }), { status: 400 });
        }

        // 5. Update Supabase using the Service Role Key (Bypasses RLS)
        const supabaseAdmin = createClient(
          env.SUPABASE_URL || process.env.SUPABASE_URL!,
          env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!,
          { auth: { persistSession: false } }
        );

        // Find the user by phone number and update their plan
        // NOTE: Ensure your `profiles` table has a `phone` column!
        const { error: updateError } = await supabaseAdmin
          .from('profiles')
          .update({ plan: planKey })
          .eq('phone', phone);

        if (updateError) {
          console.error("[Webhook] Supabase update error:", updateError);
          throw new Error("Supabase update failed");
        }

        console.log(`[Webhook] Successfully upgraded user ${phone} to ${planKey}!`);
        return new Response(JSON.stringify({ success: true, message: "Plan upgraded" }), { status: 200 });

      } catch (error) {
        console.error("[Webhook] Error processing payment:", error);
        return new Response(JSON.stringify({ success: false, message: "Internal Server Error" }), { status: 500 });
      }
    }

    // ✅ Step 2: Serve static assets directly from Cloudflare ASSETS
    if (url.pathname.startsWith("/assets/")) {
      return env.ASSETS.fetch(request);
    }

    // ✅ Step 3: NEW - Handle SmartPay Payment Proxy (Initiate STK Push)
    if (url.pathname === "/api/payments/initiate" && request.method === "POST") {
      try {
        const body = await request.json();
        const { phone, plan, billing } = body;

        // 1. Clean and format phone number to 2547XXXXXXXX
        let cleaned = phone.replace(/[^0-9]/g, "");
        if (cleaned.startsWith("0")) cleaned = "254" + cleaned.slice(1);
        else if (cleaned.startsWith("7")) cleaned = "254" + cleaned;

        // 2. Calculate price based on plan and billing
        const MONTHLY_PRICES = { wealth_builder: 249, financial_free: 499 };
        const ANNUAL_PRICES  = { wealth_builder: 2490, financial_free: 4990 };
        let amount = 0;
        if (billing === "monthly") amount = MONTHLY_PRICES[plan as keyof typeof MONTHLY_PRICES] || 0;
        else amount = ANNUAL_PRICES[plan as keyof typeof ANNUAL_PRICES] || 0;

        if (amount === 0) return new Response(JSON.stringify({ success: false, message: "Invalid plan or billing selected" }), { status: 400 });

        // 3. Generate unique reference
        const ref = `MK-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

        // 4. Construct SmartPay Payload
        const payload = {
          phone: cleaned,
          amount,
          ref,
          desc: `MILIKI ${plan}`,
        };

        // 5. Send request to SmartPay securely
        const smartPayRes = await fetch("https://api.smartpaypesa.com/v1/stk/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${env.SMARTPAY_API_KEY}`,
          },
          body: JSON.stringify(payload),
        });

        // 6. Pass the exact JSON response from SmartPay back to the frontend
        const jsonData = await smartPayRes.json();
        return new Response(JSON.stringify(jsonData), {
          status: smartPayRes.status,
          headers: { "Content-Type": "application/json" },
        });

      } catch (error) {
        console.error("Payment Init Error:", error);
        return new Response(JSON.stringify({ success: false, message: "Internal server error processing payment" }), { status: 500 });
      }
    }

    // ✅ Step 4: For all other routes, run the SSR handler.
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};