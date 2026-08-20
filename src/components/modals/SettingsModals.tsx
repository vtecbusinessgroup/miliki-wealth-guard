import { useState, useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell, TrendingUp, Activity, Star, Landmark,
  ShieldCheck, Lock, Eye, EyeOff, Trash2,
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
import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor } from "@capacitor/core";
import { SMSInboxReader } from '@solimanware/capacitor-sms-reader';

// ── Native notification permission + push registration ───────────────────────
// Called whenever the user enables any notification toggle for the first time,
// or taps a toggle that is currently off.
//
// On native (Capacitor Android/iOS):
//   1. Requests LocalNotifications permission  (in-app scheduled alerts)
//   2. Requests PushNotifications permission   (FCM / APNs)
//   3. Calls PushNotifications.register()      → fires 'registration' event
//      which is handled by usePushNotifications hook (upserts token to DB)
//   4. Schedules an initial in-app wealth-tip notification 1 hour out
//
// On web: LocalNotifications is a no-op; PushNotifications is skipped entirely.
async function requestNotificationPermission(): Promise<boolean> {
  try {
    // ── A. Local (in-app scheduled) notifications ────────────────────────────
    const localPerm = await LocalNotifications.requestPermissions();
    if (localPerm.display !== "granted") {
      console.warn("[Notifications] Local permission denied.");
      notify.warning("Notifications blocked. Enable them in your device settings to receive alerts.");
      return false;
    }

    console.log("[Notifications] Local permission granted.");

    if (Capacitor.isNativePlatform()) {
      // ── B. Push (FCM / APNs) notifications ──────────────────────────────
      // Check first to avoid re-prompting if already granted.
      let pushPerm = await PushNotifications.checkPermissions();

      if (pushPerm.receive === "prompt") {
        pushPerm = await PushNotifications.requestPermissions();
      }

      if (pushPerm.receive === "granted") {
        // Triggers the 'registration' event → usePushNotifications upserts
        // the FCM/APNs token to public.device_tokens automatically.
        await PushNotifications.register();
        console.log("[Notifications] Push registration triggered.");
      } else {
        // Push denied but local granted — still allow in-app alerts.
        console.warn("[Notifications] Push permission denied; in-app only.");
      }

      // ── C. Schedule initial in-app wealth-tip (1 hour from now) ─────────
      await LocalNotifications.schedule({
        notifications: [
          {
            title:        "MILIKI Wealth Tip",
            body:         "Consistent budgeting today builds financial freedom tomorrow.",
            id:           1,
            schedule:     { at: new Date(Date.now() + 1000 * 60 * 60) },
            sound:        undefined,
            attachments:  [],
            actionTypeId: "",
            extra:        null,
          },
        ],
      });
    }

    return true;
  } catch (error) {
    console.error("[Notifications] Error requesting permission:", error);
    return false;
  }
}

const BRAND_GOLD = "#D4AF37";

/* ============================================================
   NOTIFICATIONS
   ============================================================ */
