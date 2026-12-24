import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera, Shield, BarChart2, TrendingUp, TrendingDown, Target, PiggyBank,
  Bell, Lock, Smartphone, BookOpen, HelpCircle, Info, ChevronRight, LogOut,
  Sun, Moon, Flame, Sparkles,
  Fingerprint, ShieldCheck, ShieldOff, Users
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useGoals, useTransactions, useDisplayName } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { notify } from "@/lib/notify";
import { EditProfileModal } from "./modals/EditProfileModal";
import {
  NotificationsModal, SecurityModal, ConnectedAccountsModal,
  EducationModal, HelpModal, AboutModal,
} from "./modals/SettingsModals";
import { VTECCommunityModal } from "./modals/VTECCommunityModal";
import { BottomSheet } from "./modals/BottomSheet";
import { useTheme, useThemeControls } from "@/hooks/useTheme";
const BRAND_GOLD = "#D4AF37";
import { APP_VERSION } from "@/lib/version";

import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

// ── INLINED BIOMETRIC ENROLLMENT ─────────────────────────────────────────
const BiometricStore = {
  async set(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
    } else {
      try { localStorage.setItem(key, value); } catch {}
    }
  },
  async get(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      return value;
    }
    try { return localStorage.getItem(key); } catch { return null; }
  },
  async remove(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
    } else {
      try { localStorage.removeItem(key); } catch {}
    }
  },
};

const PREF_ENROLLED = (uid: string) => `miliki_bio_enrolled_${uid}`;
const PREF_SESSION  = (uid: string) => `miliki_bio_session_${uid}`;

