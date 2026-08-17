// server.ts
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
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

    // ✅ Webhook Handler (SmartPay calls this after successful M-Pesa transaction)
    if (url.pathname === "/api/payments/webhook" && request.method === "POST") {
      try {
        const body = await request.json();
        console.log("[Webhook] Received:", JSON.stringify(body));

        if (body.success !== true) {
          return new Response(JSON.stringify({ received: true, action: "ignored_failure" }), { status: 200 });
        }

        const phone = body.phone; // Must be "2547XXXXXXXX"
        const amount = body.amount;

        if (!phone || !amount) {
          console.error("[Webhook] Missing phone or amount");
          return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
        }

        const MONTHLY_PRICES = { wealth_builder: 249, financial_free: 499 };
        const ANNUAL_PRICES  = { wealth_builder: 2490, financial_free: 4990 };
        let planKey: string | null = null;

        if (amount === MONTHLY_PRICES.wealth_builder || amount === ANNUAL_PRICES.wealth_builder) planKey = "wealth_builder";
        else if (amount === MONTHLY_PRICES.financial_free || amount === ANNUAL_PRICES.financial_free) planKey = "financial_free";

        if (!planKey) {
          console.error(`[Webhook] Invalid amount: KES ${amount}`);
          return new Response(JSON.stringify({ error: "Invalid amount" }), { status: 400 });
        }

        // ✅ Update Supabase using the Service Role Key
        const supabaseAdmin = createClient(
          env.SUPABASE_URL,
          env.SUPABASE_SERVICE_ROLE_KEY,
          { auth: { persistSession: false } }
        );

        const { error: updateError } = await supabaseAdmin
          .from('profiles')
          .update({ plan: planKey })
          .eq('phone', phone);

        if (updateError) {
          console.error("[Webhook] Supabase update error:", updateError);
          throw new Error("Supabase update failed");
        }

        console.log(`[Webhook] ✅ Successfully upgraded user ${phone} to ${planKey}!`);
        return new Response(JSON.stringify({ success: true, message: "Plan upgraded" }), { status: 200 });

      } catch (error) {
        console.error("[Webhook] Error processing payment:", error);
        return new Response(JSON.stringify({ success: false, message: "Internal Server Error" }), { status: 500 });
      }
    }

    // ✅ Serve static assets
    if (url.pathname.startsWith("/assets/")) {
      return env.ASSETS.fetch(request);
    }

    // ✅ Initiate Payment Proxy (FIXED with LOGGING)
    if (url.pathname === "/api/payments/initiate" && request.method === "POST") {
      try {
        const body = await request.json();
        const { phone, plan, billing } = body;

        let cleaned = phone.replace(/[^0-9]/g, "");
        if (cleaned.startsWith("0")) cleaned = "254" + cleaned.slice(1);
        else if (cleaned.startsWith("7")) cleaned = "254" + cleaned;

        let amount = 0;
        if (billing === "monthly") amount = MONTHLY_PRICES[plan as keyof typeof MONTHLY_PRICES] || 0;
        else amount = ANNUAL_PRICES[plan as keyof typeof ANNUAL_PRICES] || 0;

        if (amount === 0) return new Response(JSON.stringify({ success: false, message: "Invalid plan" }), { status: 400 });

        const ref = `MK-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const payload = { phone: cleaned, amount, ref, desc: `MILIKI ${plan}` };

        const smartPayRes = await fetch("https://api.smartpaypesa.com/v1/stk/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${env.SMARTPAY_API_KEY}`,
          },
          body: JSON.stringify(payload),
        });

        const jsonData = await smartPayRes.json();

        // 🟢 CRITICAL: Log the exact error from SmartPay to Cloudflare console
        if (!jsonData.success) {
          console.error("🛑 SmartPay Error Details:", JSON.stringify(jsonData));
        } else {
          console.log("✅ SmartPay STK Push initiated:", ref);
        }

        return new Response(JSON.stringify(jsonData), {
          status: smartPayRes.status,
          headers: { "Content-Type": "application/json" },
        });

      } catch (error) {
        console.error("Payment Init Error:", error);
        return new Response(JSON.stringify({ success: false, message: "Internal server error" }), { status: 500 });
      }
    }

    // ✅ Run the SSR handler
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