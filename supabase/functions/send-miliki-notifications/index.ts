// Supabase Edge Function: send-miliki-notifications
//
// WHAT THIS DOES
// One invocation = one notification category (goal_reminders, wealth_tips,
// transaction_alerts, miliki_updates, investment_alerts). It:
//   1. Finds users with that category enabled in profiles.notification_preferences
//   2. Writes a row to app_notifications (powers the in-app bell + the
//      "Recent" list in NotificationsModal)
//   3. Emails them from info@vtecgroup.co.ke with a branded HTML template
//
// SCHEDULING
// Call this once per category on its own cadence via pg_cron + pg_net
// (see migration_notifications_mpesa.sql). e.g.
//   wealth_tips        → daily
//   goal_reminders      → weekly
//   transaction_alerts  → NOT this function — fire it inline from the
//                          transaction-insert path instead, since it's
//                          "real-time" by definition, not a scheduled batch.
//
// EMAIL PROVIDER — ASSUMPTION FLAGGED
// This uses Resend (resend.com) because it's the simplest fit for a Deno
// edge function and verifies a custom domain (vtecgroup.co.ke) easily so
// mail can legitimately come "from info@vtecgroup.co.ke". Swap the
// `sendEmail()` body for SendGrid/Postmark/SES if you're already using
// one of those — everything else in this file stays the same.
//
// SECRETS TO SET (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY
//   SUPABASE_SERVICE_ROLE_KEY
//   SUPABASE_URL

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const LOGO_URL = "https://miliki.vtecgroup.co.ke/miliki-icon-512.png";
const FROM_ADDRESS = "MILIKI by VTEC <info@vtecgroup.co.ke>";

type Category = "goal_reminders" | "wealth_tips" | "transaction_alerts" | "miliki_updates" | "investment_alerts";

const TEMPLATES: Record<Category, { subject: string; title: string; body: (name: string) => string; cta: string; ctaUrl: string }> = {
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
    subject: "A transaction was just logged on MILIKI",
    title: "Transaction logged",
    body: (name) => `Hi ${name}, a new income or expense was just recorded on your account.`,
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
    const { category } = (await req.json()) as { category: Category };
    if (!category || !TEMPLATES[category]) {
      return new Response(JSON.stringify({ error: "Unknown or missing category" }), { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const resendKey = Deno.env.get("RESEND_API_KEY")!;

    // Only users with this category on. `notification_preferences` is jsonb,
    // e.g. {"goal_reminders": true, "wealth_tips": false, ...}
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, notification_preferences")
      .eq(`notification_preferences->>${category}`, "true");

    if (error) throw error;

    const tpl = TEMPLATES[category];
    let sent = 0;

    for (const p of profiles ?? []) {
      const name = p.full_name?.split(" ")[0] || "there";
      const bodyText = tpl.body(name);

      // 1) In-app notification
      await supabase.from("app_notifications").insert({
        user_id: p.id,
        category,
        title: tpl.title,
        body: bodyText,
      });

      // 2) Branded email
      if (p.email) {
        try {
          await sendEmail(p.email, tpl.subject, emailHtml(tpl.title, bodyText, tpl.cta, tpl.ctaUrl), resendKey);
          sent++;
        } catch (e) {
          console.error(`Email failed for ${p.id}:`, e);
        }
      }
    }

    return new Response(JSON.stringify({ category, recipients: profiles?.length ?? 0, emailsSent: sent }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
