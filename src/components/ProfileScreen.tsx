import { Fragment, useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera, Shield, BarChart2, TrendingUp, TrendingDown, Target, PiggyBank,
  Bell, Lock, Smartphone, BookOpen, HelpCircle, Info, ChevronRight, LogOut,
  Crown, Sun, Moon, Flame, Sparkles, Gift, Timer, Zap,
  Fingerprint, ShieldCheck, ShieldOff, Users
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useGoals, useTransactions } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { notify } from "@/lib/notify";
import { EditProfileModal } from "./modals/EditProfileModal";
import {
  NotificationsModal, SecurityModal, ConnectedAccountsModal,
  EducationModal, HelpModal, AboutModal,
} from "./modals/SettingsModals";
import { VTECCommunityModal } from "./modals/VTECCommunityModal";
import { useTheme, useThemeControls } from "@/hooks/useTheme";
import {
  BRAND_GOLD, PLAN_RANK_MAP,
  CelebrationModal, consumePendingCelebration,
} from "./SubscriptionScreen";
import { APP_VERSION } from "@/lib/version";
import { useSubscription } from "@/hooks/useSubscription";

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

// Trial Rank is displayed separately when effectivePlan === 'trial'.
// It is not part of the normal rank ladder — it's a temporary rank
// that unlocks all features for 14 days, then reverts to Starter.
const ALL_RANKS        = ["Starter", "Wealth Builder", "Financial Free"];
const TRIAL_RANK_LABEL = "Trial Rank";

const PLAN_LABEL: Record<string, string> = {
  starter:        "Starter Plan",
  wealth_builder: "Wealth Builder Plan",
  financial_free: "Financial Free Plan",
};

const PLAN_COLOR: Record<string, string> = {
  starter:        "#C0A868",
  wealth_builder: "#C09040",
  financial_free: "#D4AF37",
};

const RANK_REQUIREMENTS: Record<string, { label: string; metric: string; target: number }> = {
  "Starter":        { label: "Progress to Wealth Builder", metric: "usage",   target: 100   },
  "Wealth Builder": { label: "Progress to Financial Free",  metric: "savings", target: 50000 },
  "Financial Free": { label: "Financial Free (Max Rank)",   metric: "none",    target: 1     },
  "Trial Rank":     { label: "Trial Rank — All Features Active", metric: "none", target: 1  },
};

const RANK_DESC: Record<string, string> = {
  "Starter":        "Begin your wealth journey. Add your first goal to level up.",
  "Wealth Builder": "You're building real momentum. Save KES 50,000 to reach Financial Free.",
  "Financial Free": "You've reached the highest MILIKI rank. Keep compounding.",
  "Trial Rank":     "You have full access to every MILIKI feature for 14 days. Upgrade before the trial ends to keep them.",
};

const STATUS_COPY: Record<string, { tag: string; note: string; shimmer: boolean }> = {
  starter:        { tag: "MEMBER",                   note: "Building your wealth foundation.",              shimmer: false },
  wealth_builder: { tag: "WEALTH BUILDER MEMBER",    note: "Recognized for consistent, disciplined saving.", shimmer: false },
  financial_free: { tag: "FINANCIAL FREE · ELITE",   note: "MILIKI's highest rank. Elite status, held.",    shimmer: true  },
  trial:          { tag: "TRIAL RANK · ALL FEATURES", note: "Full access for 14 days. Upgrade to keep features.", shimmer: true },
};

type SettingKey = "notifications" | "security" | "connected" | "education" | "help" | "about" | "vtec-community";
type SettingItem = { icon: typeof Bell; label: string; badge?: string; to?: string; modal?: SettingKey };

