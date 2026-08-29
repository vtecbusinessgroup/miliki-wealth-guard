import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell, TrendingUp, Activity, Star, Landmark,
  ShieldCheck, Lock, Eye, EyeOff, Trash2,
  Smartphone, BookOpen, Users, GraduationCap,
  MessageCircle, Mail, Clock, RefreshCw, AlertTriangle, Crown, Sparkles, Wallet,
  Globe, Rocket, Briefcase, CheckCircle, ExternalLink
} from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useProfile, useUpdateProfile, useAddTransaction, type NotificationPrefs } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { APP_VERSION } from "@/lib/version";
import { CodeInput } from "../auth/CodeInput";
import { callAccountSecurity } from "@/lib/accountSecurity";
import { useTheme } from "@/hooks/useTheme";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { parseMpesaBlob } from "@/utils/mpesaParser";

const MessageReader = registerPlugin<any>("MessageReader");

async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (!Capacitor.isNativePlatform()) return true;

    const localPerm = await LocalNotifications.requestPermissions();
    if (localPerm.display !== "granted") {
      notify.warning("Notifications blocked. Enable them in your device settings.");
      return false;
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          title: "MILIKI Wealth Tip",
          body: "Consistent budgeting today builds financial freedom tomorrow.",
          id: 1,
          schedule: { at: new Date(Date.now() + 1000 * 60 * 60) },
        },
      ],
    });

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
        width: 44, height: 26, borderRadius: 999,
        background: on ? "linear-gradient(135deg, #22C55E, #16A34A)" : (isDay ? "rgba(0,0,0,0.18)" : "#333333"),
        border: "none", position: "relative", cursor: "pointer", flexShrink: 0,
        transition: "background 0.2s ease",
      }}
    >
      <span style={{
        position: "absolute", top: 3, left: on ? 21 : 3,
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

  useEffect(() => {
    if (profile?.notification_preferences && open) setPrefs(profile.notification_preferences);
  }, [profile, open]);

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
            Every alert below reaches you instantly in the app, and by email.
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
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <Lock
                    size={15}
                    color={isFocused ? BRAND_GOLD : (isDay ? "#8B6914" : "#555555")}
                    style={{ position: "absolute", left: 14, pointerEvents: "none", transition: "color 0.2s", flexShrink: 0 }}
                  />
                  <input
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onFocus={() => setFocusedPw(key)}
                    onBlur={() => setFocusedPw(null)}
                    style={{
                      width: "100%", height: 52, borderRadius: 12,
                      border: `1.5px solid ${borderColor}`,
                      background: isDay ? "rgba(139,105,20,0.06)" : "#111111",
                      color: textPrimary, fontFamily: "Inter", fontSize: 14,
                      paddingLeft: 42, paddingRight: 48, outline: "none",
                      transition: "border-color 0.2s", boxSizing: "border-box",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    style={{
                      position: "absolute", right: 14, background: "transparent", border: "none", cursor: "pointer",
                      padding: 4, display: "flex", alignItems: "center", justifyContent: "center",
                      color: isFocused ? BRAND_GOLD : (isDay ? "#8B6914" : "#555555"), transition: "color 0.2s",
                    }}
                  >
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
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
                This will permanently delete all your data. You will receive a confirmation email with a code to verify this action.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setDeleteStep("idle")}
                  style={{ flex: 1, height: 44, borderRadius: 10, background: "transparent", border: "1px solid #333", color: "#FFF", fontFamily: "Inter", fontSize: 14, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={requestDeletion}
                  disabled={sendingCode}
                  style={{ flex: 1, height: 44, borderRadius: 10, background: "#EF4444", border: "none", color: "#FFF", fontFamily: "Inter", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                >
                  {sendingCode ? "Sending…" : "Send Code"}
                </button>
              </div>
            </div>
          </div>
        )}

        {deleteStep === "code" && (
          <div
            onClick={() => setDeleteStep("idle")}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
          >
            <div onClick={(e) => e.stopPropagation()} style={{ background: "#161616", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%", border: "1px solid rgba(239,68,68,0.3)" }}>
              <h3 style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#EF4444", marginBottom: 8 }}>Enter Verification Code</h3>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 20 }}>
                A 6-digit code was sent to {maskedTarget}
              </p>
              <CodeInput length={6} onComplete={confirmDeletion} loading={verifyingCode} />
            </div>
          </div>
        )}

        {deleteStep === "done" && (
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
          >
            <div style={{ background: "#161616", borderRadius: 20, padding: 24, maxWidth: 340, width: "100%", border: "1px solid rgba(239,68,68,0.3)" }}>
              <h3 style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#FFFFFF", marginBottom: 8 }}>Account Deletion Scheduled</h3>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.6 }}>
                Your account is scheduled for deletion on {scheduledDate}. You have been signed out.
              </p>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

/* ============================================================
   CONNECTED ACCOUNTS (M-Pesa Auto-Sync)
   ============================================================ */

/**
 * Classifies Claude's backend error thrown during transaction insert.
 */
function classifyInsertError(err: unknown): "LIMIT_EXCEEDED" | "DUPLICATE" | "OTHER" {
  const msg = (err as any)?.message ?? "";
  const code = (err as any)?.code ?? "";

  if (msg.includes("LIMIT_EXCEEDED")) return "LIMIT_EXCEEDED";
  if (code === "23505" || msg.toLowerCase().includes("unique")) return "DUPLICATE";

  return "OTHER";
}

export function ConnectedAccountsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const addTransaction = useAddTransaction();
  const th = useTheme();
  const isDay = th.mode === "day";
  const textMuted = isDay ? "#5C4A1E" : "#A0A0A0";

  const enabled = !!(profile as any)?.mpesa_sync_enabled;
  const [syncing, setSyncing] = useState(false);

  const executeMpesaSync = async () => {
    setSyncing(true);
    let importedCount = 0;
    let limitHit = false;

    try {
      if (Capacitor.isNativePlatform()) {
        const result = await MessageReader.getMessages({
          filter: { sender: "MPESA", limit: 50 },
        });

        const messages: any[] = result?.messages ?? result?.smsList ?? [];

        if (messages.length > 0) {
          const fullBlob = messages.map((m: any) => m.body).join("\n\n");
          const parsed = parseMpesaBlob(fullBlob);

          for (const tx of parsed) {
            try {
              await addTransaction.mutateAsync({
                type: tx.type,
                amount: tx.amount,
                category: tx.category,
                description: tx.description,
                date: tx.date,
                receipt_number: tx.receipt_number,
              } as any);
              importedCount++;
            } catch (err: unknown) {
              const kind = classifyInsertError(err);

              if (kind === "LIMIT_EXCEEDED") {
                notify.warning("Plan limit reached. Upgrade to import more.");
                limitHit = true;
                break;
              }

              if (kind === "DUPLICATE") {
                continue;
              }

              console.error("[M-Pesa Sync] Insert error:", err);
            }
          }
        }
      }

      if (!limitHit) {
        await update.mutateAsync({
          mpesa_sync_enabled: true,
          mpesa_last_synced_at: new Date().toISOString(),
        } as any);
      }

      if (importedCount > 0) {
        notify.success(`Imported ${importedCount} new M-Pesa transaction${importedCount > 1 ? "s" : ""}!`);
      } else if (!limitHit) {
        notify.success("M-Pesa Auto-Sync is live and up to date.");
      }
    } catch (e: any) {
      console.error("[M-Pesa Sync] Fatal error:", e);
      notify.warning("Ensure SMS permissions are granted in your phone settings.");
    } finally {
      setSyncing(false);
    }
  };

  const toggleEnabled = async () => {
    if (!enabled) {
      await executeMpesaSync();
    } else {
      try {
        await update.mutateAsync({ mpesa_sync_enabled: false } as any);
        notify.info("M-Pesa Auto-Sync disabled.");
      } catch (e: any) {
        notify.warning("Could not update setting");
      }
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Connected Accounts">
      <div style={{ paddingBottom: 40 }}>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: textMuted, marginBottom: 20, lineHeight: 1.5 }}>
          Auto-import your Safaricom M-Pesa confirmation SMS messages straight into your MILIKI Budget.
        </p>

        <div style={{
          background: enabled ? "linear-gradient(150deg, #0E1A0E, #0A0A0A)" : "#111111",
          border: `1px solid ${enabled ? "rgba(34,197,94,0.4)" : "rgba(255,255,255,0.08)"}`,
          borderRadius: 16, padding: 20,
        }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center" style={{ gap: 12 }}>
              <div style={{
                width: 42, height: 42, borderRadius: "50%",
                background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)",
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>
                <Smartphone size={20} color="#22C55E" />
              </div>
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>
                  M-Pesa Auto-Sync
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: enabled ? "#22C55E" : "#777777", marginTop: 2 }}>
                  {syncing ? "Scanning M-Pesa messages…" : enabled ? "Active & Listening" : "Not connected"}
                </p>
              </div>
            </div>
            <Toggle on={enabled} onClick={toggleEnabled} />
          </div>

          {enabled && (
            <button
              onClick={executeMpesaSync}
              disabled={syncing}
              className="flex items-center justify-center w-full"
              style={{
                gap: 6, marginTop: 16, height: 40,
                background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.35)",
                borderRadius: 10, color: "#22C55E", fontFamily: "Inter", fontSize: 12,
                fontWeight: 700, cursor: syncing ? "default" : "pointer",
              }}
            >
              <RefreshCw size={13} color="#22C55E" className={syncing ? "animate-spin" : undefined} />
              {syncing ? "Importing Data…" : "Scan & Import Now"}
            </button>
          )}
        </div>

        <div className="flex items-center" style={{ gap: 8, marginTop: 20 }}>
          <ShieldCheck size={14} color="#777777" />
          <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>
            Messages are processed entirely on-device. We never see your M-Pesa PIN.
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
          <div key={r.text} className="flex items-start" style={{ gap: 10, padding: "8px 0" }}>
            <r.Icon size={16} color={BRAND_GOLD} style={{ marginTop: 2, flexShrink: 0 }} />
            <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 500, lineHeight: 1.5 }}>
              {r.text}
            </span>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}
// ── Brand tokens ───────────────────────────────────────────────
const BRAND_GOLD  = "#D4AF37";
const BRAND_GREEN = "#16A34A";

// ── Community definitions ──────────────────────────────────────
interface CommunityDef {
  slug:        string;
  name:        string;
  tagline:     string;
  tags:        string[];
  desc:        string;
  whatsapp:    string;
  accent:      string;   // button / top-bar color
  accentText:  string;   // text on accent fill
  Icon:        React.ComponentType<{ size?: number; color?: string }>;
  logoPath:    string;   // path under /public
}

const COMMUNITIES: CommunityDef[] = [
  {
    slug:       "hub",
    name:       "VTEC Community Hub",
    tagline:    "Where visionaries connect.",
    tags:       ["Networking", "Collaboration", "Ideas"],
    desc:       "The central network connecting members across the VTEC ecosystem — the gateway to every community initiative.",
    whatsapp:   "https://chat.whatsapp.com/GGgxZQpPZ7CJHrLda2RUxq",
    accent:     "#1E40AF",
    accentText: "#FFFFFF",
    Icon:       Globe,
    logoPath:   "/community/vtec-community-hub.png",
  },
  {
    slug:       "investormind-academy",
    name:       "InvestorMind Academy",
    tagline:    "Learn · Invest · Grow · Together",
    tags:       ["Financial Intelligence", "Investing", "Education"],
    desc:       "Develop the knowledge and thinking needed to make better investment decisions in modern Africa.",
    whatsapp:   "https://chat.whatsapp.com/EYgwWE9iEKN0O5buMTuMS2",
    accent:     BRAND_GREEN,
    accentText: "#FFFFFF",
    Icon:       GraduationCap,
    logoPath:   "/community/investormind-academy.png",
  },
  {
    slug:       "miliki-money-club",
    name:       "MILIKI Money Club",
    tagline:    "Budget Better · Invest Together · Build Wealth",
    tags:       ["Budgeting", "Savings", "Wealth Habits"],
    desc:       "Small habits, bigger wealth. Build sustainable financial habits and grow your money together with the community.",
    whatsapp:   "https://chat.whatsapp.com/KhXdVV8BRpCCfc9wKKc6mr",
    accent:     BRAND_GOLD,
    accentText: "#0A0A0A",
    Icon:       Crown,
    logoPath:   "/community/miliki-money-club.png",
  },
  {
    slug:       "founders-circle",
    name:       "VTEC Founders Circle",
    tagline:    "Build · Lead · Innovate · Impact",
    tags:       ["Entrepreneurship", "Innovation", "Leadership"],
    desc:       "Africa's next generation of builders. Develop ideas, businesses, and leadership that creates lasting value.",
    whatsapp:   "https://chat.whatsapp.com/BmO8BZjHgE3CqHHlLoyquZ",
    accent:     "#10B981",
    accentText: "#FFFFFF",
    Icon:       Rocket,
    logoPath:   "/community/vtec-founders-circle.png",
  },
  {
    slug:       "opportunities",
    name:       "VTEC Opportunities",
    tagline:    "Opportunities don't happen. Prepared people do.",
    tags:       ["Jobs", "Scholarships", "Grants", "Partnerships"],
    desc:       "Where opportunity meets preparation. Discover jobs, scholarships, grants, partnerships and competitions.",
    whatsapp:   "https://chat.whatsapp.com/LZIFu8gVal5Bs6XBqY98IT",
    accent:     "#F59E0B",
    accentText: "#0A0A0A",
    Icon:       Briefcase,
    logoPath:   "/community/vtec-opportunities.png",
  },
];

const PILLARS = [
  { label: "GROW",     color: "#4ADE80", bg: "rgba(22,163,74,0.15)",  border: "rgba(22,163,74,0.4)"  },
  { label: "CONNECT",  color: "#60A5FA", bg: "rgba(30,64,175,0.15)",  border: "rgba(30,64,175,0.4)"  },
  { label: "EMPOWER",  color: BRAND_GOLD, bg: "rgba(212,175,55,0.12)", border: "rgba(212,175,55,0.4)" },
  { label: "INNOVATE", color: "#A78BFA", bg: "rgba(139,92,246,0.15)", border: "rgba(139,92,246,0.4)" },
];

// ── Component ──────────────────────────────────────────────────
export function VTECCommunityModal({
  open,
  onClose,
}: {
  open:    boolean;
  onClose: () => void;
}) {
  const { data: profile } = useProfile();
  const th    = useTheme();
  const isDay = th.mode === "day";

  const [joinedSlugs,  setJoinedSlugs]  = useState<Set<string>>(new Set());
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [loadingSlug,  setLoadingSlug]  = useState<string | null>(null);
  const [fetching,     setFetching]     = useState(false);

  // Fetch joined state + member counts when modal opens
  useEffect(() => {
    if (!open) return;
    void fetchData();
  }, [open]);

  async function fetchData() {
    setFetching(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { data: rows } = await supabase
        .from("community_members")
        .select("community_slug, miliki_id");

      if (rows) {
        // Aggregate member counts
        const counts: Record<string, number> = {};
        rows.forEach((r) => {
          counts[r.community_slug] = (counts[r.community_slug] ?? 0) + 1;
        });
        setMemberCounts(counts);

        // User's own joins
        if (user) {
          const mine = new Set(
            rows
              .filter((r) => r.miliki_id === user.id)
              .map((r) => r.community_slug),
          );
          setJoinedSlugs(mine);
        }
      }
    } catch (e) {
      console.error("[VTEC Community] fetchData error:", e);
    } finally {
      setFetching(false);
    }
  }

  async function handleJoin(c: CommunityDef) {
    setLoadingSlug(c.slug);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        notify.warning("Sign in to join the community.");
        return;
      }

      await supabase.from("community_members").upsert(
        {
          miliki_id:      user.id,
          user_name:      profile?.full_name ?? "",
          email:          profile?.email ?? user.email ?? "",
          community_slug: c.slug,
        },
        { onConflict: "miliki_id,community_slug" },
      );

      setJoinedSlugs((prev) => new Set([...prev, c.slug]));
      setMemberCounts((prev) => ({
        ...prev,
        [c.slug]: (prev[c.slug] ?? 0) + 1,
      }));

      notify.success(`You've joined ${c.name}! Opening WhatsApp…`);
      window.open(c.whatsapp, "_blank");
    } catch (e: any) {
      notify.warning(e?.message ?? "Could not join community.");
    } finally {
      setLoadingSlug(null);
    }
  }

  // ── Theme-adaptive tokens ────────────────────────────────────
  const cardBg      = isDay ? "#FFFFFF" : "#111111";
  const heroBg      = isDay ? "#EFF6FF" : "#060E22";
  const divider     = isDay ? "rgba(139,105,20,0.14)" : "#1A1A1A";
  const descColor   = isDay ? "#5C4A1E" : "rgba(255,255,255,0.42)";
  const countColor  = isDay ? "#7A6030" : "#A0A0A0";
  const sectionLbl  = isDay ? "#8B7355" : "#A0A0A0";
  const textPrimary = th.textPrimary;

  // ── Render ───────────────────────────────────────────────────
  return (
    <BottomSheet open={open} onClose={onClose} title="VTEC Community">
      <div style={{ paddingBottom: 40 }}>

        {/* ── Hero card ──────────────────────────────────── */}
        <div style={{
          background: heroBg,
          border: `1px solid rgba(22,163,74,0.25)`,
          borderRadius: 16, padding: 16, marginBottom: 20,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: isDay ? "#DBEAFE" : "#0D1B3D",
              border: `1px solid rgba(22,163,74,0.4)`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Globe size={24} color={BRAND_GREEN} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: textPrimary, lineHeight: 1.2 }}>
                VTEC <span style={{ color: BRAND_GREEN }}>Community</span>
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 9, color: BRAND_GOLD, letterSpacing: 1.5, marginTop: 2 }}>
                BUILDING AFRICA'S DIGITAL ECONOMY
              </p>
            </div>
          </div>

          <p style={{ fontFamily: "Inter", fontSize: 12, color: descColor, lineHeight: 1.65, marginBottom: 14 }}>
            An ecosystem for builders, entrepreneurs, investors, students and innovators.
            Connect, learn, build and grow together across Africa.
          </p>

          {/* Pillars */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {PILLARS.map((p) => (
              <span key={p.label} style={{
                fontFamily: "Inter", fontSize: 9, fontWeight: 700,
                color: p.color, background: p.bg, border: `1px solid ${p.border}`,
                borderRadius: 99, padding: "4px 10px", letterSpacing: 0.8,
              }}>
                ● {p.label}
              </span>
            ))}
          </div>
        </div>

        {/* ── Section header ─────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <p style={{ fontFamily: "Inter", fontSize: 9, color: sectionLbl, letterSpacing: 2.5, fontWeight: 700, whiteSpace: "nowrap" }}>
            OUR ECOSYSTEM
          </p>
          <div style={{ flex: 1, height: 1, background: divider }} />
          <p style={{ fontFamily: "Inter", fontSize: 9, color: "#555", whiteSpace: "nowrap" }}>
            5 communities
          </p>
        </div>

        {/* ── Community cards ────────────────────────────── */}
        {COMMUNITIES.map((c) => {
          const isJoined      = joinedSlugs.has(c.slug);
          const count         = memberCounts[c.slug] ?? 0;
          const isJoiningThis = loadingSlug === c.slug;

          return (
            <div key={c.slug} style={{
              background: cardBg,
              borderRadius: 16, overflow: "hidden",
              border: `1px solid ${divider}`,
              marginBottom: 12,
            }}>
              {/* Accent top stripe */}
              <div style={{ height: 3, background: c.accent }} />

              <div style={{ padding: "14px 16px" }}>
                {/* Logo + info row */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                  {/* Logo — tries image, falls back to lucide icon */}
                  <div style={{
                    width: 50, height: 50, borderRadius: 13, flexShrink: 0,
                    background: isDay ? `${c.accent}18` : "#1A1A1A",
                    border: `1px solid ${c.accent}44`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    overflow: "hidden",
                  }}>
                    <img
                      src={c.logoPath}
                      alt={c.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        img.style.display = "none";
                        const fallback = img.nextElementSibling as HTMLElement | null;
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                    {/* Icon fallback (hidden until image fails) */}
                    <div style={{ display: "none", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                      <c.Icon size={22} color={c.accent} />
                    </div>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: textPrimary, marginBottom: 2, lineHeight: 1.3 }}>
                      {c.name}
                    </p>
                    <p style={{ fontFamily: "Inter", fontSize: 10.5, color: countColor, marginBottom: 7, lineHeight: 1.4 }}>
                      {c.tagline}
                    </p>
                    {/* Tags */}
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {c.tags.map((t) => (
                        <span key={t} style={{
                          fontFamily: "Inter", fontSize: 9, fontWeight: 600,
                          color: c.accent, background: `${c.accent}18`,
                          borderRadius: 99, padding: "2px 7px",
                        }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <p style={{ fontFamily: "Inter", fontSize: 11, color: descColor, lineHeight: 1.65, marginBottom: 12 }}>
                  {c.desc}
                </p>

                {/* Divider */}
                <div style={{ height: 1, background: divider, marginBottom: 12 }} />

                {/* Footer: member count + join button */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Users size={14} color={countColor} />
                    <span style={{ fontFamily: "Inter", fontSize: 11, color: countColor }}>
                      {fetching ? "—" : `${count.toLocaleString()} member${count !== 1 ? "s" : ""}`}
                    </span>
                  </div>

                  {isJoined ? (
                    <div style={{
                      display: "flex", alignItems: "center", gap: 5,
                      fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: BRAND_GREEN,
                      background: "rgba(22,163,74,0.12)", border: "1px solid rgba(22,163,74,0.35)",
                      borderRadius: 9, padding: "7px 12px",
                    }}>
                      <CheckCircle size={13} color={BRAND_GREEN} />
                      Joined
                    </div>
                  ) : (
                    <button
                      onClick={() => handleJoin(c)}
                      disabled={isJoiningThis}
                      style={{
                        display: "flex", alignItems: "center", gap: 6,
                        fontFamily: "Inter", fontSize: 11, fontWeight: 700,
                        color: c.accentText, background: c.accent,
                        border: "none", borderRadius: 9, padding: "7px 14px",
                        cursor: isJoiningThis ? "wait" : "pointer",
                        opacity: isJoiningThis ? 0.7 : 1,
                        transition: "opacity 0.15s",
                      }}
                    >
                      <ExternalLink size={12} color={c.accentText} />
                      {isJoiningThis ? "Joining…" : "Join"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* ── Footer note ────────────────────────────────── */}
        <div style={{
          background: "rgba(212,175,55,0.06)",
          border: "1px solid rgba(212,175,55,0.15)",
          borderRadius: 12, padding: "12px 14px",
          display: "flex", gap: 8, marginTop: 4,
        }}>
          <Globe size={13} color={BRAND_GOLD} style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontFamily: "Inter", fontSize: 11, color: countColor, lineHeight: 1.55 }}>
            VTEC Community is an initiative of VTEC Business Group.
            Join our WhatsApp groups to connect with builders across Africa.
          </p>
        </div>

      </div>
    </BottomSheet>
  );
}

