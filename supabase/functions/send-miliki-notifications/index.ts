// Supabase Edge Function: send-miliki-notifications
//
// TWO CALL MODES
//   1. Batch (from pg_cron, see the `realtime_notification_dispatch`
//      migration):      { "category": "wealth_tips" }
//      → dispatches to every user with that category enabled.
//   2. Real-time (from a Postgres trigger on public.transactions):
//      { "mode": "realtime", "category": "transaction_alerts",
//        "user_id": "...", "context": { "type", "amount", "category" } }
//      → dispatches to exactly one user, instantly, with the actual
//        transaction details baked into the message.
//
// Both modes write a row to app_notifications (in-app bell) and send a
// branded email from info@vtecgroup.co.ke via Resend.
//
// AUTH — this function is deployed with verify_jwt = true. Callers (the
// Postgres trigger on transactions, and the two pg_cron jobs) authenticate
// with the project's own anon key as a Bearer token — Supabase's gateway
// validates that JWT before this code ever runs, so no custom secret
// needs to be provisioned or kept in sync by hand. The anon key is
// stored in Supabase Vault ('miliki_anon_key') and the database
// migration already wires it into every call.
//
// ONE SECRET LEFT TO SET (Supabase -> Edge Functions -> Secrets):
//   RESEND_API_KEY - from resend.com, with the vtecgroup.co.ke domain
//                     verified so mail can legitimately come from
//                     info@vtecgroup.co.ke. Without it, notifications
//                     still land in-app; only the email leg is skipped.
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY - auto-injected by Supabase

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const LOGO_URL = "https://miliki.vtecgroup.co.ke/miliki-icon-512.png";
const FROM_ADDRESS = "MILIKI by VTEC <info@vtecgroup.co.ke>";

type Category = "goal_reminders" | "wealth_tips" | "transaction_alerts" | "miliki_updates" | "investment_alerts";

type TxnContext = { type?: string; amount?: number; category?: string };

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
    body: (name) => `Hi ${name}, it's been a week — a small top-up today keeps your streak (and your rank progress) alive.`,
    cta: "Open my goals",
    ctaUrl: "https://miliki.vtecgroup.co.ke/goals",
  },
  wealth_tips: {
    subject: "Today's wealth-building insight from MILIKI",
    title: "Your daily wealth tip",
    body: () => "Small, consistent deposits beat occasional large ones — MILIKI Rank is built to reward exactly that habit.",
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
    body: () => "New features, new tools, same mission — grow your wealth, on your own terms.",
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

function emailHtml(title: string, bodyText: string, cta: string, ctaUrl: string) {
  return `
  <div style="background:#0A0A0A;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:420px;margin:0 auto;background:linear-gradient(150deg,#1A1A0A,#111111);border:1px solid rgba(212,175,55,0.3);border-radius:16px;overflow:hidden;">
      <div style="padding:24px 24px 0;text-align:center;">
        <img src="${LOGO_URL}" width="48" height="48" alt="MILIKI" style="border-radius:50%;border:1px solid rgba(212,175,55,0.4);" />
      </div>
      <div style="padding:20px 28px 8px;text-align:center;">
        <h1 style="color:#FFFFFF;font-size:20px;margin:0 0 12px;">${title}</h1>
        <p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 24px;">${bodyText}</p>
        <a href="${ctaUrl}" style="display:inline-block;background:linear-gradient(135deg,#D4AF37,#A8860C);color:#000000;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 28px;border-radius:10px;">${cta}</a>
      </div>
      <div style="padding:20px 28px 24px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);margin-top:8px;">
        <p style="color:#555555;font-size:11px;margin:16px 0 0;">MILIKI by VTEC Business Group · vtecgroup.co.ke</p>
        <p style="color:#444444;font-size:10px;margin:4px 0 0;">
          <a href="https://miliki.vtecgroup.co.ke/profile" style="color:#777777;">Manage notification preferences</a>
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

Deno.serve(async (req) => {
  try {
    // Auth is handled by the platform gateway (verify_jwt = true below /
    // in deployment config) — any caller here already presented a valid
    // Supabase JWT (the project anon key, sent by the DB trigger / cron
    // job, or a logged-in user's session token).
    const payload = await req.json();
    const category: Category = payload.category;
    if (!category || !TEMPLATES[category]) {
      return new Response(JSON.stringify({ error: "Unknown or missing category" }), { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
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

    return new Response(JSON.stringify({ category, mode: payload.mode ?? "batch", recipients: profiles.length, emailsSent: sent }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