const SETTINGS: SettingItem[] = [
  { icon: Crown,      label: "Subscription & Billing", to: "/subscription"      },
  { icon: Bell,       label: "Notifications",          modal: "notifications"   },
  { icon: Lock,       label: "Security & Privacy",     modal: "security"        },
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

function ThemeToggleRow() {
  const { theme, setMode } = useThemeControls();
  const isDay = theme.mode === "day";
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #1A1A1A", background: "transparent" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {isDay ? <Sun size={16} color="#D4AF37" /> : <Moon size={16} color="#D4AF37" />}
        <div>
          <span style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", display: "block" }}>Appearance</span>
          <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 1, display: "block" }}>{isDay ? "Light theme active" : "Dark theme active"}</span>
        </div>
      </div>
      <div style={{ display: "flex", background: "#1A1A1A", border: "1px solid #2A2A2A", borderRadius: 10, padding: 3, gap: 2 }}>
        <button onClick={() => setMode("day")} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7, border: "none", background: isDay ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent", cursor: "pointer" }}>
          <Sun size={12} color={isDay ? "#0A0A0A" : "#555"} />
          <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: isDay ? "#0A0A0A" : "#555" }}>Light</span>
        </button>
        <button onClick={() => setMode("night")} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7, border: "none", background: !isDay ? "linear-gradient(135deg, #2A2A2A, #1A1A1A)" : "transparent", cursor: "pointer" }}>
          <Moon size={12} color={!isDay ? "#D4AF37" : "#555"} />
          <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: !isDay ? "#D4AF37" : "#555" }}>Dark</span>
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