function BiometricEnroll() {
  const [loading,  setLoading]  = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [userId,   setUserId]   = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setUserId(data.user.id);
      const flag = await BiometricStore.get(PREF_ENROLLED(data.user.id));
      setEnrolled(flag === 'true');
    })();
  }, []);

  if (!Capacitor.isNativePlatform()) return null;

  const isDisableMode = enrolled;

  async function handleEnroll() {
    setLoading(true);
    try {
      const check = await BiometricAuth.checkBiometry();
      if (!check.isAvailable) {
        notify.warning('No biometric hardware found. Set up a fingerprint in your device Settings first.');
        return;
      }

      await BiometricAuth.authenticate({
        reason:               'Enable biometric sign-in for your MILIKI account',
        title:                'MILIKI Biometric Enroll',
        subtitle:             'Confirm your fingerprint or Face ID',
        confirmationRequired: true,
      });

      const { data: sData, error: sErr } = await supabase.auth.getSession();
      if (sErr || !sData.session) {
        notify.warning('Session not found. Please sign in again and retry.');
        return;
      }

      const { access_token, refresh_token } = sData.session;
      const uid = userId ?? sData.session.user.id;

      await BiometricStore.set(PREF_SESSION(uid), JSON.stringify({ access_token, refresh_token }));
      await BiometricStore.set(PREF_ENROLLED(uid), 'true');
      await BiometricStore.set('miliki_bio_last_uid', uid);

      setEnrolled(true);
      notify.success('Biometric sign-in is now active on this device.');
    } catch (e: any) {
      if (e?.code !== 'userCancel' && e?.code !== 'systemCancel') {
        notify.warning('Could not set up biometric sign-in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable() {
    if (!userId) return;
    await BiometricStore.remove(PREF_SESSION(userId));
    await BiometricStore.remove(PREF_ENROLLED(userId));
    setEnrolled(false);
    notify.success('Biometric sign-in has been disabled.');
  }

  return (
    <div style={{ background: '#111111', border: '1px solid rgba(212,175,55,0.15)', borderRadius: 16, padding: 20 }}>
      <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
        {isDisableMode ? <ShieldOff size={18} color="#E57373" /> : <ShieldCheck size={18} color="#D4AF37" />}
        <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>Biometric Sign-In</span>
      </div>
      <p style={{ fontFamily: 'Inter', fontSize: 12, color: '#A0A0A0', lineHeight: 1.6, marginBottom: 14 }}>
        {isDisableMode ? 'This device is enrolled for biometric sign-in. Tap below to disable it.' : 'Enroll your fingerprint or Face ID to unlock your account in 1 tap.'}
      </p>
      <button
        onClick={isDisableMode ? handleDisable : handleEnroll}
        disabled={loading}
        style={{
          width: '100%', height: 44, borderRadius: 12, border: 'none',
          background: isDisableMode ? 'rgba(239,68,68,0.15)' : 'linear-gradient(135deg, #D4AF37, #A8860C)',
          color: isDisableMode ? '#EF4444' : '#0A0A0A',
          fontFamily: 'Inter', fontSize: 13, fontWeight: 700, cursor: 'pointer'
        }}
      >
        {loading ? 'Verifying Hardware…' : isDisableMode ? 'Disable Biometrics' : 'Enroll Biometrics Now'}
      </button>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────

type SettingKey = "notifications" | "security" | "biometrics" | "connected" | "education" | "help" | "about" | "vtec-community";
type SettingItem = { icon: typeof Bell; label: string; badge?: string; to?: string; modal?: SettingKey };

const SETTINGS: SettingItem[] = [
  { icon: Bell,       label: "Notifications",          modal: "notifications"   },
  { icon: Lock,       label: "Security & Privacy",     modal: "security"        },
  { icon: Fingerprint, label: "Biometric Sign-In",     modal: "biometrics"      },
  { icon: Smartphone, label: "Connected Accounts",     modal: "connected"       },
  { icon: BookOpen,   label: "Financial Education",    badge: "IMA", modal: "education" },
  { icon: Users,      label: "VTEC Community",         modal: "vtec-community"  },
  { icon: HelpCircle, label: "Help & Support",         modal: "help"            },
  { icon: Info,       label: "About MILIKI",           modal: "about"           },
];

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");

function formatJoinDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "2025";
  try { return new Date(dateStr).toLocaleString("en-US", { month: "long", year: "numeric" }); }
  catch { return "2025"; }
}

// Shared card style for everything below the account card.
const cardStyle = (theme: any, radius = 18) => ({
  background: theme.mode === "day" ? "#FBF6E9" : theme.surfaceBg,
  border: `1px solid ${theme.mode === "day" ? "rgba(168,134,12,0.28)" : theme.surfaceBorder}`,
  borderRadius: radius,
  overflow: "hidden" as const,
});
const DIVIDER = "1px solid rgba(168,134,12,0.18)";

function ThemeToggleRow() {
  const { theme, setMode } = useThemeControls();
  const isDay = theme.mode === "day";
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderBottom: DIVIDER, background: "transparent" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {isDay ? <Sun size={16} color={theme.gold} /> : <Moon size={16} color={theme.gold} />}
        <div>
          <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 600, color: theme.textPrimary, display: "block" }}>Appearance</span>
          <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 1, display: "block" }}>{isDay ? "Light theme active" : "Dark theme active"}</span>
        </div>
      </div>
      <div style={{ display: "flex", background: isDay ? "#F1E7CF" : "#1A1A1A", border: isDay ? DIVIDER : "1px solid #2A2A2A", borderRadius: 10, padding: 3, gap: 2 }}>
        <button onClick={() => setMode("day")} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7, border: "none", background: isDay ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent", cursor: "pointer" }}>
          <Sun size={12} color={isDay ? "#0A0A0A" : "#777"} />
          <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: isDay ? "#0A0A0A" : "#777" }}>Light</span>
        </button>
        <button onClick={() => setMode("night")} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7, border: "none", background: !isDay ? "linear-gradient(135deg, #2A2A2A, #1A1A1A)" : "transparent", cursor: "pointer" }}>
          <Moon size={12} color={!isDay ? "#D4AF37" : theme.textMuted} />
          <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: !isDay ? "#D4AF37" : theme.textMuted }}>Dark</span>
        </button>
      </div>
    </div>
  );
}

function useStreak(transactions: any[]) {
  const [streak, setStreak] = useState(0);
  useEffect(() => {
    if (transactions.length === 0) { setStreak(0); return; }
    const days = [...new Set(transactions.map((t) => t.date?.slice(0, 10)).filter(Boolean))].sort().reverse();
    if (days.length === 0) { setStreak(0); return; }
    const today     = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (days[0] !== today && days[0] !== yesterday) { setStreak(0); return; }
    let count = 1;
    for (let i = 1; i < days.length; i++) {
      const prev = new Date(days[i - 1]);
      const curr = new Date(days[i]);
      if (Math.round((prev.getTime() - curr.getTime()) / 86400000) === 1) count++;
      else break;
    }
    setStreak(count);
  }, [transactions]);
  return streak;
}

// ─── Contextual screen pill — Profile tab ────────────────────────────────────
// "Miliki Yako" = "Your MILIKI / Your own" — reinforces the brand name + ownership
const PROFILE_PILL = {
  label: "MILIKI YAKO", emoji: "👤",
  accentColor: "#D4AF37",
  pillBg: "rgba(20,14,0,0.92)", pillBorder: "rgba(212,175,55,0.55)",
  pillTextColor: "#F4D06F", glowColor: "rgba(212,175,55,0.45)",
};

