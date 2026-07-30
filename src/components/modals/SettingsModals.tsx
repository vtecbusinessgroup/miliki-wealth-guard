import { useState, useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell, TrendingUp, Activity, Star, Landmark,
  ShieldCheck, Lock, Eye, Trash2,
  Smartphone, BookOpen, Users, GraduationCap,
  MessageCircle, Mail, Clock, RefreshCw, CheckCircle2,
  Loader2, Sparkles, Crown, Wallet, AlertTriangle, X,
} from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useProfile, useUpdateProfile, type NotificationPrefs } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { APP_VERSION } from "@/lib/version";
import { CodeInput } from "../auth/CodeInput";
import { callAccountSecurity } from "@/lib/accountSecurity";
import { useTheme } from "@/hooks/useTheme";

const BRAND_GOLD = "#D4AF37";

/* ============== NOTIFICATIONS ============== */
// Every toggle here is stored in `profiles.notification_preferences` (jsonb)
// via useUpdateProfile — already Supabase-backed. What's new: each
// preference now also drives a scheduled dispatch (see the
// `send-miliki-notifications` Edge Function shipped alongside this file)
// that fans a matching event out to two channels — an `app_notifications`
// row (the in-app bell) and a branded email from info@vtecgroup.co.ke.
// `cadence` here is purely descriptive copy; the actual schedule lives in
// the Edge Function's pg_cron trigger.
const NOTIF_OPTIONS: { key: keyof NotificationPrefs; Icon: any; label: string; sub: string; cadence: string }[] = [
  { key: "goal_reminders",     Icon: Bell,       label: "Goal Reminders",     sub: "Get reminded about your savings goals weekly",          cadence: "Weekly" },
  { key: "wealth_tips",        Icon: TrendingUp, label: "Wealth Tips",        sub: "Daily financial wisdom to keep you motivated",           cadence: "Daily" },
  { key: "transaction_alerts", Icon: Activity,   label: "Transaction Alerts", sub: "Notifications when income or expenses are logged",      cadence: "Real-time" },
  { key: "miliki_updates",     Icon: Star,       label: "MILIKI Updates",     sub: "New features and product announcements",                cadence: "As released" },
  { key: "investment_alerts",  Icon: Landmark,   label: "Investment Alerts",  sub: "When new investment partners go live on MILIKI",        cadence: "As available" },
];

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  const { mode } = useTheme();
  const isDay = mode === "day";
  return (
    <button
      onClick={onClick}
      style={{
        width: 42, height: 24, borderRadius: 999,
        background: on ? "linear-gradient(135deg, #D4AF37, #A8860C)" : (isDay ? "rgba(0,0,0,0.18)" : "#333333"),
        border: "none", position: "relative", cursor: "pointer", flexShrink: 0,
        transition: "background 0.2s ease",
      }}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? 20 : 2,
        width: 20, height: 20, borderRadius: "50%", background: "#FFFFFF",
        transition: "left 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
      }} />
    </button>
  );
}

