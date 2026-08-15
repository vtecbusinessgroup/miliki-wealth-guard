import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// ─── Environment detection ────────────────────────────────────────────────────
const isBrowser = typeof window !== 'undefined';

// CRITICAL FIX: Vite + Cloudflare ONLY support import.meta.env.
// Remove ALL process.env fallbacks. If they exist in the code, Vite tries to 
// inject a polyfill, causing "ReferenceError: process is not defined" on the client.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // This synchronous error will be caught by your root ErrorBoundary
  // and display the exact message on the "Something went wrong" screen.
  throw new Error(
    `MILIKI Configuration Error: Supabase variables are missing.
    Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are bound in your Cloudflare Worker Settings > Variables.`
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // FIX 1: Only use localStorage in the browser.
    // Cloudflare Workers have no localStorage — passing undefined is correct
    // server-side and prevents a ReferenceError during SSR.
    storage: isBrowser ? localStorage : undefined,

    persistSession: isBrowser, // No point persisting on the server
    autoRefreshToken: isBrowser, // Token refresh needs setInterval — not in Workers

    // FIX 2: Passkeys / WebAuthn are a browser-only API.
    // Enabling this flag server-side causes Supabase Auth to call
    // navigator.credentials which does not exist in Cloudflare Workers.
    ...(isBrowser && {
      experimental: {
        passkey: true,
      },
    }),
  },
});