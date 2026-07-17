import { supabase } from "@/integrations/supabase/client";

/**
 * Calls the account-security edge function and returns its parsed JSON
 * body, throwing an Error with the ACTUAL message the function sent back
 * (e.g. "That email is already in use", "Incorrect code") rather than
 * supabase-js's generic "Edge Function returned a non-2xx status code".
 *
 * Why this exists: supabase.functions.invoke() sets `data` to null and
 * `error` to a generic FunctionsHttpError on any non-2xx response — the
 * real JSON body (including our specific error string) is only reachable
 * via `error.context`, a Response object. Skipping that step, as the
 * naive `if (error) throw error` pattern does, silently discards the one
 * piece of information a user or developer actually needs to act on.
 */
export async function callAccountSecurity(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("account-security", { body });

  if (error) {
    let message = error.message;
    try {
      const parsed = await error.context?.json?.();
      if (parsed?.error) message = parsed.error;
    } catch {
      // Response body wasn't JSON or already consumed — fall back to the
      // generic SDK message rather than throwing a second error here.
    }
    throw new Error(message);
  }

  if (data?.error) throw new Error(data.error);
  return data;
}