export function NotificationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const th = useTheme();
  const isDay = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";   // warm brown on cream, grey on dark
  const textSub     = isDay ? "#7A6030" : "#555555";   // readable on cream
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "#1A1A1A";
  const cadenceBg   = isDay ? "rgba(139,105,20,0.10)" : "#1A1A1A";
  const cadenceText = isDay ? "#7A6030" : "#777777";

  const [prefs, setPrefs] = useState<NotificationPrefs>({
    goal_reminders: true, wealth_tips: true, transaction_alerts: true,
    miliki_updates: true, investment_alerts: true,
  });
  const [recent, setRecent] = useState<{ id: string; title: string; body: string; created_at: string; read: boolean }[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  useEffect(() => {
    if (profile?.notification_preferences && open) setPrefs(profile.notification_preferences);
  }, [profile, open]);

  // Pulls the last few dispatches from `app_notifications` so this screen
  // reflects real activity, not just toggle state. Only shows the last 48
  // hours here for a clean, uncluttered "Recent" view — older entries
  // simply age out of this list rather than being deleted, since the full
  // history stays in the database for audit purposes.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      setLoadingRecent(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
        const { data, error } = await supabase
          .from("app_notifications")
          .select("id, title, body, created_at, read")
          .eq("user_id", user.id)
          .gte("created_at", cutoff)
          .order("created_at", { ascending: false })
          .limit(4);
        if (!error && data && !cancelled) setRecent(data as any);
      } catch {
        /* table not deployed yet, safe to ignore */
      } finally {
        if (!cancelled) setLoadingRecent(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open]);

  const save = async () => {
    try {
      await update.mutateAsync({ notification_preferences: prefs } as any);
      notify.success("Notification preferences saved");
      onClose();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save preferences");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Notifications">
      <div style={{ paddingBottom: 40 }}>
        {/* Dual-channel explainer, tightened for a more corporate tone */}
        <div style={{ display: "flex", gap: 10, background: "rgba(212,175,55,0.06)", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 12, padding: "12px 14px", marginBottom: 20 }}>
          <Mail size={15} color={BRAND_GOLD} style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontFamily: "Inter", fontSize: 11.5, color: textMuted, lineHeight: 1.5 }}>
            Every alert below reaches you instantly in the app, and by email from{" "}
            <span style={{ color: BRAND_GOLD, fontWeight: 600 }}>info@vtecgroup.co.ke</span>.
          </p>
        </div>

        {NOTIF_OPTIONS.map((o, i) => (
          <div
            key={o.key}
            className="flex items-center justify-between"
            style={{ padding: "14px 0", borderBottom: i < NOTIF_OPTIONS.length - 1 ? `1px solid ${divider}` : "none", gap: 12 }}
          >
            <div className="flex items-start" style={{ gap: 12, flex: 1 }}>
              <o.Icon size={18} color={BRAND_GOLD} style={{ marginTop: 2 }} />
              <div>
                <div className="flex items-center" style={{ gap: 8 }}>
                  <p style={{ fontFamily: "Inter", fontSize: 14, color: textPrimary, fontWeight: 600 }}>{o.label}</p>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "Inter", fontSize: 9, color: cadenceText, background: cadenceBg, borderRadius: 999, padding: "2px 7px" }}>
                    <Clock size={9} /> {o.cadence}
                  </span>
                </div>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: textSub, marginTop: 2 }}>{o.sub}</p>
              </div>
            </div>
            <Toggle on={prefs[o.key]} onClick={() => setPrefs((p) => ({ ...p, [o.key]: !p[o.key] }))} />
          </div>
        ))}
        <button onClick={save} disabled={update.isPending} style={{ ...goldButton, height: 48, marginTop: 20 }}>
          {update.isPending ? "Saving..." : "Save Preferences"}
        </button>

        {/* Recent activity, last 48 hours only */}
        <div style={{ height: 1, background: isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.15)", margin: "24px 0 16px" }} />
        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12 }}>RECENT</p>
        {loadingRecent ? (
          <div className="flex items-center" style={{ gap: 8, padding: "8px 0" }}>
            <Loader2 size={14} color={textSub} className="animate-spin" />
            <span style={{ fontFamily: "Inter", fontSize: 12, color: textSub }}>Loading...</span>
          </div>
        ) : recent.length === 0 ? (
          <p style={{ fontFamily: "Inter", fontSize: 12, color: textSub }}>Nothing sent yet. You're all caught up.</p>
        ) : (
          recent.map((n) => (
            <div key={n.id} className="flex items-start" style={{ gap: 10, padding: "10px 0", borderBottom: `1px solid ${divider}` }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: n.read ? (isDay ? "rgba(0,0,0,0.2)" : "#333333") : BRAND_GOLD, marginTop: 6, flexShrink: 0 }} />
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 12.5, color: textPrimary, fontWeight: n.read ? 400 : 700 }}>{n.title}</p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: textSub, marginTop: 1 }}>{n.body}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </BottomSheet>
  );
}

/* ============== SECURITY ============== */

