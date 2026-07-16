// Supabase Edge Function: account-security
//
// Handles two sensitive, user-initiated account actions, both gated by a
// 6-digit emailed code (not a magic link) to match MILIKI's existing
// verification pattern:
//
//   1. Account deletion
//      request_deletion  -> emails a code to the account's own email
//      confirm_deletion  -> verifies the code, then:
//                             - bans sign-in for 14 days (auth.users.banned_until)
//                             - sets profiles.deletion_requested_at / scheduled_deletion_at
//                           Hard delete happens later via the separate
//                           `process-scheduled-deletions` function on a
//                           daily cron, once the 14-day window elapses.
//
//   2. Email change
//      request_email_change -> emails a code to the CURRENT (old) email,
//                               not the new one — proves control of the
//                               account before allowing the change.
//      confirm_email_change -> verifies the code, updates auth.users.email
//                               and profiles.email, notifies both addresses.
//
// AUTH — deployed with verify_jwt = true. The caller must be the
// logged-in user themselves (their own session token) — every action
// here operates on `user.id` resolved from that token, never from a
// client-supplied id, since this endpoint changes account state.
//
// SECRETS REQUIRED: RESEND_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// (SUPABASE_ANON_KEY is also auto-injected by Supabase.)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
  <div style="background:#0A0A0A;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:420px;margin:0 auto;background:linear-gradient(150deg,#1A1A0A,#111111);border:1px solid rgba(212,175,55,0.3);border-radius:16px;overflow:hidden;">
      <div style="padding:24px 24px 0;text-align:center;">
        <img src="${LOGO_URL}" width="48" height="48" alt="MILIKI" style="border-radius:50%;border:1px solid rgba(212,175,55,0.4);" />
      </div>
      <div style="padding:20px 28px 8px;text-align:center;">
        <h1 style="color:#FFFFFF;font-size:20px;margin:0 0 12px;">${title}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:20px 28px 24px;text-align:center;border-top:1px solid rgba(212,175,55,0.15);margin-top:8px;">
        <p style="color:#555555;font-size:11px;margin:16px 0 0;">MILIKI by VTEC Business Group &middot; vtecgroup.co.ke</p>
      </div>
    </div>
  </div>`;
}

function codeEmailBody(intro: string, code: string, warn?: string) {
  return `
    <p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 20px;">${intro}</p>
    <p style="font-family:monospace;font-size:32px;letter-spacing:8px;color:#D4AF37;font-weight:bold;margin:0 0 20px;">${code}</p>
    <p style="color:#777777;font-size:12px;margin:0 0 4px;">This code expires in ${CODE_TTL_MINUTES} minutes.</p>
    ${warn ? `<p style="color:#F87171;font-size:12px;margin:16px 0 0;">${warn}</p>` : ""}
  `;
}

async function sendEmail(to: string, subject: string, html: string, apiKey?: string) {
  if (!apiKey) {
    console.error("RESEND_API_KEY not set — email skipped:", subject, "to", to);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_ADDRESS, to, subject, html }),
  });
  if (!res.ok) console.error("Resend error:", await res.text());
}

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendKey = Deno.env.get("RESEND_API_KEY");

    // Client scoped to the caller's own session — used only to resolve
    // who they are. All privileged writes go through the admin client.
    const asCaller = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await asCaller.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), { status: 401 });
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

    // ---------------------------------------------------------------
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

      // Lock the account out immediately using Supabase Auth's own
      // mechanism — no custom login-gate logic needed.
      await admin.auth.admin.updateUserById(user.id, { ban_duration: `${DELETION_GRACE_DAYS * 24}h` });

      await sendEmail(
        currentEmail,
        "Your MILIKI account is scheduled for deletion",
        emailShell(
          "Deletion confirmed",
          `<p style="color:#B0B0B0;font-size:14px;line-height:1.6;margin:0 0 12px;">
            Hi ${firstName}, your account and its data will be permanently deleted on
            <strong style="color:#FFFFFF;">${scheduledAt.toDateString()}</strong>.
            You will not be able to sign in during this period. To use MILIKI again after that date, you will need to create a new account.
          </p>`,
        ),
      );

      return json({ success: true, scheduled_deletion_at: scheduledAt.toISOString() });
    }

    // ---------------------------------------------------------------
    if (action === "request_email_change") {
      if (!new_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(new_email)) {
        return json({ error: "Enter a valid email address" }, 400);
      }
      const { data: taken } = await admin.from("profiles").select("id").eq("email", new_email).maybeSingle();
      if (taken) return json({ error: "That email is already in use" }, 400);

      const rawCode = randomCode();
      await admin.from("verification_codes").insert({
        user_id: user.id,
        purpose: "email_change",
        code_hash: await sha256Hex(rawCode),
        target_email: currentEmail,
        new_email,
        expires_at: new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(),
      });
      // Code goes to the CURRENT email — proves the requester controls
      // the account before any change is allowed.
      await sendEmail(
        currentEmail,
        "Confirm your MILIKI email change",
        emailShell(
          "Confirm email change",
          codeEmailBody(
            `Hi ${firstName}, someone requested to change your MILIKI email to <strong style="color:#FFFFFF;">${new_email}</strong>. Enter this code in the app to confirm.`,
            rawCode,
            `If you did not request this, ignore this email — your email will not be changed.`,
          ),
        ),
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
        emailShell("Email changed", `<p style="color:#B0B0B0;font-size:14px;line-height:1.6;">Your MILIKI account email was changed to ${targetNewEmail}. If this wasn't you, contact support immediately.</p>`),
      );
      await sendEmail(
        targetNewEmail,
        "This is now your MILIKI email",
        emailShell("Welcome", `<p style="color:#B0B0B0;font-size:14px;line-height:1.6;">Hi ${firstName}, this address is now confirmed as your MILIKI account email.</p>`),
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
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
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
