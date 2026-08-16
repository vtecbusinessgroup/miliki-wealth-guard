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

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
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

// Client-side routes that TanStack Router owns — never SSR these directly.
// If the SSR handler crashes on them, fall back to index.html so the browser
// boots the React app and the client-side router takes over.
const SPA_ROUTES = [
  "/home", "/profile", "/goals", "/portfolio", "/transactions",
  "/subscription", "/settings", "/support", "/notifications",
  "/mali", "/budgets", "/assets", "/projections", "/onboarding",
];

function isSpaRoute(url: URL): boolean {
  return SPA_ROUTES.some((r) => url.pathname === r || url.pathname.startsWith(r + "/"));
}

async function serveSpaFallback(env: unknown): Promise<Response> {
  // Ask the ASSETS binding for index.html — always exists in the client build.
  const assets = (env as { ASSETS: { fetch: (r: Request) => Promise<Response> } }).ASSETS;
  return assets.fetch(new Request("https://dummy/index.html"));
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);

    // For known SPA routes, skip SSR entirely and serve index.html.
    // The client boots, restores the Supabase session from localStorage,
    // and TanStack Router renders the correct page — no server session needed.
    if (isSpaRoute(url)) {
      return serveSpaFallback(env);
    }

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);

      // SSR returned a 500 for an unrecognised route — fall back to SPA shell.
      if (normalized.status >= 500) {
        console.error(`SSR 500 on ${url.pathname} — serving SPA fallback`);
        return serveSpaFallback(env);
      }

      return normalized;
    } catch (error) {
      console.error(error);
      // On any unhandled SSR crash, serve the SPA shell rather than a blank
      // error page so the user stays in the app.
      return serveSpaFallback(env);
    }
  },
};