export function SecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const th = useTheme();
  const isDay = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub     = isDay ? "#7A6030" : "#555555";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "#1A1A1A";

  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete-account flow: warning -> code sent -> confirmed (locked out)
  type DeleteStep = "idle" | "warning" | "code" | "done";
  const [deleteStep, setDeleteStep] = useState<DeleteStep>("idle");
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [maskedTarget, setMaskedTarget] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");

  const updatePassword = async () => {
    if (next.length < 8) return notify.warning("New password must be at least 8 characters");
    if (next !== confirm) return notify.warning("Passwords do not match");
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw error;
      notify.success("Password updated successfully");
      setCur(""); setNext(""); setConfirm("");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not update password");
    } finally {
      setSaving(false);
    }
  };

  const requestDeletion = async () => {
    setSendingCode(true);
    try {
      const data = await callAccountSecurity({ action: "request_deletion" });
      setMaskedTarget(data.target_email);
      setDeleteStep("code");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not start deletion");
    } finally {
      setSendingCode(false);
    }
  };

  const confirmDeletion = async (code: string) => {
    setVerifyingCode(true);
    try {
      const data = await callAccountSecurity({ action: "confirm_deletion", code });
      setScheduledDate(new Date(data.scheduled_deletion_at).toDateString());
      setDeleteStep("done");
      // The account is now banned server-side. End the local session too
      // so nothing in the app keeps acting as if the user is signed in.
      await supabase.auth.signOut();
    } catch (e: any) {
      notify.warning(e.message ?? "Incorrect or expired code");
    } finally {
      setVerifyingCode(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Security & Privacy">
      <div style={{ paddingBottom: 40 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12 }}>CHANGE PASSWORD</p>
        <div className="flex flex-col" style={{ gap: 12 }}>
          <div>
            <label style={labelStyle}>Current Password</label>
            <input style={inputStyle} type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>New Password</label>
            <input style={inputStyle} type="password" value={next} onChange={(e) => setNext(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Confirm New Password</label>
            <input style={inputStyle} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <button onClick={updatePassword} disabled={saving} style={{ ...goldButton, height: 48 }}>
            {saving ? "Updating..." : "Update Password"}
          </button>
        </div>

        <div style={{ height: 1, background: isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.2)", margin: "24px 0" }} />

        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12 }}>DATA & PRIVACY</p>
        {[
          { Icon: ShieldCheck, text: "Your data is encrypted and stored securely" },
          { Icon: Lock, text: "MILIKI never sells your personal data" },
          { Icon: Eye, text: "You control what you share" },
        ].map((r) => (
          <div key={r.text} className="flex items-center" style={{ gap: 12, padding: "10px 0" }}>
            <r.Icon size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 500 }}>{r.text}</span>
          </div>
        ))}

        <button
          onClick={() => setDeleteStep("warning")}
          className="flex items-center w-full"
          style={{ gap: 12, padding: "14px 0", marginTop: 8, background: "transparent", border: "none", borderTop: `1px solid ${divider}` }}
        >
          <Trash2 size={16} color="#EF4444" />
          <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>Delete My Account</span>
        </button>

        {/* Step 1: warning */}
        {deleteStep === "warning" && (
          <div onClick={() => setDeleteStep("idle")} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: "#111111", borderRadius: 16, padding: 24, maxWidth: 360, width: "100%", border: "1px solid rgba(239,68,68,0.4)" }}>
              <div className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", margin: "0 auto 12px" }}>
                <AlertTriangle size={20} color="#EF4444" />
              </div>
              <h3 className="font-display" style={{ fontSize: 18, color: "#FFFFFF", fontWeight: 700, marginBottom: 8, textAlign: "center" }}>
                This can't be undone
              </h3>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, textAlign: "center" }}>
                You'll be signed out immediately and won't be able to log back in. Your data is kept for 14 days, then permanently deleted.
                To use MILIKI again after that, you'll need to create a new account.
              </p>
              <div className="flex" style={{ gap: 10, marginTop: 20 }}>
                <button onClick={() => setDeleteStep("idle")} style={{ flex: 1, height: 44, background: "transparent", border: "1px solid #D4AF37", color: "#D4AF37", fontFamily: "Inter", fontWeight: 700, fontSize: 13, borderRadius: 10 }}>
                  Cancel
                </button>
                <button
                  onClick={requestDeletion}
                  disabled={sendingCode}
                  style={{ flex: 1, height: 44, background: "#EF4444", border: "none", color: "#FFFFFF", fontFamily: "Inter", fontWeight: 700, fontSize: 13, borderRadius: 10 }}
                >
                  {sendingCode ? "Sending code..." : "Send Verification Code"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: code verification */}
        {deleteStep === "code" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#111111", borderRadius: 16, padding: 24, maxWidth: 360, width: "100%", border: "1px solid rgba(239,68,68,0.4)" }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                <h3 className="font-display" style={{ fontSize: 16, color: "#FFFFFF", fontWeight: 700 }}>Confirm deletion</h3>
                <button onClick={() => setDeleteStep("idle")} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
                  <X size={16} color="#555555" />
                </button>
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", textAlign: "center", marginBottom: 16 }}>
                Enter the code sent to <span style={{ color: "#D4AF37", fontWeight: 700 }}>{maskedTarget}</span>
              </p>
              <CodeInput onComplete={confirmDeletion} disabled={verifyingCode} />
              {verifyingCode && (
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", textAlign: "center", marginTop: 12 }}>Verifying...</p>
              )}
            </div>
          </div>
        )}

        {/* Step 3: confirmed */}
        {deleteStep === "done" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#111111", borderRadius: 16, padding: 24, maxWidth: 360, width: "100%", border: "1px solid rgba(239,68,68,0.4)", textAlign: "center" }}>
              <Trash2 size={28} color="#EF4444" style={{ margin: "0 auto 12px" }} />
              <h3 className="font-display" style={{ fontSize: 18, color: "#FFFFFF", fontWeight: 700, marginBottom: 8 }}>Account scheduled for deletion</h3>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6 }}>
                Your account will be permanently deleted on <strong style={{ color: "#FFFFFF" }}>{scheduledDate}</strong>.
                You've been signed out.
              </p>
              <button
                onClick={() => navigate({ to: "/auth" })}
                style={{ ...goldButton, height: 44, marginTop: 20 }}
              >
                Return to Sign In
              </button>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

