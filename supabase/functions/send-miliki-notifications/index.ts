// Supabase Edge Function: send-miliki-notifications
//
// TWO CALL MODES
//   1. Batch (from pg_cron): { "category": "wealth_tips" }
//   2. Real-time (from the trigger on public.transactions):
//      { "mode": "realtime", "category": "transaction_alerts", "user_id": "...",
//        "context": { "type", "amount", "category" } }
//
// Both modes write to app_notifications, send a push to registered devices
// and send a branded email via Resend.
//
// AUTH: verify_jwt = true AND the x-miliki-secret header (Vault
// 'miliki_trigger_secret'), because the anon key is public.
//
// SECRETS: RESEND_API_KEY, FCM_SERVICE_ACCOUNT. A missing one skips that leg.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const LOGO_URL = "https://miliki.vtecgroup.co.ke/miliki-icon-512.png";
const FROM_ADDRESS = "MILIKI by VTEC <info@vtecgroup.co.ke>";

type Category = "goal_reminders" | "wealth_tips" | "transaction_alerts" | "miliki_updates" | "investment_alerts";

type TxnContext = { type?: string; amount?: number; category?: string };

// One tip per day, in order; the list repeats after two weeks.
const WEALTH_TIPS = [
  "Pay yourself first: move something to savings the day money comes in, before you spend.",
  "Small, consistent deposits build the habit. MILIKI Rank is built to reward exactly that.",
  "Check your M-Pesa fees this week. Fewer, planned sends can cost less than many small ones.",
  "Give every shilling a job. Set a budget for your top three spending categories.",
  "Aim for an emergency fund of three to six months of expenses. Start with one week.",
  "Before a non-essential buy, wait 24 hours. If you still want it, plan for it.",
  "Review last week's spending today. One leak you can name is one you can fix.",
  "Borrowing to spend costs you twice. Check the full cost of a mobile loan before taking it.",
  "A goal with a date gets funded. Add a target date to one of your savings goals.",
  "When your income rises, raise your savings before your lifestyle.",
  "List your subscriptions and auto-payments. Cancel one you no longer use.",
  "Understand an investment before you put money in. Start with how you get it back.",
  "Plan school fees, rent and annual bills monthly so they never surprise you.",
  "Higher returns usually carry higher risk. Be wary of anyone promising both safety and fast growth.",
];
const todaysTip = () => WEALTH_TIPS[Math.floor((Date.now() + 3 * 3600_000) / 86_400_000) % WEALTH_TIPS.length];

const TEMPLATES: Record<Category, {
  subject: string;
  title: string;
  body: (name: string, ctx?: TxnContext) => string;
  cta: string;
  ctaUrl: string;
}> = {
  goal_reminders: {
    subject: "Your MILIKI goals are waiting on you",
    title: "A quick nudge toward your goal",
    body: (name) => `Hi ${name}, it's been a week - a small top-up today keeps your streak (and your rank progress) alive.`,
    cta: "Open my goals",
    ctaUrl: "https://miliki.vtecgroup.co.ke/goals",
  },
  wealth_tips: {
    subject: "Today's wealth-building insight from MILIKI",
    title: "Your daily wealth tip",
    body: () => todaysTip(),
    cta: "See today's tip",
    ctaUrl: "https://miliki.vtecgroup.co.ke/home",
  },
  transaction_alerts: {
    subject: "Transaction logged on MILIKI",
    title: "Transaction logged",
    body: (name, ctx) => {
      const kind = ctx?.type === "income" ? "Income" : "Expense";
      const amt = typeof ctx?.amount === "number" ? `KES ${ctx.amount.toLocaleString()}` : "An amount";
      const cat = ctx?.category ? ` (${ctx.category})` : "";
      return `Hi ${name}, ${amt} was just logged as ${kind.toLowerCase()}${cat}. Your Home tab budget has been updated.`;
    },
    cta: "View transaction",
    ctaUrl: "https://miliki.vtecgroup.co.ke/home",
  },
  miliki_updates: {
    subject: "What's new on MILIKI",
    title: "A MILIKI update just landed",
    body: () => "New features, new tools, same mission - grow your wealth, on your own terms.",
    cta: "See what's new",
    ctaUrl: "https://miliki.vtecgroup.co.ke/profile",
  },
  investment_alerts: {
    subject: "A new MILIKI investment partner is live",
    title: "New investment partner available",
    body: () => "A new regulated investment partner just went live on MILIKI. Your rank determines what you can access first.",
    cta: "Explore portfolio",
    ctaUrl: "https://miliki.vtecgroup.co.ke/portfolio",
  },
};

