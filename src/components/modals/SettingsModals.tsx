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
import { useProfile, useUpdateProfile, useAddTransaction, type NotificationPrefs } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { CodeInput } from "../auth/CodeInput";
import { callAccountSecurity } from "@/lib/accountSecurity";
import { useTheme } from "@/hooks/useTheme";
import { Capacitor } from "@capacitor/core";

// CRITICAL FIX: Direct import prevents the "already registered" plugin crash
import { SMSInboxReader } from '@solimanware/capacitor-sms-reader';
import { parseMpesaBlob } from "@/utils/mpesaParser";

const BRAND_GOLD = "#D4AF37";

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

// ... NotificationsModal, SecurityModal, EducationModal, HelpModal, AboutModal omitted for brevity, keep unchanged ...
export { NotificationsModal, SecurityModal, EducationModal, HelpModal, AboutModal } from "./SettingsModalsFallback";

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
  const addTx = useAddTransaction();
  const th     = useTheme();
  const isDay  = th.mode === "day";
  const textMuted = isDay ? "#5C4A1E" : "#A0A0A0";

  const enabled    = !!(profile as any)?.mpesa_sync_enabled;
  const lastSynced = (profile as any)?.mpesa_last_synced_at as string | null;
  const [syncing,    setSyncing]    = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  const hasNativeBridge = Capacitor.isNativePlatform();

  const runSync = async () => {
    setSyncing(true);
    try {
      if (hasNativeBridge) {
        try {
          // Force permission check via the plugin correctly
          const perm = await SMSInboxReader.checkPermissions();
          if (perm.sms !== 'granted' && (perm as any).messages !== 'granted') {
             await SMSInboxReader.requestPermissions();
          }

          const result = await SMSInboxReader.getMessages({
            filter: { sender: "MPESA", limit: 50 },
          });
          
          if (result.messages && result.messages.length > 0) {
            const blob = result.messages.map((m: any) => m.body).join('\n\n');
            const parsed = parseMpesaBlob(blob);
            
            if (parsed.length > 0) {
              for (const tx of parsed) {
                 await addTx.mutateAsync({
                    type: tx.type,
                    amount: tx.amount,
                    category: tx.category,
                    description: tx.description,
                    date: tx.date,
                 });
              }
              notify.success(`Imported ${parsed.length} M-Pesa transactions automatically!`);
            } else {
              notify.info("M-Pesa messages checked. No new financial transactions found.");
            }
          } else {
            notify.info("No M-Pesa messages found in your inbox.");
          }
        } catch (err: any) {
          console.error(err);
          // If the native Java code isn't inside the APK, it throws UNIMPLEMENTED.
          if (err.code === "UNIMPLEMENTED") {
            notify.error("App update required. You must run 'npx cap sync android' and compile a new APK to read SMS.");
          } else {
            notify.warning("Could not read SMS: " + err.message);
          }
        }
      } else {
        notify.info("Auto-read isn't available in the web browser.");
      }

      await update.mutateAsync({
        mpesa_sync_enabled: true,
        mpesa_last_synced_at: new Date().toISOString(),
      } as any);

      setJustSynced(true);
      setTimeout(() => setJustSynced(false), 2000);
    } catch (e: any) {
      notify.warning("Could not update setting");
    } finally {
      setSyncing(false);
    }
  };

  const toggleEnabled = async () => {
    if (!enabled) {
      await runSync();
    } else {
      try {
        await update.mutateAsync({ mpesa_sync_enabled: false } as any);
        notify.info("M-Pesa Auto-Sync disabled.");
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

        <div style={{
          position: "relative", overflow: "hidden",
          background: enabled ? "linear-gradient(150deg, #0E1A0E, #0A0A0A)" : "#111111",
          border: `1px solid ${enabled ? "rgba(34,197,94,0.4)" : "rgba(255,255,255,0.08)"}`,
          borderRadius: 16, padding: 20,
        }}>
          {enabled && (
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              <div style={{
                position: "absolute", top: 0, bottom: 0, width: "35%",
                background: "linear-gradient(90deg, transparent, rgba(34,197,94,0.08), transparent)",
                animation: "miliki-mpesa-sweep 3s ease-in-out infinite",
              }} />
            </div>
          )}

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
            <Toggle on={enabled} onClick={toggleEnabled} />
          </div>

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
        </div>
      </div>
    </BottomSheet>
  );
}