// Supabase Edge Function: process-scheduled-deletions
//
// Runs once daily via pg_cron (see migration). Finds every profile whose
// 14-day grace period has elapsed and permanently deletes the underlying
// auth.users row — which now cascades cleanly through profiles, goals,
// transactions, budgets, etc. via the FK cascade fixed in this migration.
// Nothing here should ever be called from the client; auth is the same
// anon-key gateway JWT pattern used by the other cron-driven function.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: due, error } = await admin
      .from("profiles")
      .select("id")
      .not("scheduled_deletion_at", "is", null)
      .lte("scheduled_deletion_at", new Date().toISOString());
    if (error) throw error;

    let deleted = 0;
    const failures: string[] = [];
    for (const row of due ?? []) {
      const { error: delErr } = await admin.auth.admin.deleteUser(row.id);
      if (delErr) failures.push(`${row.id}: ${delErr.message}`);
      else deleted++;
    }

    await admin.rpc("purge_expired_verification_codes");

    return new Response(JSON.stringify({ due: due?.length ?? 0, deleted, failures }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