// Same shell as account-security's emails, so every MILIKI email -
// verification codes, wealth tips, transaction alerts - shares one
// unmistakable identity. The shimmer bar animates in Apple Mail /
// Outlook.com / Yahoo (which render <style> blocks) and is a silent,
// still-polished no-op in Gmail, which strips <style> tags entirely.
function emailHtml(title: string, bodyText: string, cta: string, ctaUrl: string) {
  return `
  <div style="background:#0A0A0A;padding:40px 16px;font-family:Arial,Helvetica,sans-serif;">
    <style>
      @keyframes miliki-shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
      .miliki-shimmer-bar {
        background: linear-gradient(100deg, #8B6010 0%, #F4D06F 45%, #D4AF37 55%, #8B6010 100%);
        background-size: 200% 100%;
        animation: miliki-shimmer 3s linear infinite;
      }
    </style>
    <div style="max-width:440px;margin:0 auto;background:linear-gradient(160deg,#1A1704,#0D0D0D 55%,#050500);border:1px solid rgba(212,175,55,0.35);border-radius:20px;overflow:hidden;position:relative;">
      <div style="position:absolute;top:16px;right:-38px;transform:rotate(45deg);background:#D4AF37;color:#000000;font-family:Arial;font-weight:bold;font-size:9px;letter-spacing:1.5px;padding:3px 44px;">VTEC</div>

      <div class="miliki-shimmer-bar" style="height:3px;width:100%;background-color:#D4AF37;"></div>

      <div style="padding:36px 32px 0;text-align:center;">
        <div style="width:64px;height:64px;margin:0 auto;border-radius:50%;background:radial-gradient(circle at 30% 30%,#F4D06F,#D4AF37 60%,#8B6010);box-shadow:0 0 0 1px rgba(212,175,55,0.5), 0 0 24px rgba(212,175,55,0.35);">
          <table role="presentation" width="64" height="64" style="border-collapse:collapse;">
            <tr><td align="center" valign="middle">
              <img src="${LOGO_URL}" width="34" height="34" style="display:block;border-radius:50%;" alt="MILIKI" />
            </td></tr>
          </table>
        </div>
        <p style="margin:14px 0 0;font-family:Arial;font-weight:bold;font-size:13px;letter-spacing:5px;color:#D4AF37;">MILIKI</p>
        <p style="margin:2px 0 0;font-family:Arial;font-size:9px;letter-spacing:1.5px;color:#6B6B6B;">BY VTEC BUSINESS GROUP</p>
      </div>

      <div style="padding:26px 32px 8px;text-align:center;">
        <h1 style="color:#FFFFFF;font-size:21px;margin:0 0 12px;">${title}</h1>
        <p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 24px;">${bodyText}</p>
        <a href="${ctaUrl}" style="display:inline-block;background:linear-gradient(135deg,#D4AF37,#A8860C);color:#000000;font-weight:bold;font-size:14px;text-decoration:none;padding:13px 32px;border-radius:12px;box-shadow:0 4px 16px rgba(212,175,55,0.3);">${cta}</a>
      </div>

      <div style="padding:22px 32px 30px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);margin-top:12px;">
        <p style="color:#666666;font-size:10.5px;margin:14px 0 0;line-height:1.7;">
          Support: <a href="mailto:support@vtecgroup.co.ke" style="color:#D4AF37;text-decoration:none;">support@vtecgroup.co.ke</a>
          &nbsp;&middot;&nbsp; WhatsApp: <a href="https://wa.me/254116644204" style="color:#D4AF37;text-decoration:none;">+254 116 644 204</a>
        </p>
        <p style="color:#444444;font-size:9.5px;margin:8px 0 0;">&copy; 2026 VTEC Business Group &middot; vtecgroup.co.ke</p>
        <p style="color:#444444;font-size:9px;margin:4px 0 0;">
          <a href="https://miliki.vtecgroup.co.ke/profile" style="color:#555555;">Manage notification preferences</a>
        </p>
      </div>
    </div>
  </div>`;
}

