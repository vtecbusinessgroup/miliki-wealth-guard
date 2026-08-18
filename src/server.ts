// server.ts
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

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

// ── Supabase Edge Function URLs ────────────────────────────────
const SUPABASE_FUNCTIONS_URL = "https://bqeffpcdryvdurfzkjyu.supabase.co/functions/v1";

export default {
  async fetch(request: Request, env: any, ctx: any) {
    const url = new URL(request.url);

    // ── Serve static assets ──────────────────────────────────────
    if (url.pathname.startsWith("/assets/")) {
      return env.ASSETS.fetch(request);
    }

    // ── Proxy: Initiate Payment → Supabase Edge Function ─────────
    // The frontend calls /api/payments/initiate (relative URL).
    // We forward the full request to the Supabase Edge Function,
    // passing the Authorization header through so JWT verification works.
    if (url.pathname === "/api/payments/initiate" && request.method === "POST") {
      try {
        const authHeader = request.headers.get("Authorization") ?? "";
        const body       = await request.text();

        const upstreamRes = await fetch(`${SUPABASE_FUNCTIONS_URL}/initiate-payment`, {
          method: "POST",
          headers: {
            "Content-Type":  "application/json",
            "Authorization": authHeader,
            "apikey":        env.VITE_SUPABASE_ANON_KEY ?? "",
          },
          body,
        });

        const responseBody = await upstreamRes.text();

        console.log(
          upstreamRes.ok
            ? `[initiate-payment proxy] ✅ ${upstreamRes.status}`
            : `[initiate-payment proxy] 🛑 ${upstreamRes.status}: ${responseBody}`,
        );

        return new Response(responseBody, {
          status:  upstreamRes.status,
          headers: { "Content-Type": "application/json" },
        });

      } catch (error) {
        console.error("[initiate-payment proxy] Unexpected error:", error);
        return new Response(
          JSON.stringify({ success: false, message: "Payment gateway unreachable" }),
          { status: 502, headers: { "Content-Type": "application/json" } },
        );
      }
    }

    // ── Proxy: SmartPay Webhook → Supabase Edge Function ─────────
    // SmartPay calls /api/payments/webhook on your Cloudflare domain.
    // We forward it to the Supabase Edge Function which handles the
    // DB update. The Edge Function has verify_jwt=false so no token needed.
    if (url.pathname === "/api/payments/webhook" && request.method === "POST") {
      try {
        const body = await request.text();

        console.log("[webhook proxy] Forwarding SmartPay callback to Supabase Edge Function");

        const upstreamRes = await fetch(`${SUPABASE_FUNCTIONS_URL}/smartpay-webhook`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey":       env.VITE_SUPABASE_ANON_KEY ?? "",
          },
          body,
        });

        const responseBody = await upstreamRes.text();

        console.log(
          upstreamRes.ok
            ? `[webhook proxy] ✅ ${upstreamRes.status}: ${responseBody}`
            : `[webhook proxy] 🛑 ${upstreamRes.status}: ${responseBody}`,
        );

        // Always return 200 to SmartPay — they retry on non-200
        return new Response(responseBody, {
          status:  200,
          headers: { "Content-Type": "application/json" },
        });

      } catch (error) {
        console.error("[webhook proxy] Unexpected error:", error);
        // Still return 200 to prevent SmartPay from retrying endlessly
        return new Response(
          JSON.stringify({ received: true, error: "forwarding_failed" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
    }

    // ── OPTIONS preflight (CORS for local dev / mobile WebView) ──
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin":  "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
        },
      });
    }

    // ── SSR handler ───────────────────────────────────────────────
    try {
      const handler  = await getServerEntry();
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
