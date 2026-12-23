// Supabase Edge Function: send-miliki-nudges
// Push-only evening check-in (no email, no in-app row), called by pg_cron.
// Goes to users who have a registered device and "Wealth Tips" (daily) on.
// Needs the FCM_SERVICE_ACCOUNT secret. Callers must send x-miliki-secret.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const b64url = (data: string | ArrayBuffer) => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function fcmAuth() {
  const sa = JSON.parse(Deno.env.get("FCM_SERVICE_ACCOUNT")!);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }))}`;
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`FCM auth error: ${await res.text()}`);
  return { projectId: sa.project_id as string, accessToken: (await res.json()).access_token as string };
}

// Rotates daily so users don't see the same line twice in a row.
function message(name: string, loggedToday: number, goal: string | undefined, day: number): [string, string] {
  if (loggedToday === 0) {
    const options: [string, string][] = [
      ["Before the day ends", `${name}, did you spend anything today? Log it in under a minute.`],
      ["Where did today's money go?", `${name}, paste your M-Pesa messages and see the picture.`],
      ["Keep your budget honest", `${name}, today has no entries yet. Add them while you still remember.`],
    ];
    return options[day % options.length];
  }
  const options: [string, string][] = [
    ["Today is on record", `Well done, ${name}. Take a quick look at what's left in your budget.`],
    goal
      ? ["Your goal is waiting", `${name}, could a small top-up move "${goal}" forward tonight?`]
      : ["Give your money a target", `${name}, set one savings goal and start small.`],
    ["Nice tracking", `${name}, check your wealth score and see how today affected it.`],
  ];
  return options[day % options.length];
}

Deno.serve(async (req) => {
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: secret, error: secretError } = await supabase.rpc("miliki_trigger_secret");
    if (secretError) throw secretError;
    if (!secret || req.headers.get("x-miliki-secret") !== secret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const { data: devices, error } = await supabase.from("device_tokens")
      .select("user_id, token").eq("is_active", true);
    if (error) throw error;

    const auth = await fcmAuth();
    // Midnight today in Kenya (UTC+3), and a day counter for rotation.
    const eat = 3 * 3600_000;
    const day = Math.floor((Date.now() + eat) / 86_400_000);
    const since = new Date(day * 86_400_000 - eat).toISOString();

    let pushed = 0;
    for (const userId of new Set((devices ?? []).map((d) => d.user_id))) {
      const { data: profile } = await supabase.from("profiles")
        .select("full_name, notification_preferences").eq("id", userId).single();
      if (String(profile?.notification_preferences?.wealth_tips) !== "true") continue;

      const { count } = await supabase.from("transactions")
        .select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since);
      const { data: goals } = await supabase.from("goals")
        .select("name, saved_amount, target_amount").eq("user_id", userId).order("created_at");
      const goal = goals?.find((g) => Number(g.saved_amount) < Number(g.target_amount))?.name;

      const [title, body] = message(profile?.full_name?.split(" ")[0] || "there", count ?? 0, goal, day);

      for (const d of devices!.filter((x) => x.user_id === userId)) {
        const res = await fetch(`https://fcm.googleapis.com/v1/projects/${auth.projectId}/messages:send`, {
          method: "POST",
          headers: { Authorization: `Bearer ${auth.accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ message: { token: d.token, notification: { title, body }, data: { category: "daily_checkin" } } }),
        });
        if (res.ok) { pushed++; continue; }
        const detail = await res.text();
        if (detail.includes("UNREGISTERED")) {
          await supabase.from("device_tokens").update({ is_active: false }).eq("token", d.token);
        } else {
          console.error("FCM send failed:", detail);
        }
      }
    }

    return new Response(JSON.stringify({ pushesSent: pushed }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
