import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// ─── Environment detection ────────────────────────────────────────────────────
const isBrowser = typeof window !== 'undefined';

function createSupabaseClient() {
  const supabaseUrl =
    import.meta.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;

  const supabaseAnonKey =
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error(
      '[Miliki Infrastructure] Database connection variables are missing or undefined.',
    );
  }

  return createClient<Database>(supabaseUrl || '', supabaseAnonKey || '', {
    auth: {
      // FIX 1: Only use localStorage in the browser.
      // Cloudflare Workers have no localStorage — passing undefined is correct
      // server-side and prevents a ReferenceError during SSR.
      storage: isBrowser ? localStorage : undefined,

      persistSession: isBrowser, // No point persisting on the server
      autoRefreshToken: isBrowser, // Token refresh needs setInterval — not in Workers

      // FIX 2: Passkeys / WebAuthn are a browser-only API.
      // Enabling this flag server-side causes Supabase Auth to call
      // navigator.credentials which does not exist in Cloudflare Workers,
      // throwing an unhandled error that server.ts converts to the black
      // "This page didn't load" screen.
      // Solution: only enable passkeys when running in a real browser.
      ...(isBrowser && {
        experimental: {
          passkey: true,
        },
      }),
    },
  });
}

// Lazy singleton — created once per runtime context (once per Worker isolate
// server-side, once per tab client-side).
let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
