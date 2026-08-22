import { Fragment, useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera, Shield, BarChart2, TrendingUp, TrendingDown, Target, PiggyBank,
  Bell, Lock, Smartphone, BookOpen, HelpCircle, Info, ChevronRight, LogOut,
  Crown, Sun, Moon, Flame, Sparkles, Gift, Timer, Zap,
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
import { BiometricEnroll } from "./auth/BiometricEnroll";
import { useTheme, useThemeControls } from "@/hooks/useTheme";
import {
  BRAND_GOLD, PLAN_RANK_MAP,
  CelebrationModal, consumePendingCelebration,
} from "./SubscriptionScreen";
import { APP_VERSION } from "@/lib/version";
import { useSubscription } from "@/hooks/useSubscription";

const ALL_RANKS = ["Starter", "Wealth Builder", "Financial Free"];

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
  "Starter":       { label: "Progress to Wealth Builder", metric: "usage",   target: 100   },
  "Wealth Builder":{ label: "Progress to Financial Free",  metric: "savings", target: 50000 },
  "Financial Free":{ label: "Financial Free (Max Rank)",   metric: "none",    target: 1     },
};

const RANK_DESC: Record<string, string> = {
  "Starter":        "Begin your wealth journey. Add your first goal to level up.",
  "Wealth Builder": "You're building real momentum. Save KES 50,000 to reach Financial Free.",
  "Financial Free": "You've reached the highest MILIKI rank. Keep compounding.",
};

const STATUS_COPY: Record<string, { tag: string; note: string; shimmer: boolean }> = {
  starter:        { tag: "MEMBER",                   note: "Building your wealth foundation.",              shimmer: false },
  wealth_builder: { tag: "WEALTH BUILDER MEMBER",    note: "Recognized for consistent, disciplined saving.", shimmer: false },
  financial_free: { tag: "FINANCIAL FREE · ELITE",   note: "MILIKI's highest rank. Elite status, held.",    shimmer: true  },
  trial:          { tag: "PREMIUM TRIAL",             note: "Explore every MILIKI feature for 14 days.",    shimmer: true  },
};

type SettingKey = "notifications" | "security" | "connected" | "education" | "help" | "about";
type SettingItem = { icon: typeof Bell; label: string; badge?: string; to?: string; modal?: SettingKey };

const SETTINGS: SettingItem[] = [
  { icon: Crown,      label: "Subscription & Billing", to: "/subscription"      },
  { icon: Bell,       label: "Notifications",          modal: "notifications"   },
  { icon: Lock,       label: "Security & Privacy",     modal: "security"        },
  { icon: Smartphone, label: "Connected Accounts",     modal: "connected"       },
  { icon: BookOpen,   label: "Financial Education",    badge: "IMA", modal: "education" },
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

export function ProfileScreen() {
  useRequireAuth();
  const navigate   = useNavigate();
  const theme      = useTheme();
  const { data: profile } = useProfile();
  const { data: goals = [] } = useGoals();
  const { data: txns  = [] } = useTransactions();
  const [editOpen,   setEditOpen]   = useState(false);
  const [openModal,  setOpenModal]  = useState<SettingKey | null>(null);

  // Catch the redirect from the Home Screen "M-Pesa Sync" button
  useEffect(() => {
    if (localStorage.getItem("miliki_open_connected") === "true") {
      localStorage.removeItem("miliki_open_connected");
      setOpenModal("connected");
    }
  }, []);

  const sub = useSubscription();

  const fullName   = profile?.full_name || "Friend";
  const initial    = fullName[0]?.toUpperCase() ?? "M";
  const storedPlan = (profile?.plan ?? "starter") as string;
  const joinDate   = formatJoinDate(profile?.created_at);
  const planColor  = PLAN_COLOR[storedPlan] ?? BRAND_GOLD;
  const planLabel  = PLAN_LABEL[storedPlan] ?? "Starter Plan";

  const rank           = PLAN_RANK_MAP[storedPlan] ?? "Starter";
  const activeGoals    = goals.filter((g) => g.status === "active").length;
  const totalSaved     = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const income         = txns.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense        = txns.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const streak         = useStreak(txns);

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

  const planPillLabel = sub.isTrialActive ? `14-Day Premium Trial` : `✦ ${planLabel.toUpperCase()}`;
  const planPillColor = sub.isTrialActive ? "#D4AF37" : BRAND_GOLD;

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      <div className="px-5 pt-2">
        <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 3 }}>YOUR ACCOUNT</p>
        <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: theme.textPrimary }}>Profile</h1>
      </div>

      <div className="px-5" style={{ marginTop: 14 }}>
        <div style={{ position: "relative", overflow: "hidden", background: "linear-gradient(160deg, #1C1900 0%, #111108 45%, #0A0A0A 100%)", border: "1px solid rgba(212,175,55,0.35)", borderRadius: 22, padding: "16px 18px 16px" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              <div style={{ width: 70, height: 70, borderRadius: "50%", background: `linear-gradient(145deg, #D4AF37 0%, #A8860C 60%, #6B5200 100%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: "#fff", border: "2px solid rgba(212,175,55,0.45)", marginBottom: 10 }}>
                {initial}
              </div>
              <h2 className="font-display" style={{ fontSize: 19, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.2, margin: 0 }}>
                {fullName}
              </h2>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 6, background: "rgba(212,175,55,0.1)", border: `1px solid ${planPillColor}50`, borderRadius: 999, padding: "3px 11px", fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: planPillColor, letterSpacing: 1.2 }}>
                <Sparkles size={8} color={planPillColor} />
                {planPillLabel}
              </span>
            </div>
        </div>
      </div>

      {/* Biometric Enroll */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <BiometricEnroll />
      </div>

      {/* Settings */}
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
              <ChevronRight size={14} color="#555555" />
            </button>
          ))}
        </div>
      </div>

      {/* Sign out */}
      <div className="px-5" style={{ marginTop: 24 }}>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
          <button onClick={handleSignOut} className="flex items-center w-full" style={{ padding: "16px 20px", gap: 12, background: "transparent", cursor: "pointer" }}>
            <LogOut size={16} color="#EF4444" />
            <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>Sign Out</span>
          </button>
        </div>
      </div>

      <div style={{ height: 40 }} />

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <NotificationsModal open={openModal === "notifications"} onClose={() => setOpenModal(null)} />
      <SecurityModal      open={openModal === "security"}      onClose={() => setOpenModal(null)} />
      <ConnectedAccountsModal open={openModal === "connected"} onClose={() => setOpenModal(null)} />
      <EducationModal     open={openModal === "education"}     onClose={() => setOpenModal(null)} />
      <HelpModal          open={openModal === "help"}          onClose={() => setOpenModal(null)} />
      <AboutModal         open={openModal === "about"}         onClose={() => setOpenModal(null)} />
      <CelebrationModal   planKey={celebratingPlan}            onDone={() => setCelebratingPlan(null)} />
      <BottomNav />
    </div>
  );
}