const NOTIF_OPTIONS: {
  key: keyof NotificationPrefs; Icon: any; label: string; sub: string; cadence: string;
}[] = [
  { key: "goal_reminders",     Icon: Bell,       label: "Goal Reminders",     sub: "Get reminded about your savings goals weekly",       cadence: "Weekly"       },
  { key: "wealth_tips",        Icon: TrendingUp, label: "Wealth Tips",        sub: "Daily financial wisdom to keep you motivated",        cadence: "Daily"        },
  { key: "transaction_alerts", Icon: Activity,   label: "Transaction Alerts", sub: "Notifications when income or expenses are logged",   cadence: "Real-time"    },
  { key: "miliki_updates",     Icon: Star,       label: "MILIKI Updates",     sub: "New features and product announcements",             cadence: "As released"  },
  { key: "investment_alerts",  Icon: Landmark,   label: "Investment Alerts",  sub: "When new investment partners go live on MILIKI",     cadence: "As available" },
];

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  const { mode } = useTheme();
  const isDay = mode === "day";
  return (
    <button
      onClick={onClick}
      style={{
        width: 42, height: 24, borderRadius: 999,
        background: on
          ? "linear-gradient(135deg, #D4AF37, #A8860C)"
          : (isDay ? "rgba(0,0,0,0.18)" : "#333333"),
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
  const th     = useTheme();
  const isDay  = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub     = isDay ? "#7A6030" : "#555555";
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
        /* table not yet deployed — safe to ignore */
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
        <div style={{
          display: "flex", gap: 10,
          background: "rgba(212,175,55,0.06)", border: "1px solid rgba(212,175,55,0.2)",
          borderRadius: 12, padding: "12px 14px", marginBottom: 20,
        }}>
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
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 3,
                    fontFamily: "Inter", fontSize: 9, color: cadenceText,
                    background: cadenceBg, borderRadius: 999, padding: "2px 7px",
                  }}>
                    <Clock size={9} /> {o.cadence}
                  </span>
                </div>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: textSub, marginTop: 2 }}>{o.sub}</p>
              </div>
            </div>
            <Toggle
              on={prefs[o.key]}
              onClick={async () => {
                const turningOn = !prefs[o.key];
                if (turningOn) {
                  // Request native OS notification permission before enabling.
                  // If the user denies, we keep the pref off so the DB isn't
                  // updated with a setting the OS will silently suppress.
                  const granted = await requestNotificationPermission();
                  if (!granted) return;
                }
                setPrefs((p) => ({ ...p, [o.key]: turningOn }));
              }}
            />
          </div>
        ))}

        <button onClick={save} disabled={update.isPending} style={{ ...goldButton, height: 48, marginTop: 20 }}>
          {update.isPending ? "Saving..." : "Save Preferences"}
        </button>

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
              <span style={{
                width: 6, height: 6, borderRadius: "50%",
                background: n.read ? (isDay ? "rgba(0,0,0,0.2)" : "#333333") : BRAND_GOLD,
                marginTop: 6, flexShrink: 0,
              }} />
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

/* ============================================================
   SECURITY & PRIVACY
   ============================================================ */
