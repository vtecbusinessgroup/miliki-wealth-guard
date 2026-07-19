// Supabase Edge Function: account-security
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const LOGO_URL = "https://miliki.vtecgroup.co.ke/miliki-icon-512.png";
const FROM_ADDRESS = "MILIKI by VTEC <info@vtecgroup.co.ke>";
const CODE_TTL_MINUTES = 15;
const DELETION_GRACE_DAYS = 14;

function randomCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function emailShell(title: string, bodyHtml: string) {
  return `
  <div style="background-color:#0A0A0A;background-image:repeating-linear-gradient(135deg, rgba(212,175,55,0.025) 0px, rgba(212,175,55,0.025) 1px, transparent 1px, transparent 14px);padding:40px 16px;font-family:Arial,Helvetica,sans-serif;">
    <style>
      /* Renders in Apple Mail, Outlook.com, Yahoo, etc. Gmail strips
         <style> tags entirely, so this is a silent no-op there — the
         design below still looks fully intentional without it. */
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
        ${bodyHtml}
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

// Renders each digit in its own box, mirroring the app's own CodeInput
// component exactly — so the email and the in-app code screen look like
// the same product, not two different eras of it. Pure table/CSS, so it
// renders correctly in every client including Gmail; nothing here
// depends on animation to look intentional.
function digitBoxes(code: string) {
  const cells = code
    .split("")
    .map(
      (d) => `<td style="width:34px;height:44px;background:#1A1A1A;border:1.5px solid #D4AF37;border-radius:10px;text-align:center;">
        <span style="font-family:'Courier New',Courier,monospace;font-size:21px;font-weight:bold;color:#D4AF37;">${d}</span>
      </td>`,
    )
    .join(`<td style="width:6px;"></td>`);
  return `<table role="presentation" align="center" style="margin:0 auto;border-collapse:separate;"><tr>${cells}</tr></table>`;
}

// A 3-dot flow stepper (Requested -> Verify -> Confirmed) — the kind of
// modern SaaS/fintech touch (Stripe, Linear) that signals "this product
// is current" without needing any motion at all.
function stepper(activeIndex: 0 | 1 | 2) {
  const labels = ["Requested", "Verify", "Confirmed"];
  return `<table role="presentation" align="center" style="margin:0 auto 24px;border-collapse:collapse;"><tr>
    ${labels
      .map((label, i) => {
        const isDone = i < activeIndex;
        const isActive = i === activeIndex;
        const color = isDone || isActive ? "#D4AF37" : "#3A3A3A";
        const dot = `<div style="width:9px;height:9px;border-radius:50%;background:${color};margin:0 auto;"></div>`;
        const line = i < labels.length - 1
          ? `<td style="width:36px;"><div style="height:1.5px;background:${isDone ? "#D4AF37" : "#2A2A2A"};margin-top:4px;"></div></td>`
          : "";
        return `<td style="text-align:center;padding:0 4px;">
          ${dot}
          <p style="font-family:Arial;font-size:8.5px;letter-spacing:0.5px;color:${color};margin:6px 0 0;">${label.toUpperCase()}</p>
        </td>${line}`;
      })
      .join("")}
  </tr></table>`;
}

function codeEmailBody(intro: string, code: string, warn?: string, step: 0 | 1 | 2 = 1) {
  return `
    ${stepper(step)}
    <p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 20px;">${intro}</p>
    <div style="background:rgba(212,175,55,0.06);border:1px solid rgba(212,175,55,0.35);border-radius:14px;padding:22px 16px;margin:0 0 16px;">
      <p style="color:#8A8A8A;font-size:9.5px;letter-spacing:2px;margin:0 0 14px;">YOUR VERIFICATION CODE</p>
      ${digitBoxes(code)}
      <p style="color:#777777;font-size:11px;margin:16px 0 0;">Expires in ${CODE_TTL_MINUTES} minutes &middot; do not share this code</p>
    </div>
    ${warn ? `<p style="color:#F87171;font-size:11.5px;background:rgba(248,113,113,0.08);border:1px solid rgba(248,113,113,0.25);border-radius:10px;padding:10px 14px;margin:0;">${warn}</p>` : ""}
  `;
}

async function sendEmail(to: string, subject: string, html: string, apiKey?: string) {
  // Explicit, unconditional log so a deploy can be confirmed to have
  // actually seen (or not seen) the secret, rather than inferring it
  // from Resend's side alone.
  console.log("sendEmail called. RESEND_API_KEY present:", !!apiKey, "| to:", to, "| subject:", subject);
  if (!apiKey) {
    console.error("RESEND_API_KEY not set - email skipped:", subject, "to", to);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_ADDRESS, to, subject, html }),
  });
  if (!res.ok) console.error("Resend error:", await res.text());
  else console.log("Resend accepted email:", subject, "to", to);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendKey = Deno.env.get("RESEND_API_KEY");

    const asCaller = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await asCaller.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { action, code, new_email } = await req.json();

    const { data: profile } = await admin
      .from("profiles")
      .select("email, full_name")
      .eq("id", user.id)
      .single();
    const currentEmail = profile?.email ?? user.email!;
    const firstName = profile?.full_name?.split(" ")[0] || "there";

    if (action === "request_deletion") {
      const rawCode = randomCode();
      await admin.from("verification_codes").insert({
        user_id: user.id,
        purpose: "account_deletion",
        code_hash: await sha256Hex(rawCode),
        target_email: currentEmail,
        expires_at: new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(),
      });
      await sendEmail(
        currentEmail,
        "Confirm your MILIKI account deletion",
        emailShell(
          "Confirm account deletion",
          codeEmailBody(
            `Hi ${firstName}, use this code in the app to confirm you want to delete your MILIKI account.`,
            rawCode,
            `If you did not request this, ignore this email and consider changing your password.`,
          ),
        ),
        resendKey,
      );
      return json({ sent: true, target_email: maskEmail(currentEmail) });
    }

    if (action === "confirm_deletion") {
      const verify = await verifyCode(admin, user.id, "account_deletion", code);
      if (!verify.ok) return json({ error: verify.error }, 400);

      const scheduledAt = new Date(Date.now() + DELETION_GRACE_DAYS * 86_400_000);
      await admin
        .from("profiles")
        .update({ deletion_requested_at: new Date().toISOString(), scheduled_deletion_at: scheduledAt.toISOString() })
        .eq("id", user.id);

      await admin.auth.admin.updateUserById(user.id, { ban_duration: `${DELETION_GRACE_DAYS * 24}h` });

      await sendEmail(
        currentEmail,
        "Your MILIKI account is scheduled for deletion",
        emailShell(
          "Deletion confirmed",
          `${stepper(2)}
          <p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 16px;">Hi ${firstName}, your account and its data will be permanently deleted on:</p>
          <div style="background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.3);border-radius:14px;padding:18px;margin:0 0 16px;">
            <p style="color:#F87171;font-size:19px;font-weight:bold;margin:0;">${scheduledAt.toDateString()}</p>
          </div>
          <p style="color:#777777;font-size:12px;line-height:1.6;margin:0;">You will not be able to sign in during this period. To use MILIKI again after that date, you will need to create a new account.</p>`,
        ),
        resendKey,
      );

      return json({ success: true, scheduled_deletion_at: scheduledAt.toISOString() });
    }

    if (action === "request_email_change") {
      const cleanEmail = String(new_email ?? "").trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return json({ error: "Enter a valid email address" }, 400);
      }
      if (cleanEmail === currentEmail.toLowerCase()) {
        return json({ error: "That's already your email" }, 400);
      }
      const { data: taken } = await admin.from("profiles").select("id").ilike("email", cleanEmail).maybeSingle();
      if (taken) return json({ error: "That email is already in use" }, 400);

      const rawCode = randomCode();
      await admin.from("verification_codes").insert({
        user_id: user.id,
        purpose: "email_change",
        code_hash: await sha256Hex(rawCode),
        target_email: currentEmail,
        new_email: cleanEmail,
        expires_at: new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(),
      });
      await sendEmail(
        currentEmail,
        "Confirm your MILIKI email change",
        emailShell(
          "Confirm email change",
          codeEmailBody(
            `Hi ${firstName}, someone requested to change your MILIKI email to <strong style="color:#FFFFFF;">${cleanEmail}</strong>. Enter this code in the app to confirm.`,
            rawCode,
            `If you did not request this, ignore this email - your email will not be changed.`,
          ),
        ),
        resendKey,
      );
      return json({ sent: true, target_email: maskEmail(currentEmail) });
    }

    if (action === "confirm_email_change") {
      const verify = await verifyCode(admin, user.id, "email_change", code);
      if (!verify.ok) return json({ error: verify.error }, 400);
      const targetNewEmail = verify.row!.new_email as string;

      const { error: updateErr } = await admin.auth.admin.updateUserById(user.id, {
        email: targetNewEmail,
        email_confirm: true,
      });
      if (updateErr) return json({ error: updateErr.message }, 400);

      await admin.from("profiles").update({ email: targetNewEmail }).eq("id", user.id);

      await sendEmail(
        currentEmail,
        "Your MILIKI email address was changed",
        emailShell(
          "Email changed",
          `${stepper(2)}
          <p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 16px;">Your MILIKI account email was changed to:</p>
          <div style="background:rgba(212,175,55,0.06);border:1px solid rgba(212,175,55,0.35);border-radius:14px;padding:16px;margin:0 0 16px;">
            <p style="color:#D4AF37;font-size:15px;font-weight:bold;margin:0;word-break:break-all;">${targetNewEmail}</p>
          </div>
          <p style="color:#F87171;font-size:11.5px;background:rgba(248,113,113,0.08);border:1px solid rgba(248,113,113,0.25);border-radius:10px;padding:10px 14px;margin:0;">If this wasn't you, contact support immediately.</p>`,
        ),
        resendKey,
      );
      await sendEmail(
        targetNewEmail,
        "This is now your MILIKI email",
        emailShell(
          "Welcome",
          `<p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0;">Hi ${firstName}, this address is now confirmed as your MILIKI account email.</p>`,
        ),
        resendKey,
      );

      return json({ success: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  const visible = user.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(user.length - 2, 1))}@${domain}`;
}

async function verifyCode(admin: ReturnType<typeof createClient>, userId: string, purpose: string, code: string) {
  if (!code || !/^\d{6}$/.test(code)) return { ok: false as const, error: "Enter the 6-digit code" };

  const { data: row } = await admin
    .from("verification_codes")
    .select("*")
    .eq("user_id", userId)
    .eq("purpose", purpose)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!row) return { ok: false as const, error: "No pending request. Start over." };
  if (new Date(row.expires_at) < new Date()) return { ok: false as const, error: "Code expired. Request a new one." };
  if (row.attempts >= row.max_attempts) return { ok: false as const, error: "Too many attempts. Request a new code." };

  const hash = await sha256Hex(code);
  if (hash !== row.code_hash) {
    await admin.from("verification_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    return { ok: false as const, error: "Incorrect code" };
  }

  await admin.from("verification_codes").update({ consumed_at: new Date().toISOString() }).eq("id", row.id);
  return { ok: true as const, row };
}