const PROFILE_GREETING_CSS = `
  @keyframes pg-char{from{opacity:0;transform:translateY(6px) scale(0.92);filter:blur(4px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}
  @keyframes pg-shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
  @keyframes pg-pulse-glow{0%,100%{opacity:0.5;transform:scaleX(0.85)}50%{opacity:1;transform:scaleX(1)}}
  @keyframes pg-pill-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}}
  @keyframes pg-emoji-bounce{0%,100%{transform:translateY(0) rotate(0deg)}30%{transform:translateY(-4px) rotate(-8deg)}60%{transform:translateY(-2px) rotate(5deg)}}
`;

function ProfileGreeting({ textPrimary, textMuted }: { textPrimary: string; textMuted: string }) {
  const [charsVisible, setCharsVisible] = useState(false);
  const pill = PROFILE_PILL;
  const title = "Profile";
  useEffect(() => { const t = setTimeout(() => setCharsVisible(true), 80); return () => clearTimeout(t); }, []);
  const chars = title.split("");
  return (
    <div className="px-5 pt-2" style={{ flex: 1, minWidth: 0 }}>
      <style>{PROFILE_GREETING_CSS}</style>

      {/* ── Title leads — char-by-char ── */}
      <div aria-label={title} style={{ display: "flex", flexWrap: "wrap", gap: 0, lineHeight: 1, marginBottom: 6 }}>
        {chars.map((ch, i) => (
          <span key={i} style={{
            fontFamily: "'Georgia', 'Times New Roman', serif",
            fontSize: 30, fontWeight: 700, letterSpacing: -0.5,
            color: i === chars.length - 1 ? pill.accentColor : textPrimary,
            opacity: charsVisible ? 1 : 0,
            animation: charsVisible ? "pg-char 0.42s cubic-bezier(0.22,1,0.36,1) both" : undefined,
            animationDelay: charsVisible ? `${0.14 + i * 0.055}s` : undefined,
          }}>
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>

      {/* ── Shimmer underline under title ── */}
      <div style={{
        height: 2, borderRadius: 2,
        background: `linear-gradient(90deg, ${pill.glowColor}, ${pill.accentColor}, ${pill.glowColor})`,
        backgroundSize: "200% auto",
        animation: "pg-shimmer 2.5s linear infinite, pg-pulse-glow 3s ease-in-out infinite",
        marginBottom: 10, maxWidth: 80,
      }} />

      {/* ── Pill below as contextual tagline ── */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        background: pill.pillBg, border: `1.5px solid ${pill.pillBorder}`,
        borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingTop: 4, paddingBottom: 4,
        marginBottom: 2,
        animation: "pg-pill-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both",
        animationDelay: "0.3s",
        boxShadow: `0 2px 14px ${pill.glowColor}`,
      }}>
        <span style={{
          fontFamily: "Inter, sans-serif", fontSize: 9, fontWeight: 800,
          letterSpacing: 1.8, textTransform: "uppercase",
          color: pill.pillTextColor, lineHeight: 1,
        }}>{pill.label}</span>
        <span style={{
          fontSize: 13, display: "inline-block", lineHeight: 1,
          animation: "pg-emoji-bounce 2.4s ease-in-out 0.6s infinite",
        }}>{pill.emoji}</span>
      </div>
    </div>
  );
}
// ────────────────────────────────────────────────────────────────────────────

export function ProfileScreen() {
  useRequireAuth();
  const navigate   = useNavigate();
  const theme      = useTheme();
  const { data: profile } = useProfile();
  const { data: goals = [] } = useGoals();
  const { data: txns  = [] } = useTransactions();
  const [editOpen,   setEditOpen]   = useState(false);
  const [openModal,  setOpenModal]  = useState<SettingKey | null>(null);

  const fullName       = useDisplayName();
  const initial        = fullName[0]?.toUpperCase() ?? "M";
  const joinDate       = formatJoinDate(profile?.created_at);
  const activeGoals    = goals.filter((g) => g.status === "active").length;
  const totalSaved     = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const income         = txns.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense        = txns.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const streak         = useStreak(txns);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify.info("Signed out successfully");
    navigate({ to: "/auth" });
  };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      <ProfileGreeting textPrimary={theme.textPrimary} textMuted={theme.textMuted} />

      <style>{`
        @keyframes card-shimmer {
          0%   { transform: translateX(-120%) skewX(-15deg); }
          100% { transform: translateX(220%)  skewX(-15deg); }
        }
        @keyframes avatar-ring-pulse {
          0%, 100% { box-shadow: 0 0 0 0px rgba(212,175,55,0.45), 0 0 0 3px rgba(212,175,55,0.12); }
          50%       { box-shadow: 0 0 0 4px rgba(212,175,55,0.18), 0 0 0 8px rgba(212,175,55,0.05); }
        }
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0);   }
        }
        .id-copy-btn:active {
          opacity: 0.7;
        }
      `}</style>

      <div className="px-5" style={{ marginTop: 14 }}>
        <div style={{
          position: "relative", overflow: "hidden",
          background: "linear-gradient(160deg, #1C1900 0%, #111108 45%, #0A0A0A 100%)",
          border: "1px solid rgba(212,175,55,0.35)",
          borderRadius: 22,
          boxShadow: "0 6px 32px rgba(212,175,55,0.10), 0 2px 8px rgba(0,0,0,0.6)",
          animation: "fade-up 0.5s ease both",
        }}>
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0 }}>
            <div style={{
              position: "absolute", top: 0, bottom: 0, width: "30%",
              background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.07), transparent)",
              animation: "card-shimmer 4s ease-in-out infinite",
            }} />
          </div>

          <div style={{
            position: "absolute", top: 0, left: "20%", right: "20%", height: 1,
            background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.55), transparent)",
          }} />

          <div style={{ position: "relative", zIndex: 1, padding: 16 }}>
            {/* Identity: photo, name, account ID */}
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <button
                onClick={() => setEditOpen(true)}
                aria-label="Edit profile"
                style={{ position: "relative", flexShrink: 0, background: "none", border: "none", padding: 0, cursor: "pointer" }}
              >
                <div className="flex items-center justify-center font-display text-white" style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: profile?.avatar_url
                    ? `url(${profile.avatar_url}) center/cover`
                    : `linear-gradient(145deg, #D4AF37 0%, #A8860C 60%, #6B5200 100%)`,
                  fontSize: 22, fontWeight: 700,
                  border: "2px solid rgba(212,175,55,0.45)",
                  animation: "avatar-ring-pulse 3s ease-in-out infinite",
                }}>
                  {!profile?.avatar_url && initial}
                </div>
                <div className="flex items-center justify-center" style={{
                  position: "absolute", bottom: -2, right: -2,
                  width: 24, height: 24, borderRadius: "50%",
                  background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                  border: "2px solid #0A0A0A",
                }}>
                  <Camera size={11} color="#000" />
                </div>
              </button>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.5)", margin: 0 }}>Name</p>
                <h2 style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.3, margin: "1px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {fullName}
                </h2>

                {profile?.miliki_id && (
                  <p style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.5)", margin: 0, marginTop: 9 }}>Account ID</p>
                )}

                {profile?.miliki_id && (
                  <button
                    className="id-copy-btn"
                    aria-label="Copy MILIKI ID"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(profile.miliki_id!);
                        notify.success("MILIKI ID copied to clipboard");
                      } catch {
                        notify.error("Could not copy — try manually");
                      }
                    }}
                    style={{ display: "flex", alignItems: "center", gap: 7, background: "none", border: "none", padding: "1px 0 0", cursor: "pointer" }}
                  >
                    <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, letterSpacing: 1, fontVariantNumeric: "tabular-nums", color: BRAND_GOLD }}>
                      {profile.miliki_id}
                    </span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(212,175,55,0.8)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>
                )}

              </div>
            </div>

            {/* Three equal columns */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
              marginTop: 14, paddingTop: 12,
              borderTop: "1px solid rgba(212,175,55,0.22)",
              fontFamily: "Inter", textAlign: "center",
            }}>
              {[
                { label: "Active goals", value: String(activeGoals), flame: false },
                { label: "Day streak",   value: String(streak),      flame: true },
                { label: "Member since", value: joinDate.replace(/^([A-Za-z]{3})[A-Za-z]*/, "$1"), flame: false },
              ].map((item, i) => (
                <div key={item.label} style={{ borderLeft: i > 0 ? "1px solid rgba(212,175,55,0.18)" : "none" }}>
                  <p style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, fontSize: 16, fontWeight: 700, color: "#FFFFFF", margin: 0, lineHeight: 1.3, whiteSpace: "nowrap" }}>
                    {item.flame && <Flame size={14} color={streak > 0 ? "#F97316" : "rgba(255,255,255,0.3)"} />}
                    {item.value}
                  </p>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", margin: "2px 0 0" }}>{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={cardStyle(theme)}>
          <div className="flex items-center justify-between" style={{ padding: "14px 16px 4px", fontFamily: "Inter" }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary, margin: 0 }}>Financial snapshot</h3>
            <span style={{ fontSize: 11, color: theme.textMuted }}>All time</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
            {[
              { Icon: TrendingUp,   color: "#16A34A", label: "Income",       value: fmt(income) },
              { Icon: TrendingDown, color: "#DC2626", label: "Expenses",     value: fmt(expense) },
              { Icon: PiggyBank,    color: theme.gold, label: "Total saved", value: fmt(totalSaved) },
              { Icon: BarChart2,    color: theme.gold, label: "Net position", value: `${income < expense ? "-" : ""}${fmt(Math.abs(income - expense))}`, valueColor: income < expense ? "#DC2626" : undefined },
            ].map((r, i) => (
              <div key={r.label} style={{
                padding: "12px 16px", minWidth: 0,
                borderLeft: i % 2 === 1 ? "1px solid rgba(168,134,12,0.18)" : "none",
                borderTop: i > 1 ? "1px solid rgba(168,134,12,0.18)" : "none",
              }}>
                <div className="flex items-center" style={{ gap: 6 }}>
                  <r.Icon size={13} color={r.color} />
                  <span style={{ fontFamily: "Inter", fontSize: 11.5, color: theme.textMuted }}>{r.label}</span>
                </div>
                <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: r.valueColor ?? theme.textPrimary, margin: "5px 0 0", fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>
                  {r.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: theme.textMuted, letterSpacing: 3, marginBottom: 8 }}>SETTINGS</p>
        <div style={cardStyle(theme)}>
          <ThemeToggleRow />
          {SETTINGS.map((item, i) => (
            <button
              key={item.label}
              onClick={() => item.to ? navigate({ to: item.to }) : item.modal ? setOpenModal(item.modal) : null}
              className="flex items-center justify-between w-full"
              style={{ padding: "14px 16px", borderBottom: i < SETTINGS.length - 1 ? DIVIDER : "none", background: "transparent", cursor: "pointer" }}
            >
              <div className="flex items-center" style={{ gap: 12 }}>
                <item.icon size={16} color={theme.gold} />
                <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 600, color: theme.textPrimary }}>{item.label}</span>
              </div>
              {item.badge
                ? <span style={{ background: "rgba(212,175,55,0.15)", color: theme.gold, fontFamily: "Inter", fontSize: 10, fontWeight: 700, borderRadius: 999, padding: "3px 8px", letterSpacing: 1 }}>{item.badge}</span>
                : <ChevronRight size={14} color={theme.textMuted} />}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: "#DC2626", letterSpacing: 3, marginBottom: 8 }}>ACCOUNT</p>
        <div style={cardStyle(theme)}>
          <button onClick={handleSignOut} className="flex items-center w-full" style={{ padding: "14px 16px", gap: 12, background: "transparent", cursor: "pointer" }}>
            <LogOut size={16} color="#DC2626" />
            <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 600, color: "#DC2626" }}>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center text-center" style={{ marginTop: 24, paddingBottom: 4 }}>
        <div className="flex items-center justify-center" style={{ gap: 14 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "1px solid rgba(212,175,55,0.3)" }}>
            <img src="/miliki-icon-512.png" alt="MILIKI" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <div style={{ width: 1, height: 28, background: "rgba(212,175,55,0.25)" }} />
          <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "1px solid rgba(212,175,55,0.3)" }}>
            <img src="/vtec-icon-512.png" alt="VTEC Business Group" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        </div>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 10 }}>MILIKI by VTEC Business Group</p>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, marginTop: 2 }}>Version {APP_VERSION} · vtecgroup.co.ke</p>
      </div>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <NotificationsModal open={openModal === "notifications"} onClose={() => setOpenModal(null)} />
      <SecurityModal      open={openModal === "security"}      onClose={() => setOpenModal(null)} />
      <ConnectedAccountsModal open={openModal === "connected"} onClose={() => setOpenModal(null)} />
      <EducationModal     open={openModal === "education"}     onClose={() => setOpenModal(null)} />
      <HelpModal          open={openModal === "help"}          onClose={() => setOpenModal(null)} />
      <AboutModal         open={openModal === "about"}         onClose={() => setOpenModal(null)} />
      <VTECCommunityModal open={openModal === "vtec-community"} onClose={() => setOpenModal(null)} />
      <BottomSheet open={openModal === "biometrics"} onClose={() => setOpenModal(null)} title="Biometric Sign-In">
        <div style={{ paddingBottom: 32 }}><BiometricEnroll /></div>
      </BottomSheet>
      <BottomNav />
    </div>
  );
}