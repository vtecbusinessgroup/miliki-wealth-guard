// offlineCache.ts — keeps the user's account data on the device so MILIKI always
// shows their own name, goals and transactions, even with no internet.
//
//  • On app start  → saved data is restored instantly (before any network call).
//  • While in use  → every successful load is saved (debounced).
//  • On sign out   → everything saved is wiped, so nothing is left on the phone.
import { dehydrate, hydrate, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "miliki_account_cache_v1";
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30; // keep up to 30 days
const SAVED_KEYS = new Set(["profile", "goals", "transactions", "assets", "budgets"]);

let started = false;

export function setupOfflineCache(queryClient: QueryClient) {
  if (typeof window === "undefined" || started) return;
  started = true;

  // 1. Restore what we saved last time
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved?.state && Date.now() - (saved.savedAt ?? 0) < MAX_AGE_MS) {
        hydrate(queryClient, saved.state);
      }
    }
  } catch {
    /* ignore a corrupted cache — the app will simply load fresh data */
  }

  // 2. Save after every successful load
  let enabled = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  queryClient.getQueryCache().subscribe(() => {
    if (!enabled) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        const state = dehydrate(queryClient, {
          shouldDehydrateQuery: (q) =>
            q.state.status === "success" &&
            Array.isArray(q.queryKey) &&
            SAVED_KEYS.has(String(q.queryKey[0])),
        });
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), state }));
      } catch {
        /* storage full or unavailable — safe to ignore */
      }
    }, 800);
  });

  // 3. Wipe everything when the user signs out
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      enabled = false;
      if (timer) clearTimeout(timer);
      try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
      queryClient.clear();
    } else if (event === "SIGNED_IN") {
      enabled = true;
    }
  });
}