export function SecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const th       = useTheme();
  const isDay    = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "#1A1A1A";

  const [cur, setCur]         = useState("");
  const [next, setNext]       = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving]   = useState(false);

  /* ── password-visibility toggles ── */
  const [showCur,     setShowCur]     = useState(false);
  const [showNext,    setShowNext]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focusedPw,   setFocusedPw]  = useState<"cur" | "next" | "confirm" | null>(null);

  type DeleteStep = "idle" | "warning" | "code" | "done";
  const [deleteStep,    setDeleteStep]    = useState<DeleteStep>("idle");
  const [sendingCode,   setSendingCode]   = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [maskedTarget,  setMaskedTarget]  = useState("");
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
          {/* ── helper: renders one themed password field ── */}
          {(
            [
              { key: "cur"     as const, label: "Current Password",     value: cur,     setValue: setCur,     show: showCur,     setShow: setShowCur     },
              { key: "next"    as const, label: "New Password",          value: next,    setValue: setNext,    show: showNext,    setShow: setShowNext    },
              { key: "confirm" as const, label: "Confirm New Password",  value: confirm, setValue: setConfirm, show: showConfirm, setShow: setShowConfirm },
            ] as const
          ).map(({ key, label, value, setValue, show, setShow }) => {
            const isFocused = focusedPw === key;
            const borderColor = isFocused
              ? BRAND_GOLD
              : isDay ? "rgba(139,105,20,0.25)" : "rgba(255,255,255,0.08)";
            return (
              <div key={key}>
                <label style={labelStyle}>{label}</label>
                {/* wrapper — position:relative so icons can sit inside */}
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  {/* Left: lock icon */}
                  <Lock
                    size={15}
                    color={isFocused ? BRAND_GOLD : (isDay ? "#8B6914" : "#555555")}
                    style={{
                      position: "absolute",
                      left: 14,
                      pointerEvents: "none",
                      transition: "color 0.2s",
                      flexShrink: 0,
                    }}
                  />
                  {/* The actual input */}
                  <input
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onFocus={() => setFocusedPw(key)}
                    onBlur={() => setFocusedPw(null)}
                    style={{
                      width: "100%",
                      height: 52,
                      borderRadius: 12,
                      border: `1.5px solid ${borderColor}`,
                      background: isDay ? "rgba(139,105,20,0.06)" : "#111111",
                      color: textPrimary,
                      fontFamily: "Inter",
                      fontSize: 14,
                      paddingLeft: 42,
                      paddingRight: 48,
                      outline: "none",
                      transition: "border-color 0.2s",
                      boxSizing: "border-box",
                    }}
                  />
                  {/* Right: eye toggle */}
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    style={{
                      position: "absolute",
                      right: 14,
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: 4,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: isFocused ? BRAND_GOLD : (isDay ? "#8B6914" : "#555555"),
                      transition: "color 0.2s",
                    }}
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show
                      ? <EyeOff size={16} />
                      : <Eye    size={16} />
                    }
                  </button>
                </div>
              </div>
            );
          })}

          <button onClick={updatePassword} disabled={saving} style={{ ...goldButton, height: 48 }}>
            {saving ? "Updating..." : "Update Password"}
          </button>
        </div>

        <div style={{ height: 1, background: isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.2)", margin: "24px 0" }} />

        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12 }}>DATA & PRIVACY</p>
        {[
          { Icon: ShieldCheck, text: "Your data is encrypted and stored securely" },
          { Icon: Lock,        text: "MILIKI never sells your personal data" },
          { Icon: Eye,         text: "You control what you share" },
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
          <div
            onClick={() => setDeleteStep("idle")}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
          >
            <div onClick={(e) => e.stopPropagation()} style={{ background: "#161616", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%", border: "1px solid rgba(239,68,68,0.3)" }}>
              <div className="flex items-center" style={{ gap: 10, marginBottom: 16 }}>
                <AlertTriangle size={20} color="#EF4444" />
                <h3 style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#EF4444" }}>Delete Account?</h3>
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginBottom: 20 }}>
                This will permanently delete your account, all goals, transactions, and financial data after a 30-day grace period. This action cannot be undone.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setDeleteStep("idle")}
                  style={{ flex: 1, height: 44, background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#FFFFFF", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 10, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={requestDeletion}
                  disabled={sendingCode}
                  style={{ flex: 1, height: 44, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", color: "#EF4444", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 10, cursor: "pointer" }}
                >
                  {sendingCode ? "Sending..." : "Yes, Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: code */}
        {deleteStep === "code" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#161616", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%", border: "1px solid rgba(239,68,68,0.3)" }}>
              <h3 style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#FFFFFF", marginBottom: 8 }}>Confirm Deletion</h3>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginBottom: 20 }}>
                Enter the 6-digit code sent to <span style={{ color: BRAND_GOLD }}>{maskedTarget}</span>
              </p>
              <CodeInput length={6} onComplete={confirmDeletion} loading={verifyingCode} />
              <button
                onClick={() => setDeleteStep("idle")}
                style={{ marginTop: 16, width: "100%", height: 40, background: "transparent", border: "none", color: "#555555", fontFamily: "Inter", fontSize: 13, cursor: "pointer" }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Step 3: done */}
        {deleteStep === "done" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.9)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#161616", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%", textAlign: "center", border: "1px solid rgba(239,68,68,0.3)" }}>
              <h3 style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: "#FFFFFF", marginBottom: 8 }}>Account Scheduled for Deletion</h3>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6 }}>
                Your account and all data will be permanently deleted on <span style={{ color: "#EF4444" }}>{scheduledDate}</span>. You have been signed out.
              </p>
              <button
                onClick={() => navigate({ to: "/auth" })}
                style={{ marginTop: 20, width: "100%", height: 44, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", color: "#EF4444", fontFamily: "Inter", fontSize: 13, fontWeight: 700, borderRadius: 10, cursor: "pointer" }}
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

/* ============================================================
   CONNECTED ACCOUNTS
   ============================================================ */
// NOTE: The global Window declaration for MilikiNative now lives in
// src/hooks/useMpesaSync.ts so it is shared across the whole app.
// We keep a local ambient augmentation here as a safety fallback so
// this modal compiles even if the hook file isn't imported yet.
declare global {
  interface Window {
    MilikiNative?: { readMpesaSms?: () => Promise<void> };
  }
}

function formatLastSync(iso: string | null | undefined): string {
  if (!iso) return "Never synced";
  try {
    const d    = new Date(iso);
    const now  = Date.now();
    const diff = now - d.getTime();
    if (diff < 60000)   return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  } catch { return "Unknown"; }
}

export function ConnectedAccountsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const th     = useTheme();
  const isDay  = th.mode === "day";
  const textMuted = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub   = isDay ? "#7A6030" : "#555555";

  const enabled    = !!(profile as any)?.mpesa_sync_enabled;
  const lastSynced = (profile as any)?.mpesa_last_synced_at as string | null;
  const [syncing,    setSyncing]    = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  // ── Native bridge detection ────────────────────────────────────────────────
  // Re-evaluated each render so it reacts if the bridge becomes available
  // mid-session (e.g. PWA install completing in the background).
  const hasNativeBridge =
    typeof window !== "undefined" &&
    typeof window.MilikiNative?.readMpesaSms === "function";

  // ── Native background listener lifecycle ──────────────────────────────────
  // When auto-sync is enabled and we are on a native device, keep the
  // CustomEvent listener alive for the lifetime of this modal.  On web this
  // effect is a no-op (hasNativeBridge is false).
  useEffect(() => {
    if (!open || !enabled || !hasNativeBridge) return;

    const handleIncoming = () => {
      // Actual message parsing is handled by the useMpesaSync hook inside
      // MpesaSyncModal.  This listener's only job in Settings is to update
      // the "last synced" timestamp so the status row feels live.
      update
        .mutateAsync({ mpesa_last_synced_at: new Date().toISOString() } as any)
        .catch(() => { /* non-critical */ });
    };

    window.addEventListener("onMpesaMessageReceived", handleIncoming);
    return () => {
      window.removeEventListener("onMpesaMessageReceived", handleIncoming);
    };
  }, [open, enabled, hasNativeBridge]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── runSync ────────────────────────────────────────────────────────────────
  const runSync = async () => {
    setSyncing(true);
    try {
      if (hasNativeBridge) {
        // Triggers the native permission dialogue + starts background SMS scan.
        await window.MilikiNative!.readMpesaSms!();
      } else {
        notify.info(
          "Auto-read isn't available in the browser. " +
          "Paste your M-Pesa messages from Home → Add Transaction instead."
        );
      }
      await update.mutateAsync({
        mpesa_sync_enabled: true,
        mpesa_last_synced_at: new Date().toISOString(),
      } as any);
      setJustSynced(true);
      setTimeout(() => setJustSynced(false), 2000);
    } catch (e: any) {
      notify.warning(e.message ?? "Could not sync right now");
    } finally {
      setSyncing(false);
    }
  };

  // ── toggleEnabled ──────────────────────────────────────────────────────────
  const toggleEnabled = async () => {
    if (!enabled) {
      // ── Turning ON ──────────────────────────────────────────────────────
      await runSync();

      if (hasNativeBridge) {
        notify.success(
          "M-Pesa Auto-Sync enabled. New messages will import automatically."
        );
      } else {
        notify.success(
          "M-Pesa Auto-Sync enabled. " +
          "Auto-Sync is waiting for the native app installation. " +
          "Use Manual Paste on Home for now."
        );
      }
    } else {
      // ── Turning OFF ─────────────────────────────────────────────────────
      // Remove native listener (the useEffect above cleans up via its own
      // dependency change; the DB write below flips enabled → false).
      try {
        await update.mutateAsync({ mpesa_sync_enabled: false } as any);
        notify.info("M-Pesa Auto-Sync disabled. No new messages will be imported.");
      } catch (e: any) {
        notify.warning(e.message ?? "Could not update setting");
      }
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
          Auto-import your M-Pesa messages so income and expenses land straight
          into your Home tab budget. No manual entry needed.
        </p>

        {/* ── M-Pesa card ─────────────────────────────────────────────────── */}
        <div style={{
          position: "relative", overflow: "hidden",
          background: enabled ? "linear-gradient(150deg, #0E1A0E, #0A0A0A)" : "#111111",
          border: `1px solid ${enabled ? "rgba(34,197,94,0.4)" : "rgba(255,255,255,0.08)"}`,
          borderRadius: 16, padding: 20,
        }}>
          {/* Animated sweep overlay when enabled */}
          {enabled && (
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              <div style={{
                position: "absolute", top: 0, bottom: 0, width: "35%",
                background: "linear-gradient(90deg, transparent, rgba(34,197,94,0.08), transparent)",
                animation: "miliki-mpesa-sweep 3s ease-in-out infinite",
              }} />
            </div>
          )}

          {/* Header row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center" style={{ gap: 12 }}>
              <div className="flex items-center justify-center" style={{
                width: 40, height: 40, borderRadius: "50%",
                background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)",
                position: "relative",
              }}>
                <Smartphone size={18} color="#22C55E" />
                {syncing && (
                  <span style={{
                    position: "absolute", inset: -4, borderRadius: "50%",
                    border: "2px solid #22C55E", opacity: 0.5,
                    animation: "miliki-mpesa-pulse 1.2s ease-in-out infinite",
                  }} />
                )}
              </div>
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>
                  M-Pesa Auto-Sync
                </p>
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

            {/* Toggle — calls the enhanced toggleEnabled above */}
            <Toggle on={enabled} onClick={toggleEnabled} />
          </div>

          {/* Sync Now button (only when enabled) */}
          {enabled && (
            <button
              onClick={runSync}
              disabled={syncing}
              className="flex items-center justify-center w-full"
              style={{
                gap: 6, marginTop: 16, height: 38,
                background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.3)",
                borderRadius: 10, color: "#22C55E", fontFamily: "Inter", fontSize: 12,
                fontWeight: 700, cursor: syncing ? "default" : "pointer",
              }}
            >
              <RefreshCw size={13} color="#22C55E" className={syncing ? "animate-spin" : undefined} />
              Sync Now
            </button>
          )}

          {/* Browser fallback note */}
          {!hasNativeBridge && (
            <p style={{ fontFamily: "Inter", fontSize: 10.5, color: "#666666", marginTop: 12, lineHeight: 1.5 }}>
              Running in the browser: auto-read isn't available here, so we'll
              use your paste-and-parse flow on Home instead. This upgrades
              automatically once you're on the MILIKI app.
            </p>
          )}
        </div>

        {/* ── Security note ────────────────────────────────────────────────── */}
        <div className="flex items-center" style={{ gap: 8, marginTop: 20 }}>
          <ShieldCheck size={14} color={isDay ? "#7A6030" : "#555555"} />
          <span style={{ fontFamily: "Inter", fontSize: 11, color: textSub, lineHeight: 1.5 }}>
            Bank-level encryption protects all connected account data.
            We never see your M-Pesa PIN.
          </span>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ============================================================
   FINANCIAL EDUCATION
   ============================================================ */
export function EducationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th     = useTheme();
  const isDay  = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.2)";

  return (
    <BottomSheet open={open} onClose={onClose} title="Financial Education">
      <div style={{ paddingBottom: 40 }}>
        {/* IMA hero card */}
        <div style={{
          background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 16, padding: 24, marginBottom: 20,
        }}>
          <span style={{
            background: "rgba(212,175,55,0.15)", color: "#D4AF37",
            fontFamily: "Inter", fontSize: 10, fontWeight: 700,
            borderRadius: 999, padding: "3px 8px", letterSpacing: 1,
          }}>
            IMA
          </span>
          <h3 className="font-display" style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>
            InvestorMind Academy
          </h3>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6, marginTop: 8 }}>
            Kenya's premier financial literacy platform, built by VTEC Business Group to educate and empower the next generation of wealth builders.
          </p>
          <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
            {[
              { Icon: BookOpen,   text: "Financial literacy courses for all levels" },
              { Icon: TrendingUp, text: "Investment strategies for the Kenyan market" },
              { Icon: Users,      text: "Community of wealth builders across Kenya" },
            ].map((r) => (
              <div key={r.text} className="flex items-center" style={{ gap: 10 }}>
                <r.Icon size={16} color="#D4AF37" />
                <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{r.text}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => window.open("https://vtecgroup.co.ke", "_blank")}
            style={{ ...goldButton, height: 48, marginTop: 16 }}
          >
            Visit InvestorMind Academy
          </button>
        </div>

        <div style={{ height: 1, background: divider, margin: "20px 0" }} />

        {/* Updated to reference Financial Free (not "MILIKI PRO") */}
        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12, fontWeight: 700 }}>
          INCLUDED IN FINANCIAL FREE
        </p>
        {[
          { Icon: GraduationCap, text: "Free IMA course every quarter with your Financial Free plan" },
          { Icon: Star,          text: "Exclusive wealth-building content for MILIKI Financial Free members" },
        ].map((r) => (
          <div key={r.text} className="flex items-start" style={{ gap: 10, padding: "8px 0" }}>
            <r.Icon size={16} color={BRAND_GOLD} style={{ marginTop: 2 }} />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 500, lineHeight: 1.5 }}>
              {r.text}
            </span>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}

/* ============================================================
   HELP & SUPPORT
   ============================================================ */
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
      <div className="flex items-center justify-center" style={{
        width: 36, height: 36, borderRadius: "50%",
        background: circleBg, border: circleBorder,
        color: "#FFFFFF", fontFamily: "Inter", fontWeight: 700, fontSize: 14,
      }}>
        {letter}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>{label}</p>
      <p style={{ fontFamily: "Inter", fontSize: 10, color: handleColor, marginTop: 2 }}>{handle}</p>
    </button>
  );
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th     = useTheme();
  const isDay  = th.mode === "day";
  const textMuted = isDay ? "#5C4A1E" : "#A0A0A0";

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
          <SocialCard onClick={() => window.open("https://facebook.com/VTECBusinessGroup", "_blank")}   bg="#1A1F2E" border="1px solid rgba(24,119,242,0.3)"    circleBg="#1877F2"  letter="f"  label="Facebook"   handle="@VTECBusinessGroup" handleColor="#1877F2"  />
          <SocialCard onClick={() => window.open("https://tiktok.com/@VTECBusinessGroup", "_blank")}    bg="#1A1A1A" border="1px solid rgba(255,255,255,0.15)"   circleBg="#000000" circleBorder="1px solid #FFFFFF" letter="Tt" label="TikTok"    handle="@VTECBusinessGroup" handleColor="#A0A0A0"  />
          <SocialCard onClick={() => window.open("https://instagram.com/VTECBusinessGroup", "_blank")}  bg="#1A0F1A" border="1px solid rgba(225,48,108,0.3)"    circleBg="linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)" letter="In" label="Instagram" handle="@VTECBusinessGroup" handleColor="#E1306C" />
          <SocialCard onClick={() => window.open("https://linkedin.com/company/VTECBusinessGroup", "_blank")} bg="#0A1520" border="1px solid rgba(10,102,194,0.3)" circleBg="#0A66C2" letter="in" label="LinkedIn"  handle="@VTECBusinessGroup" handleColor="#0A66C2"  />
        </div>
      </div>
    </BottomSheet>
  );
}

/* ============================================================
   ABOUT MILIKI
   ============================================================ */
export function AboutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th     = useTheme();
  const isDay  = th.mode === "day";
  const textPrimary = th.textPrimary;
  const textMuted   = isDay ? "#5C4A1E" : "#A0A0A0";
  const textSub     = isDay ? "#7A6030" : "#777777";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.2)";

  return (
    <BottomSheet open={open} onClose={onClose} title="About MILIKI">
      <div style={{ paddingBottom: 40 }}>
        {/* Dark hero — stays dark in both themes for brand contrast */}
        <div style={{
          background: "linear-gradient(150deg, #1A1A0A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 16, padding: 22, marginBottom: 20,
        }}>
          <div className="flex items-center justify-center" style={{
            width: 44, height: 44, borderRadius: "50%",
            background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.35)",
          }}>
            <Crown size={20} color={BRAND_GOLD} />
          </div>
          <h3 className="font-display" style={{ fontSize: 19, color: "#FFFFFF", fontWeight: 700, marginTop: 12 }}>
            Miliki. Kiswahili for "ownership."
          </h3>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#C0C0C0", lineHeight: 1.65, marginTop: 10 }}>
            Most apps track your money after it's gone. MILIKI is built to change that: a private, disciplined system for watching your wealth grow, built in Kenya, for how Kenyans actually earn, save, and invest.
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#C0C0C0", lineHeight: 1.65, marginTop: 10 }}>
            Every shilling you log is a rank point toward a status that's yours alone. Regulated investment partners are coming. The earlier you build your record, the further ahead you'll already be.
          </p>
        </div>

        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 2, marginBottom: 12, fontWeight: 700 }}>WHY IT'S DIFFERENT</p>
        {[
          { Icon: Wallet,      text: "You keep full ownership: your data, your rules, your record." },
          { Icon: ShieldCheck, text: "Bank-level encryption. MILIKI never sells your personal data." },
          { Icon: Sparkles,    text: "MILIKI Rank turns saving into visible, earned status — not a chore." },
        ].map((r) => (
          <div key={r.text} className="flex items-start" style={{ gap: 10, padding: "9px 0" }}>
            <r.Icon size={16} color={BRAND_GOLD} style={{ marginTop: 2, flexShrink: 0 }} />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 500, lineHeight: 1.5 }}>{r.text}</span>
          </div>
        ))}

        <div style={{ height: 1, background: divider, margin: "20px 0" }} />
        <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, fontWeight: 600 }}>MILIKI by VTEC Business Group</p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: textSub, marginTop: 2 }}>Version {APP_VERSION} · vtecgroup.co.ke</p>
      </div>
    </BottomSheet>
  );
}
