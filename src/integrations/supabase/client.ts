import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

function createSupabaseClient() {
  // Prioritize Vite client-side environment, fallback to server-side execution
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  
  // Standardized to ANON_KEY, while maintaining temporary fallback for your current Cloudflare setup
  const supabaseAnonKey = 
    import.meta.env.VITE_SUPABASE_ANON_KEY || 
    process.env.SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("[Miliki Infrastructure] Database connection variables are missing or undefined.");
  }

  return createClient<Database>(supabaseUrl || '', supabaseAnonKey || '', {
    auth: {
      storage: typeof window !== 'undefined' ? localStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
      experimental: {
        // Enables WebAuthn/Passkey API support.
        // Required for BiometricSignIn and BiometricEnroll components.
        // Also enable passkeys in your Supabase Dashboard:
        //   Authentication → Settings → Passkeys → Enable
        // Then add your dev/prod origins to URL Configuration → Site URL + Redirect URLs.
        //
        // For native Android (Capacitor): upload your app's SHA-256 fingerprint
        // to Supabase Dashboard → Authentication → Settings → Passkeys → Android Origins.
        // Capacitor can generate assetlinks.json automatically. Also add to capacitor.config.ts:
        //   android: { allowMixedContent: true }
        passkey: true,
      },
    }
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});