async function sendEmail(to: string, subject: string, html: string, apiKey: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_ADDRESS, to, subject, html }),
  });
  if (!res.ok) throw new Error(`Resend error: ${await res.text()}`);
}

// ── Push (FCM HTTP v1) ───────────────────────────────────────────
// Needs the FCM_SERVICE_ACCOUNT secret: the Firebase service account JSON.
const b64url = (data: string | ArrayBuffer) => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function fcmAuth() {
  const raw = Deno.env.get("FCM_SERVICE_ACCOUNT");
  if (!raw) return null;
  const sa = JSON.parse(raw);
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

// deno-lint-ignore no-explicit-any
async function sendPush(supabase: any, auth: { projectId: string; accessToken: string }, userId: string, title: string, body: string, category: string) {
  const { data, error } = await supabase.from("device_tokens")
    .select("token").eq("user_id", userId).eq("is_active", true);
  if (error) throw error;
  let pushed = 0;
  for (const { token } of data ?? []) {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${auth.projectId}/messages:send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${auth.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ message: { token, notification: { title, body }, data: { category } } }),
    });
    if (res.ok) { pushed++; continue; }
    const detail = await res.text();
    if (detail.includes("UNREGISTERED")) {
      await supabase.from("device_tokens").update({ is_active: false }).eq("token", token);
    } else {
      console.error("FCM send failed:", detail);
    }
  }
  return pushed;
}

Deno.serve(async (req) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Only the database trigger and cron jobs know this secret.
    const { data: secret, error: secretError } = await supabase.rpc("miliki_trigger_secret");
    if (secretError) throw secretError;
    if (!secret || req.headers.get("x-miliki-secret") !== secret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const payload = await req.json();
    const category: Category = payload.category;
    if (!category || !TEMPLATES[category]) {
      return new Response(JSON.stringify({ error: "Unknown or missing category" }), { status: 400 });
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const tpl = TEMPLATES[category];

    let profiles: { id: string; full_name: string | null; email: string | null }[] = [];
    if (payload.mode === "realtime" && payload.user_id) {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("id", payload.user_id)
        .single();
      if (error) throw error;
      profiles = data ? [data] : [];
    } else {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, notification_preferences")
        .eq(`notification_preferences->>${category}`, "true");
      if (error) throw error;
      profiles = data ?? [];
    }

    let sent = 0;
    let pushed = 0;
    // A push problem must never block the in-app alert or the email.
    const push = await fcmAuth().catch((e) => { console.error(e); return null; });
    for (const p of profiles) {
      const name = p.full_name?.split(" ")[0] || "there";
      const bodyText = tpl.body(name, payload.context);

      await supabase.from("app_notifications").insert({
        user_id: p.id,
        category,
        title: tpl.title,
        body: bodyText,
        email_sent: false,
      });

      if (push) {
        try {
          pushed += await sendPush(supabase, push, p.id, tpl.title, bodyText, category);
        } catch (e) {
          console.error(`Push failed for ${p.id}:`, e);
        }
      }

      if (p.email && resendKey) {
        try {
          await sendEmail(p.email, tpl.subject, emailHtml(tpl.title, bodyText, tpl.cta, tpl.ctaUrl), resendKey);
          sent++;
          await supabase.from("app_notifications")
            .update({ email_sent: true })
            .eq("user_id", p.id).eq("category", category)
            .order("created_at", { ascending: false }).limit(1);
        } catch (e) {
          console.error(`Email failed for ${p.id}:`, e);
        }
      } else if (!resendKey) {
        console.error("RESEND_API_KEY not set - in-app notification written, email skipped.");
      }
    }

    return new Response(JSON.stringify({ category, mode: payload.mode ?? "batch", recipients: profiles.length, emailsSent: sent, pushesSent: pushed }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