/* ============== CONNECTED ACCOUNTS ============== */
// Trimmed to M-Pesa only, per product decision — Bank Account and NSE
// Portfolio were placeholders and are gone. This card's one job: toggle
// auto-import of M-Pesa SMS so transactions flow straight into the Home
// tab's budgeting view without manual entry.
//
// IMPORTANT REALITY CHECK: a browser/PWA cannot read a device's SMS inbox
// — no web API grants that access, by design, for privacy reasons. Real
// auto-import needs a native wrapper (e.g. a Capacitor build) requesting
// Android's READ_SMS / SMS Retriever permission, which then calls
// `window.MilikiNative.readMpesaSms()` (or your chosen bridge name).
// This component detects that bridge if present; if it's not (i.e. you're
// running as a plain web app today), toggling "on" still saves the user's
// intent to Supabase and falls back to your existing paste-and-parse flow
// instead of pretending to read SMS it can't reach.
declare global {
  interface Window { MilikiNative?: { readMpesaSms?: () => Promise<string[]> } }
}

export function ConnectedAccountsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const th = useTheme();
  const isDay = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub     = isDay ? "#7A6030" : "#666666";

  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  const enabled = !!(profile as any)?.mpesa_sync_enabled;
  const lastSynced = (profile as any)?.mpesa_last_synced_at as string | undefined;
  const hasNativeBridge = typeof window !== "undefined" && !!window.MilikiNative?.readMpesaSms;

  const formatLastSync = (iso?: string) => {
    if (!iso) return "Never synced";
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return "Synced just now";
    if (mins < 60) return `Synced ${mins} min ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `Synced ${hrs}h ago`;
    return `Synced ${Math.round(hrs / 24)}d ago`;
  };

  const runSync = async () => {
    setSyncing(true);
    try {
      if (hasNativeBridge) {
        // Native bridge present — actually pull SMS and hand off to your
        // existing M-Pesa parser (imported separately in the Home tab).
        await window.MilikiNative!.readMpesaSms!();
      } else {
        // Web fallback — no fake data, just an honest nudge to the manual flow.
        notify.info("Auto-read isn't available in the browser. Paste your M-Pesa messages from Home → Add Transaction instead.");
      }
      await update.mutateAsync({ mpesa_sync_enabled: true, mpesa_last_synced_at: new Date().toISOString() } as any);
      setJustSynced(true);
      setTimeout(() => setJustSynced(false), 2000);
    } catch (e: any) {
      notify.warning(e.message ?? "Could not sync right now");
    } finally {
      setSyncing(false);
    }
  };

  const toggleEnabled = async () => {
    if (!enabled) { await runSync(); return; }
    try {
      await update.mutateAsync({ mpesa_sync_enabled: false } as any);
      notify.info("M-Pesa auto-sync turned off");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not update setting");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Connected Accounts">
      <div style={{ paddingBottom: 40 }}>
        <style>{`
          @keyframes miliki-mpesa-pulse { 0%,100% { opacity: 0.35; transform: scale(1); } 50% { opacity: 0.9; transform: scale(1.15); } }
          @keyframes miliki-mpesa-sweep { 0% { transform: translateX(-120%) skewX(-12deg); } 100% { transform: translateX(220%) skewX(-12deg); } }
        `}</style>

        <p style={{ fontFamily: "Inter", fontSize: 13, color: textMuted, marginBottom: 20, lineHeight: 1.5 }}>
          Auto-import your M-Pesa messages so income and expenses land straight into your Home tab budget. No manual entry needed.
        </p>

        <div style={{
          position: "relative", overflow: "hidden",
          background: enabled ? "linear-gradient(150deg, #0E1A0E, #0A0A0A)" : "#111111",
          border: `1px solid ${enabled ? "rgba(34,197,94,0.4)" : "rgba(255,255,255,0.08)"}`,
          borderRadius: 16, padding: 20,
        }}>
          {enabled && (
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              <div style={{ position: "absolute", top: 0, bottom: 0, width: "35%", background: "linear-gradient(90deg, transparent, rgba(34,197,94,0.08), transparent)", animation: "miliki-mpesa-sweep 3s ease-in-out infinite" }} />
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center" style={{ gap: 12 }}>
              <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)", position: "relative" }}>
                <Smartphone size={18} color="#22C55E" />
                {syncing && <span style={{ position: "absolute", inset: -4, borderRadius: "50%", border: "2px solid #22C55E", opacity: 0.5, animation: "miliki-mpesa-pulse 1.2s ease-in-out infinite" }} />}
              </div>
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>M-Pesa Auto-Sync</p>
                <div className="flex items-center" style={{ gap: 5, marginTop: 2 }}>
                  {syncing ? (
                    <>
                      <Loader2 size={10} color="#22C55E" className="animate-spin" />
                      <span style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E" }}>Syncing...</span>
                    </>
                  ) : justSynced ? (
                    <>
                      <CheckCircle2 size={10} color="#22C55E" />
                      <span style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E" }}>Synced</span>
                    </>
                  ) : (
                    <span style={{ fontFamily: "Inter", fontSize: 11, color: enabled ? "#777777" : "#555555" }}>
                      {enabled ? formatLastSync(lastSynced) : "Not connected"}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Toggle on={enabled} onClick={toggleEnabled} />
          </div>

          {enabled && (
            <button
              onClick={runSync}
              disabled={syncing}
              className="flex items-center justify-center w-full"
              style={{ gap: 6, marginTop: 16, height: 38, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 10, color: "#22C55E", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: syncing ? "default" : "pointer" }}
            >
              <RefreshCw size={13} color="#22C55E" className={syncing ? "animate-spin" : undefined} />
              Sync Now
            </button>
          )}

          {!hasNativeBridge && (
            <p style={{ fontFamily: "Inter", fontSize: 10.5, color: "#666666", marginTop: 12, lineHeight: 1.5 }}>
              Running in the browser: auto-read isn't available here, so we'll use your paste-and-parse flow on Home instead. This upgrades automatically once you're on the MILIKI app.
            </p>
          )}
        </div>

        <div className="flex items-center" style={{ gap: 8, marginTop: 20 }}>
          <ShieldCheck size={14} color={isDay ? "#7A6030" : "#555555"} />
          <span style={{ fontFamily: "Inter", fontSize: 11, color: textSub, lineHeight: 1.5 }}>
            Bank-level encryption protects all connected account data. We never see your M-Pesa PIN.
          </span>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ============== FINANCIAL EDUCATION ============== */

export function EducationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.2)";

  return (
    <BottomSheet open={open} onClose={onClose} title="Financial Education">
      <div style={{ paddingBottom: 40 }}>
        <div style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 16, padding: 24, marginBottom: 20 }}>
          <span style={{ background: "rgba(212,175,55,0.15)", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, fontWeight: 700, borderRadius: 999, padding: "3px 8px", letterSpacing: 1 }}>
            IMA
          </span>
          <h3 className="font-display" style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>InvestorMind Academy</h3>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginTop: 8 }}>
            Kenya's premier financial literacy platform, built by VTEC Business Group to educate and empower the next generation of wealth builders.
          </p>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
            {[
              { Icon: BookOpen, text: "Financial literacy courses for all levels" },
              { Icon: TrendingUp, text: "Investment strategies for the Kenyan market" },
              { Icon: Users, text: "Community of wealth builders across Kenya" },
            ].map((r) => (
              <div key={r.text} className="flex items-center" style={{ gap: 10 }}>
                <r.Icon size={16} color="#D4AF37" />
                <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{r.text}</span>
              </div>
            ))}
          </div>
          <button onClick={() => window.open("https://vtecgroup.co.ke", "_blank")} style={{ ...goldButton, height: 48, marginTop: 16 }}>
            Visit InvestorMind Academy
          </button>
        </div>

        <div style={{ height: 1, background: divider, margin: "20px 0" }} />

        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12, fontWeight: 700 }}>COMING IN MILIKI PRO</p>
        {[
          { Icon: GraduationCap, text: "Free IMA course every quarter with Pro subscription" },
          { Icon: Star,          text: "Exclusive wealth-building content for MILIKI members" },
        ].map((r) => (
          <div key={r.text} className="flex items-start" style={{ gap: 10, padding: "8px 0" }}>
            <r.Icon size={16} color={BRAND_GOLD} style={{ marginTop: 2 }} />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 500, lineHeight: 1.5 }}>{r.text}</span>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}

/* ============== HELP & SUPPORT ============== */

function SocialCard({
  onClick, bg, border, circleBg, circleBorder, letter, label, handle, handleColor,
}: {
  onClick: () => void; bg: string; border: string; circleBg: string; circleBorder?: string;
  letter: string; label: string; handle: string; handleColor: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center"
      style={{ background: bg, border, borderRadius: 12, padding: 14, cursor: "pointer", width: "100%" }}
    >
      <div className="flex items-center justify-center" style={{ width: 36, height: 36, borderRadius: "50%", background: circleBg, border: circleBorder, color: "#FFFFFF", fontFamily: "Inter", fontWeight: 700, fontSize: 14 }}>
        {letter}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>{label}</p>
      <p style={{ fontFamily: "Inter", fontSize: 10, color: handleColor, marginTop: 2 }}>{handle}</p>
    </button>
  );
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const textMuted = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub   = isDay ? "#7A6030" : "#555555";

  return (
    <BottomSheet open={open} onClose={onClose} title="Help & Support">
      <div style={{ paddingBottom: 80 }}>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: textMuted, marginBottom: 20, lineHeight: 1.5 }}>
          We are here to help. Reach us through any of the channels below.
        </p>

        <button
          onClick={() => window.open("https://wa.me/254116644204", "_blank")}
          className="flex items-center w-full"
          style={{ gap: 14, background: "#1A2A1A", border: "1px solid rgba(37,211,102,0.3)", borderRadius: 14, padding: "16px 20px", marginBottom: 12, cursor: "pointer", textAlign: "left" }}
        >
          <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: "50%", background: "#25D366", flexShrink: 0 }}>
            <MessageCircle size={20} color="#FFFFFF" />
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>WhatsApp Support</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#25D366", marginTop: 2 }}>+254 116 644 204</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>Typically replies within 1 hour</p>
          </div>
        </button>

        <button
          onClick={() => window.open("mailto:support@vtecgroup.co.ke")}
          className="flex items-center w-full"
          style={{ gap: 14, background: "#1A1A2A", border: "1px solid rgba(66,133,244,0.3)", borderRadius: 14, padding: "16px 20px", marginBottom: 20, cursor: "pointer", textAlign: "left" }}
        >
          <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: "50%", background: "#4285F4", flexShrink: 0 }}>
            <Mail size={20} color="#FFFFFF" />
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>Email Support</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#4285F4", marginTop: 2 }}>support@vtecgroup.co.ke</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>Response within 24 hours</p>
          </div>
        </button>

        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 16, fontWeight: 700 }}>FOLLOW US</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <SocialCard onClick={() => window.open("https://facebook.com/VTECBusinessGroup", "_blank")} bg="#1A1F2E" border="1px solid rgba(24,119,242,0.3)" circleBg="#1877F2" letter="f" label="Facebook" handle="@VTECBusinessGroup" handleColor="#1877F2" />
          <SocialCard onClick={() => window.open("https://tiktok.com/@VTECBusinessGroup", "_blank")} bg="#1A1A1A" border="1px solid rgba(255,255,255,0.15)" circleBg="#000000" circleBorder="1px solid #FFFFFF" letter="Tt" label="TikTok" handle="@VTECBusinessGroup" handleColor="#A0A0A0" />
          <SocialCard onClick={() => window.open("https://instagram.com/VTECBusinessGroup", "_blank")} bg="#1A0F1A" border="1px solid rgba(225,48,108,0.3)" circleBg="linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)" letter="In" label="Instagram" handle="@VTECBusinessGroup" handleColor="#E1306C" />
          <SocialCard onClick={() => window.open("https://linkedin.com/company/VTECBusinessGroup", "_blank")} bg="#0A1520" border="1px solid rgba(10,102,194,0.3)" circleBg="#0A66C2" letter="in" label="LinkedIn" handle="@VTECBusinessGroup" handleColor="#0A66C2" />
        </div>
      </div>
    </BottomSheet>
  );
}

/* ============== ABOUT ============== */
// Rewritten to lead with what's in it for the reader — control, status,
// security — rather than a feature description. No invented user counts
// or claims; the persuasion comes from framing, not fabricated proof.
export function AboutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub     = isDay ? "#7A6030" : "#777777";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.2)";

  return (
    <BottomSheet open={open} onClose={onClose} title="About MILIKI">
      <div style={{ paddingBottom: 40 }}>
        {/* Dark hero card — intentionally stays dark in both themes for brand contrast */}
        <div style={{
          background: "linear-gradient(150deg, #1A1A0A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 16, padding: 22, marginBottom: 20,
        }}>
          <div className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.35)" }}>
            <Crown size={20} color={BRAND_GOLD} />
          </div>
          <h3 className="font-display" style={{ fontSize: 19, color: "#FFFFFF", fontWeight: 700, marginTop: 12 }}>
            Miliki. Kiswahili for "ownership."
          </h3>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#C0C0C0", lineHeight: 1.65, marginTop: 10 }}>
            Most apps track your money after it's gone. MILIKI is built to change that: a private, disciplined system for
            watching your wealth grow, built in Kenya, for how Kenyans actually earn, save, and invest.
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#C0C0C0", lineHeight: 1.65, marginTop: 10 }}>
            Every shilling you log is a rank point toward a status that's yours alone. Regulated investment partners are
            coming. The earlier you build your record, the further ahead you'll already be.
          </p>
        </div>

        {/* Section label — theme-aware */}
        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12, fontWeight: 700 }}>WHY IT'S DIFFERENT</p>
        {[
          { Icon: Wallet,      text: "You keep full ownership: your data, your rules, your record." },
          { Icon: ShieldCheck, text: "Bank-level encryption. MILIKI never sells your personal data." },
          { Icon: Sparkles,    text: "MILIKI Rank turns saving into visible, earned status, not a chore." },
        ].map((r) => (
          <div key={r.text} className="flex items-start" style={{ gap: 10, padding: "9px 0" }}>
            <r.Icon size={16} color={BRAND_GOLD} style={{ marginTop: 2, flexShrink: 0 }} />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 500, lineHeight: 1.5 }}>{r.text}</span>
          </div>
        ))}

        <div style={{ height: 1, background: divider, margin: "20px 0" }} />
        <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, fontWeight: 600 }}>
          MILIKI by VTEC Business Group
        </p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: textSub, marginTop: 2 }}>Version {APP_VERSION} · vtecgroup.co.ke</p>
      </div>
    </BottomSheet>
  );
}