function TrialStatusCard({ daysLeft, insightValue, joinDate, onUpgrade }: {
  daysLeft: number; insightValue: string; joinDate: string; onUpgrade: () => void;
}) {
  const urgencyColor = daysLeft <= 2 ? "#EF4444" : daysLeft <= 5 ? "#F59E0B" : "#D4AF37";
  const pct = Math.max(0, Math.round((daysLeft / 14) * 100));
  return (
    <div className="px-5" style={{ marginTop: 16 }}>
      <style>{`@keyframes trial-card-shimmer{0%{transform:translateX(-130%) skewX(-12deg)}100%{transform:translateX(230%) skewX(-12deg)}}`}</style>
      <div style={{ position: "relative", overflow: "hidden", background: "linear-gradient(150deg, #1A1000, #0A0A0A)", border: `1px solid ${urgencyColor}55`, borderRadius: 18, padding: "18px 20px", boxShadow: `0 0 24px ${urgencyColor}18` }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "35%", background: `linear-gradient(90deg, transparent, ${urgencyColor}22, transparent)`, animation: "trial-card-shimmer 3.2s ease-in-out infinite" }} />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center" style={{ gap: 8 }}>
            <Gift size={14} color={urgencyColor} />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>MILIKI STATUS</span>
          </div>
          <span style={{ fontFamily: "Inter", fontSize: 9, color: urgencyColor, letterSpacing: 1 }}>{joinDate}</span>
        </div>

        <p className="font-display" style={{ fontSize: 16, fontWeight: 700, color: urgencyColor, marginTop: 10, letterSpacing: 0.5 }}>
          14-DAY PREMIUM TRIAL
        </p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>
          You've unlocked <span style={{ color: "#22C55E", fontWeight: 700 }}>{insightValue}</span> in financial insights.
        </p>

        <div style={{ marginTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0" }}>
              {daysLeft === 0 ? "Trial ended" : daysLeft === 1 ? "Last day" : `${daysLeft} days remaining`}
            </span>
            <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: urgencyColor }}>{pct}%</span>
          </div>
          <div style={{ height: 4, background: "#2A2A2A", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: `linear-gradient(90deg, ${urgencyColor}, ${urgencyColor}AA)`, borderRadius: 99, transition: "width 0.8s ease" }} />
          </div>
        </div>

        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", marginTop: 10, lineHeight: 1.5 }}>
          Expires in {daysLeft} day{daysLeft !== 1 ? "s" : ""}. No credit card was required to start.
        </p>

        <button
          onClick={onUpgrade}
          style={{ marginTop: 12, background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
        >
          <span style={{ fontFamily: "Inter", fontSize: 11, color: urgencyColor, fontWeight: 700 }}>Keep all features — Choose a plan</span>
          <ChevronRight size={12} color={urgencyColor} />
        </button>
      </div>
    </div>
  );
}

function MilikiStatusCard({ plan, planColor, joinDate }: { plan: string; planColor: string; joinDate: string }) {
  const navigate = useNavigate();
  const copy    = STATUS_COPY[plan] ?? STATUS_COPY.starter;
  const isElite = plan === "financial_free";
  return (
    <div className="px-5" style={{ marginTop: 16 }}>
      <style>{`@keyframes miliki-card-shimmer{0%{transform:translateX(-130%) skewX(-12deg)}100%{transform:translateX(230%) skewX(-12deg)}}`}</style>
      <div style={{
        position: "relative", overflow: "hidden",
        background: isElite ? "linear-gradient(150deg, #201C02, #0A0A0A 60%, #050500)" : "linear-gradient(150deg, #14120A, #0A0A0A)",
        border: `1px solid ${planColor}66`, borderRadius: 18, padding: "18px 20px",
        boxShadow: isElite ? `0 0 28px ${planColor}22` : "none",
      }}>
        {copy.shimmer && (
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            <div style={{ position: "absolute", top: 0, bottom: 0, width: "35%", background: `linear-gradient(90deg, transparent, ${planColor}22, transparent)`, animation: "miliki-card-shimmer 3.2s ease-in-out infinite" }} />
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center" style={{ gap: 8 }}>
            <Sparkles size={14} color={planColor} />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>MILIKI STATUS</span>
          </div>
          <span style={{ fontFamily: "Inter", fontSize: 9, color: planColor, letterSpacing: 1 }}>{joinDate}</span>
        </div>
        <p className="font-display" style={{ fontSize: 16, fontWeight: 700, color: planColor, marginTop: 10, letterSpacing: 0.5 }}>{copy.tag}</p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>{copy.note}</p>
        {plan !== "financial_free" && (
          <button onClick={() => navigate({ to: "/subscription" })} style={{ marginTop: 12, background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: planColor, fontWeight: 700 }}>Elevate your status</span>
            <ChevronRight size={12} color={planColor} />
          </button>
        )}
      </div>
    </div>
  );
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

  const sub = useSubscription();

  const fullName       = profile?.full_name || "Friend";
  const initial        = fullName[0]?.toUpperCase() ?? "M";
  const storedPlan     = (profile?.plan ?? "starter") as string;
  const effectivePlan  = sub.effectivePlan; // 'trial' | 'starter' | 'wealth_builder' | 'financial_free'
  const joinDate       = formatJoinDate(profile?.created_at);

  // Trial Rank is its own display identity — do NOT map to financial_free.
  // displayPlan only affects the status card and plan label. The rank is
  // separately derived below so trial users see "Trial Rank" not "Financial Free".
  const displayPlan    = effectivePlan === "trial" ? "trial" : effectivePlan;
  const planColor      = effectivePlan === "trial" ? BRAND_GOLD : (PLAN_COLOR[displayPlan] ?? BRAND_GOLD);
  const planLabel      = effectivePlan === "trial" ? "Trial Rank" : (PLAN_LABEL[displayPlan] ?? "Starter Plan");

  // During trial → show "Trial Rank" as the rank label (not "Financial Free")
  const rank           = effectivePlan === "trial"
    ? TRIAL_RANK_LABEL
    : (PLAN_RANK_MAP[displayPlan] ?? "Starter");
  // Trial Rank is not in the normal ALL_RANKS ladder — treat as idx -1
  // so no "next rank" upgrade nudge shows during trial.
  const currentRankIdx = effectivePlan === "trial" ? -1 : ALL_RANKS.indexOf(rank);
  const activeGoals    = goals.filter((g) => g.status === "active").length;
  const totalSaved     = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const income         = txns.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense        = txns.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const streak         = useStreak(txns);

  const req = RANK_REQUIREMENTS[rank] ?? RANK_REQUIREMENTS["Starter"];

  let progressPct   = 0;
  let progressLabel = "";
  let progressSub   = "";

  if (effectivePlan === "trial") {
    // Trial Rank — all features unlocked; progress bar shows time remaining
    const pctLeft = sub.trialDaysLeft > 0 ? Math.round((sub.trialDaysLeft / 14) * 100) : 0;
    progressPct   = pctLeft;
    progressLabel = "Trial Rank — Time Remaining";
    progressSub   = sub.trialDaysLeft <= 1 ? "Last day!" : `${sub.trialDaysLeft} days left`;
  } else if (rank === "Starter") {
    // FIX: Use actual plan limits from useSubscription (100/200 not 20/50)
    const goalLimit = sub.goalLimit ?? 2;
    const txLimit   = sub.txLimit   ?? 100;
    const goalPct   = Math.min(100, Math.round((activeGoals / goalLimit) * 100));
    const txPct     = Math.min(100, Math.round((sub.monthlyTxCount / txLimit) * 100));
    progressPct     = Math.round((goalPct + txPct) / 2);
    progressLabel   = req.label;
    progressSub     = `Goals: ${activeGoals}/${goalLimit} · Transactions: ${sub.monthlyTxCount}/${txLimit}`;
  } else if (rank === "Wealth Builder") {
    progressPct   = Math.min(100, Math.round((totalSaved / req.target) * 100));
    progressLabel = req.label;
    progressSub   = `${fmt(totalSaved)} / ${fmt(req.target)}`;
  } else {
    progressPct   = 100;
    progressLabel = req.label;
    progressSub   = "";
  }

  // For trial users currentRankIdx is -1 — nextRank will be ALL_RANKS[0] = "Starter"
  // but we never want to show a milestone nudge during trial.
  const nextRank         = effectivePlan === "trial" ? undefined : ALL_RANKS[currentRankIdx + 1];
  const qualifiesToClaim = progressPct >= 100 && !!nextRank && effectivePlan !== "trial";

  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify.info("Signed out successfully");
    navigate({ to: "/auth" });
  };

  const planPillLabel = sub.isTrialActive
    ? `14-Day Premium Trial · ${sub.trialDaysLeft}d left`
    : `✦ ${planLabel.toUpperCase()}`;
  const planPillColor = sub.isTrialActive ? "#D4AF37" : BRAND_GOLD;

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
        @keyframes id-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(212,175,55,0.0); }
          50%       { box-shadow: 0 0 10px 1px rgba(212,175,55,0.15); }
        }
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0);   }
        }
        .profile-stat-col:hover .profile-stat-value {
          color: #D4AF37 !important;
          transition: color 0.2s ease;
        }
        .edit-profile-btn:active {
          transform: scale(0.98) !important;
          background: rgba(212,175,55,0.05) !important;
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

          <div style={{ position: "relative", zIndex: 1, padding: "16px 18px 16px" }}>
            <p style={{
              fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.55)",
              letterSpacing: 2, fontWeight: 600, textAlign: "center", marginBottom: 10,
            }}>
              YOUR ACCOUNT
            </p>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              <button
                onClick={() => setEditOpen(true)}
                style={{ position: "relative", flexShrink: 0, background: "none", border: "none", padding: 0, cursor: "pointer", marginBottom: 10 }}
              >
                <div style={{ width: 70, height: 70, borderRadius: "50%", animation: "avatar-ring-pulse 3s ease-in-out infinite" }}>
                  <div className="flex items-center justify-center font-display text-white" style={{
                    width: 70, height: 70, borderRadius: "50%",
                    background: profile?.avatar_url
                      ? `url(${profile.avatar_url}) center/cover`
                      : `linear-gradient(145deg, #D4AF37 0%, #A8860C 60%, #6B5200 100%)`,
                    fontSize: 22, fontWeight: 700,
                    border: "2px solid rgba(212,175,55,0.45)",
                  }}>
                    {!profile?.avatar_url && initial}
                  </div>
                </div>
                <div className="flex items-center justify-center" style={{
                  position: "absolute", bottom: 1, right: 1,
                  width: 20, height: 20, borderRadius: "50%",
                  background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                  border: "2px solid #0A0A0A",
                }}>
                  <Camera size={8} color="#000" />
                </div>
              </button>

              <h2 className="font-display" style={{ fontSize: 19, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.2, margin: 0 }}>
                {fullName}
              </h2>

              <span style={{
                display: "inline-flex", alignItems: "center", gap: 5, marginTop: 6,
                background: sub.isTrialActive ? "rgba(212,175,55,0.12)" : "rgba(212,175,55,0.1)",
                border: `1px solid ${planPillColor}50`,
                borderRadius: 999, padding: "3px 11px",
                fontFamily: "Inter", fontSize: 9, fontWeight: 700,
                color: planPillColor, letterSpacing: 1.2,
              }}>
                {sub.isTrialActive ? <Gift size={8} color={planPillColor} /> : <Sparkles size={8} color={planPillColor} />}
                {planPillLabel}
              </span>

              <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 4, letterSpacing: 0.2 }}>
                Member since {joinDate}
              </p>
            </div>

            {profile?.miliki_id && (
              <button
                className="id-copy-btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(profile.miliki_id!);
                    notify.success("MILIKI ID copied to clipboard");
                  } catch {
                    notify.error("Could not copy — try manually");
                  }
                }}
                style={{
                  display: "block", width: "100%", textAlign: "left",
                  marginTop: 12,
                  background: "rgba(212,175,55,0.05)",
                  border: "1px solid rgba(212,175,55,0.22)",
                  borderRadius: 12,
                  padding: "8px 14px",
                  animation: "id-glow 4s ease-in-out infinite",
                  cursor: "pointer",
                  transition: "opacity 0.15s ease",
                }}
              >
                <p style={{
                  fontFamily: "Inter", fontSize: 8, color: "rgba(212,175,55,0.55)",
                  letterSpacing: 2.5, fontWeight: 700, marginBottom: 4,
                }}>
                  ACCOUNT ID
                </p>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <p style={{
                    fontFamily: "'Courier New', monospace",
                    fontSize: 14, fontWeight: 700, letterSpacing: 3.8,
                    color: "#FFFFFF",
                    userSelect: "all", WebkitUserSelect: "all",
                    margin: 0,
                  }}>
                    {profile.miliki_id}
                  </p>
                  <div style={{
                    width: 26, height: 26, borderRadius: 7, flexShrink: 0,
                    background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.25)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(212,175,55,0.8)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </div>
                </div>
              </button>
            )}

            <div style={{
              display: "flex", alignItems: "stretch",
              marginTop: 10,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 11, overflow: "hidden",
            }}>
              {[
                { label: "GOALS",  value: String(activeGoals),               sub: "active",     icon: null,                        color: "#FFFFFF" },
                { label: "STREAK", value: streak > 0 ? `${streak}d` : "—",  sub: "day streak", icon: streak > 0 ? "flame" : null, color: streak > 0 ? "#F97316" : "#FFFFFF" },
                { label: "RANK",   value: sub.isTrialActive ? "Trial" : rank, sub: sub.isTrialActive ? "14-day" : "current", icon: null, color: sub.isTrialActive ? "#D4AF37" : "#FFFFFF" },
              ].map((p, i, arr) => (
                <Fragment key={p.label}>
                  <div className="profile-stat-col" style={{ flex: 1, padding: "6px 6px", textAlign: "center" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 7.5, color: "rgba(255,255,255,0.3)", letterSpacing: 2, fontWeight: 600, marginBottom: 4 }}>
                      {p.label}
                    </p>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 3 }}>
                      {p.icon === "flame" && <Flame size={11} color="#F97316" />}
                      <p className="profile-stat-value" style={{
                        fontSize: p.label === "RANK" ? 11 : 14,
                        fontWeight: 700, color: p.color,
                        margin: 0, lineHeight: 1,
                        fontFamily: "Inter",
                        transition: "color 0.2s ease",
                      }}>
                        {p.value}
                      </p>
                    </div>
                    <p style={{ fontFamily: "Inter", fontSize: 7.5, color: "rgba(255,255,255,0.22)", marginTop: 3, letterSpacing: 0.4 }}>
                      {p.sub}
                    </p>
                  </div>
                  {i < arr.length - 1 && (
                    <div style={{ width: 1, background: "rgba(255,255,255,0.07)", margin: "6px 0" }} />
                  )}
                </Fragment>
              ))}
            </div>

            <button
              className="edit-profile-btn"
              onClick={() => setEditOpen(true)}
              style={{
                marginTop: 8, width: "100%", height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg, rgba(212,175,55,0.12), rgba(212,175,55,0.06))",
                border: "1px solid rgba(212,175,55,0.38)",
                boxShadow: "0 0 15px rgba(212,175,55,0.05)",
                color: BRAND_GOLD,
                fontFamily: "Inter", fontSize: 12, fontWeight: 700,
                letterSpacing: 0.5, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                transition: "transform 0.15s ease, background 0.15s ease",
              }}
            >
              <Camera size={12} color={BRAND_GOLD} />
              Edit Profile
            </button>
          </div>
        </div>
      </div>

      {sub.isTrialActive ? (
        <TrialStatusCard
          daysLeft={sub.trialDaysLeft}
          insightValue={sub.trialInsightValue}
          joinDate={joinDate}
          onUpgrade={() => navigate({ to: "/subscription" })}
        />
      ) : (
        <MilikiStatusCard plan={displayPlan} planColor={planColor} joinDate={joinDate} />
      )}

      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: "#111111", border: `1px solid ${BRAND_GOLD}33`, borderRadius: 16, padding: 20 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
            <div className="flex items-center" style={{ gap: 8 }}>
              <Shield size={18} color={BRAND_GOLD} />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>YOUR MILIKI RANK</span>
            </div>
            {storedPlan !== "financial_free" && (
              <button onClick={() => navigate({ to: "/subscription" })} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 3 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: BRAND_GOLD }}>Upgrade</span>
                <ChevronRight size={11} color={BRAND_GOLD} />
              </button>
            )}
          </div>

          <p className="font-display" style={{ fontSize: 24, fontWeight: 700, color: BRAND_GOLD, marginTop: 8 }}>{rank}</p>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.5, marginTop: 4 }}>
            {RANK_DESC[rank] ?? RANK_DESC["Starter"]}
          </p>

          {/* Progress bar — always shown for Trial Rank (time remaining), hidden only for Financial Free */}
          {rank !== "Financial Free" && (
            <>
              <div className="flex items-center justify-between" style={{ marginTop: 16 }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{progressLabel}</span>
                <span style={{
                  fontFamily: "Inter", fontSize: 11,
                  color: effectivePlan === "trial" && sub.trialDaysLeft <= 2 ? "#EF4444" : BRAND_GOLD,
                  fontWeight: 700,
                }}>{progressSub}</span>
              </div>
              <div style={{ height: 6, background: "#2A2A2A", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
                <div style={{
                  width: `${progressPct}%`, height: "100%",
                  background: effectivePlan === "trial"
                    ? (sub.trialDaysLeft <= 2
                        ? "linear-gradient(90deg, #EF4444, #DC2626)"
                        : `linear-gradient(90deg, ${BRAND_GOLD}, #A8860C)`)
                    : progressPct >= 100
                      ? "linear-gradient(90deg, #22C55E, #16A34A)"
                      : `linear-gradient(90deg, ${BRAND_GOLD}, #A8860C)`,
                  transition: "width 0.8s ease",
                }} />
              </div>
            </>
          )}

          {/* Rank ladder — Trial Rank replaces the normal progression */}
          <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
            {effectivePlan === "trial" ? (
              // During trial: show Trial Rank (current) + the two paid ranks with "TRIAL" access badges
              <>
                {/* Trial Rank — current */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center" style={{ gap: 10 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: BRAND_GOLD, display: "inline-block" }} />
                    <span style={{ fontFamily: "Inter", fontSize: 12, color: BRAND_GOLD, fontWeight: 700 }}>Trial Rank</span>
                    <span style={{ fontFamily: "Inter", fontSize: 8, color: "#D4AF37", background: "rgba(212,175,55,0.15)", borderRadius: 99, padding: "1px 8px", border: "1px solid rgba(212,175,55,0.4)", fontWeight: 700 }}>CURRENT</span>
                  </div>
                </div>
                {/* Wealth Builder — accessible via trial */}
                {["Wealth Builder", "Financial Free"].map((r) => (
                  <div key={r} className="flex items-center justify-between">
                    <div className="flex items-center" style={{ gap: 10 }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: `${BRAND_GOLD}55`, display: "inline-block" }} />
                      <span style={{ fontFamily: "Inter", fontSize: 12, color: "#999999", fontWeight: 400 }}>{r}</span>
                      <span style={{ fontFamily: "Inter", fontSize: 8, color: "#D4AF37", background: "rgba(212,175,55,0.08)", borderRadius: 99, padding: "1px 6px", border: "1px solid rgba(212,175,55,0.25)" }}>TRIAL</span>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              // Normal ladder for non-trial users
              ALL_RANKS.map((r) => {
              const isCurrent = r === rank;
              const rIdx    = ALL_RANKS.indexOf(r);
              const isLocked = rIdx > currentRankIdx;
              return (
                <div key={r} className="flex items-center justify-between">
                  <div className="flex items-center" style={{ gap: 10 }}>
                    <span style={{
                      width: 8, height: 8, borderRadius: "50%",
                      background: isCurrent ? BRAND_GOLD : !isLocked ? `${BRAND_GOLD}88` : "transparent",
                      border: isCurrent || !isLocked ? "none" : "1px solid #333333",
                      display: "inline-block"
                    }} />
                    <span style={{
                      fontFamily: "Inter", fontSize: 12,
                      color: isCurrent ? BRAND_GOLD : isLocked ? "#333333" : "#999999",
                      fontWeight: isCurrent ? 700 : 400
                    }}>{r}</span>
                  </div>
                  {isLocked && (
                    <span style={{ fontFamily: "Inter", fontSize: 9, color: "#444", background: "#1A1A1A", borderRadius: 999, padding: "2px 8px" }}>Upgrade to unlock</span>
                  )}
                </div>
              );
            })
            )}
          </div>

          {qualifiesToClaim && (
            <button
              onClick={() => navigate({ to: "/subscription" })}
              style={{
                width: "100%", marginTop: 16, height: 44, borderRadius: 10,
                background: `linear-gradient(135deg, ${BRAND_GOLD}22, ${BRAND_GOLD}10)`,
                border: `1px solid ${BRAND_GOLD}`,
                color: BRAND_GOLD, fontFamily: "Inter", fontSize: 12,
                fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                animation: "milestone-pulse 2s ease-in-out infinite",
              }}
            >
              <style>{`@keyframes milestone-pulse{0%,100%{box-shadow:0 0 0 0 ${BRAND_GOLD}40}50%{box-shadow:0 0 0 8px transparent}}`}</style>
              <Sparkles size={13} color={BRAND_GOLD} />
              You've earned {nextRank}. Upgrade to claim it
            </button>
          )}

          {/* FIX: During trial show "Keep all features" instead of generic upgrade */}
          {effectivePlan === "trial" && (
            <button
              onClick={() => navigate({ to: "/subscription" })}
              style={{
                width: "100%", marginTop: 16, height: 40, borderRadius: 10,
                background: `linear-gradient(135deg, ${BRAND_GOLD}22, ${BRAND_GOLD}10)`,
                border: `1px solid ${BRAND_GOLD}`,
                color: BRAND_GOLD, fontFamily: "Inter", fontSize: 12,
                fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <Crown size={13} color={BRAND_GOLD} />
              Keep all features — Choose a plan
            </button>
          )}

          {storedPlan !== "financial_free" && !qualifiesToClaim && effectivePlan !== "trial" && (
            <button
              onClick={() => navigate({ to: "/subscription" })}
              style={{
                width: "100%", marginTop: 16, height: 40, borderRadius: 10,
                background: `${BRAND_GOLD}15`, border: `1px solid ${BRAND_GOLD}40`,
                color: BRAND_GOLD, fontFamily: "Inter", fontSize: 12,
                fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <Crown size={13} color={BRAND_GOLD} />
              Upgrade Plan to Unlock More Ranks
            </button>
          )}
        </div>
      </div>

      {streak > 0 && (
        <div className="px-5" style={{ marginTop: 16 }}>
          <div style={{ background: "linear-gradient(135deg, #1A0A00, #111111)", border: "1px solid rgba(249,115,22,0.3)", borderRadius: 14, padding: 16, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(249,115,22,0.12)", border: "1px solid rgba(249,115,22,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Flame size={22} color="#F97316" strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>ACTIVE STREAK</p>
              <p className="font-display" style={{ fontSize: 22, color: "#F97316", fontWeight: 700 }}>{streak} day{streak !== 1 ? "s" : ""}</p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>Keep recording daily to maintain your streak.</p>
            </div>
          </div>
        </div>
      )}

      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 16, padding: 20 }}>
          <div className="flex items-center" style={{ gap: 8 }}>
            <BarChart2 size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>FINANCIAL SNAPSHOT</span>
          </div>
          {[
            { Icon: TrendingUp,   color: "#22C55E", label: "Total Income Logged",   value: fmt(income)   },
            { Icon: TrendingDown, color: "#EF4444", label: "Total Expenses Logged", value: fmt(expense)  },
            { Icon: Target,       color: "#D4AF37", label: "Active Goals",          value: String(activeGoals) },
            { Icon: PiggyBank,    color: "#D4AF37", label: "Total Saved",           value: fmt(totalSaved) },
          ].map((r, i, arr) => (
            <div key={r.label} className="flex items-center justify-between" style={{ padding: "12px 0", borderBottom: i < arr.length - 1 ? "1px solid #1A1A1A" : "none" }}>
              <div className="flex items-center" style={{ gap: 10 }}>
                <r.Icon size={16} color={r.color} />
                <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>{r.label}</span>
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#FFFFFF" }}>{r.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 16 }}>
        <BiometricEnroll />
      </div>

      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3, marginBottom: 8 }}>SETTINGS</p>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
          <ThemeToggleRow />
          {SETTINGS.map((item, i) => (
            <button
              key={item.label}
              onClick={() => item.to ? navigate({ to: item.to }) : item.modal ? setOpenModal(item.modal) : null}
              className="flex items-center justify-between w-full"
              style={{ padding: "16px 20px", borderBottom: i < SETTINGS.length - 1 ? "1px solid #1A1A1A" : "none", background: "transparent", cursor: "pointer" }}
            >
              <div className="flex items-center" style={{ gap: 12 }}>
                <item.icon size={16} color="#D4AF37" />
                <span style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF" }}>{item.label}</span>
              </div>
              {item.badge
                ? <span style={{ background: "rgba(212,175,55,0.15)", color: "#D4AF37", fontFamily: "Inter", fontSize: 10, fontWeight: 700, borderRadius: 999, padding: "3px 8px", letterSpacing: 1 }}>{item.badge}</span>
                : <ChevronRight size={14} color="#555555" />}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#EF4444", letterSpacing: 3, marginBottom: 8 }}>ACCOUNT</p>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
          <button onClick={handleSignOut} className="flex items-center w-full" style={{ padding: "16px 20px", gap: 12, background: "transparent", cursor: "pointer" }}>
            <LogOut size={16} color="#EF4444" />
            <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>Sign Out</span>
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
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", marginTop: 10 }}>MILIKI by VTEC Business Group</p>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", marginTop: 2 }}>Version {APP_VERSION} · vtecgroup.co.ke</p>
      </div>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <NotificationsModal open={openModal === "notifications"} onClose={() => setOpenModal(null)} />
      <SecurityModal      open={openModal === "security"}      onClose={() => setOpenModal(null)} />
      <ConnectedAccountsModal open={openModal === "connected"} onClose={() => setOpenModal(null)} />
      <EducationModal     open={openModal === "education"}     onClose={() => setOpenModal(null)} />
      <HelpModal          open={openModal === "help"}          onClose={() => setOpenModal(null)} />
      <AboutModal         open={openModal === "about"}         onClose={() => setOpenModal(null)} />
      <VTECCommunityModal open={openModal === "vtec-community"} onClose={() => setOpenModal(null)} />
      <CelebrationModal   planKey={celebratingPlan}            onDone={() => setCelebratingPlan(null)} />
      <BottomNav />
    </div>
  );
}