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
import { BiometricEnroll } from "@/components/auth/BiometricEnroll";
import { useTheme, useThemeControls } from "@/hooks/useTheme";
import {
  BRAND_GOLD, PLAN_RANK_MAP,
  CelebrationModal, consumePendingCelebration,
} from "./SubscriptionScreen";
import { APP_VERSION } from "@/lib/version";
import { useSubscription } from "@/hooks/useSubscription";

// ── Rank ladder ────────────────────────────────────────────────────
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
  "Starter":        { label: "Progress to Wealth Builder", metric: "usage",   target: 100 },
  "Wealth Builder": { label: "Progress to Financial Free", metric: "savings", target: 50000 },
  "Financial Free": { label: "Financial Free (Max Rank)",  metric: "none",    target: 1 },
};

const RANK_DESC: Record<string, string> = {
  "Starter":        "Begin your wealth journey. Add your first goal to level up.",
  "Wealth Builder": "You're building real momentum. Save KES 50,000 to reach Financial Free.",
  "Financial Free": "You've reached the highest MILIKI rank. Keep compounding.",
};

const STATUS_COPY: Record<string, { tag: string; note: string; shimmer: boolean }> = {
  starter:        { tag: "MEMBER",                 note: "Building your wealth foundation.", shimmer: false },
  wealth_builder: { tag: "WEALTH BUILDER MEMBER",  note: "Recognized for consistent, disciplined saving.", shimmer: false },
  financial_free: { tag: "FINANCIAL FREE · ELITE", note: "MILIKI's highest rank. Elite status, held.", shimmer: true },
  trial:          { tag: "PREMIUM TRIAL",          note: "Explore every MILIKI feature for 14 days.", shimmer: true },
};

type SettingKey = "notifications" | "security" | "connected" | "education" | "help" | "about";
type SettingItem = { icon: typeof Bell; label: string; badge?: string; to?: string; modal?: SettingKey };

const SETTINGS: SettingItem[] = [
  { icon: Crown,       label: "Subscription & Billing", to: "/subscription" },
  { icon: Bell,        label: "Notifications",          modal: "notifications" },
  { icon: Lock,        label: "Security & Privacy",     modal: "security" },
  { icon: Smartphone,  label: "Connected Accounts",     modal: "connected" },
  { icon: BookOpen,    label: "Financial Education",    badge: "IMA", modal: "education" },
  { icon: HelpCircle,  label: "Help & Support",         modal: "help" },
  { icon: Info,        label: "About MILIKI",           modal: "about" },
];

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");

function formatJoinDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "2025";
  try {
    return new Date(dateStr).toLocaleString("en-US", { month: "long", year: "numeric" });
  } catch {
    return "2025";
  }
}

export function ProfileScreen() {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const { mode, toggleMode } = useThemeControls();
  const isDay = mode === "day";

  const { data: profile } = useProfile();
  const { data: goals = [] } = useGoals();
  const { data: txns = [] } = useTransactions();
  const [editOpen, setEditOpen] = useState(false);
  const [openModal, setOpenModal] = useState<SettingKey | null>(null);

  const sub = useSubscription();

  const fullName   = profile?.full_name || "Friend";
  const initial    = fullName[0]?.toUpperCase() ?? "M";
  const storedPlan = (profile?.plan ?? "starter") as string;
  const joinDate   = formatJoinDate(profile?.created_at);
  const planColor  = PLAN_COLOR[storedPlan] ?? BRAND_GOLD;
  const planLabel  = PLAN_LABEL[storedPlan] ?? "Starter Plan";

  const rank = PLAN_RANK_MAP[storedPlan] ?? "Starter";
  const currentRankIdx = ALL_RANKS.indexOf(rank);

  const activeGoals = goals.filter((g) => g.status === "active").length;
  const totalSaved  = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const income      = txns.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense     = txns.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

  let progressPct = 0;
  const req = RANK_REQUIREMENTS[rank];
  if (rank === "Starter") {
    progressPct = Math.min(100, Math.round((activeGoals / 1) * 100));
  } else if (rank === "Wealth Builder") {
    progressPct = Math.min(100, Math.round((totalSaved / req.target) * 100));
  } else {
    progressPct = 100;
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify.info("Signed out successfully");
    navigate({ to: "/auth" });
  };

  const statusKey = sub.isTrialActive ? "trial" : storedPlan;
  const statusDef = STATUS_COPY[statusKey] || STATUS_COPY.starter;

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      <div className="px-5 pt-2 flex items-center justify-between">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 3 }}>YOUR ACCOUNT</p>
          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: theme.textPrimary }}>Profile</h1>
        </div>
        <button
          onClick={toggleMode}
          style={{
            background: isDay ? "rgba(139,105,20,0.08)" : "rgba(255,255,255,0.06)",
            border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(255,255,255,0.1)"}`,
            borderRadius: 999, padding: "8px 12px", display: "flex", alignItems: "center", gap: 6, cursor: "pointer",
          }}
        >
          {isDay ? <Sun size={14} color="#8B6914" /> : <Moon size={14} color="#D4AF37" />}
          <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: isDay ? "#8B6914" : "#D4AF37" }}>
            {isDay ? "DAY" : "NIGHT"}
          </span>
        </button>
      </div>

      {/* ── Membership Card ─────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 14 }}>
        <div style={{
          background: isDay
            ? "linear-gradient(160deg, #FFFFFF 0%, #F5F0E8 100%)"
            : "linear-gradient(160deg, #1C1900 0%, #111108 45%, #0A0A0A 100%)",
          border: `1px solid ${isDay ? "rgba(139,105,20,0.3)" : "rgba(212,175,55,0.35)"}`,
          borderRadius: 22, padding: "20px", position: "relative", overflow: "hidden",
          boxShadow: isDay ? "0 8px 30px rgba(139,105,20,0.12)" : "none",
        }}>
          {statusDef.shimmer && (
            <div style={{
              position: "absolute", top: 0, left: "-50%", width: "50%", height: "100%",
              background: `linear-gradient(90deg, transparent, ${isDay ? "rgba(139,105,20,0.08)" : "rgba(212,175,55,0.08)"}, transparent)`,
              animation: "miliki-card-shimmer 3s infinite", pointerEvents: "none"
            }} />
          )}

          <div className="flex justify-between items-start" style={{ marginBottom: 20, position: "relative", zIndex: 1 }}>
            <div className="flex items-center gap-3">
              <div style={{
                width: 48, height: 48, borderRadius: "50%",
                background: `linear-gradient(145deg, ${planColor}, ${isDay ? "#8B6914" : "#A8860C"})`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "Inter", fontSize: 18, fontWeight: 800, color: isDay ? "#FFFFFF" : "#0A0A0A",
                boxShadow: `0 4px 12px ${planColor}40`, border: `2px solid ${isDay ? "#FFFFFF" : "transparent"}`
              }}>
                {initial}
              </div>
              <div>
                <h2 style={{ fontFamily: "Playfair Display", fontSize: 18, fontWeight: 700, color: theme.textPrimary, letterSpacing: -0.5 }}>{fullName}</h2>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 800, letterSpacing: 1, color: planColor }}>{statusDef.tag}</span>
                  {statusDef.shimmer && <Sparkles size={10} color={planColor} />}
                </div>
              </div>
            </div>
            <button
              onClick={() => setEditOpen(true)}
              style={{
                background: isDay ? "rgba(139,105,20,0.08)" : "rgba(255,255,255,0.08)",
                border: "none", borderRadius: 999, padding: "5px 12px",
                fontFamily: "Inter", fontSize: 10, fontWeight: 600, color: theme.textPrimary, cursor: "pointer"
              }}
            >
              Edit
            </button>
          </div>

          <div style={{ position: "relative", zIndex: 1 }}>
            <div className="flex justify-between items-end" style={{ marginBottom: 6 }}>
              <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>{req.label}</span>
              <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: theme.textPrimary }}>{progressPct}%</span>
            </div>
            <div style={{ height: 6, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progressPct}%`, background: `linear-gradient(90deg, ${planColor}, ${isDay ? "#8B6914" : "#F0C040"})`, borderRadius: 99 }} />
            </div>
            <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, marginTop: 10, lineHeight: 1.5 }}>{statusDef.note}</p>
          </div>
        </div>
      </div>

      {/* ── MILIKI Biometrics ────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <BiometricEnroll />
      </div>

      {/* ── Quick Stats ─────────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 3, marginBottom: 12 }}>FINANCIAL SNAPSHOT</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.06)"}`, borderRadius: 16, padding: "14px 16px" }}>
            <div className="flex items-center gap-2 mb-3">
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Target size={12} color={isDay ? "#8B6914" : "#D4AF37"} />
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>Active Goals</span>
            </div>
            <p style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: theme.textPrimary }}>{activeGoals}</p>
          </div>
          <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.06)"}`, borderRadius: 16, padding: "14px 16px" }}>
            <div className="flex items-center gap-2 mb-3">
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: "rgba(34,197,94,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <PiggyBank size={12} color="#22C55E" />
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>Avg Savings Rate</span>
            </div>
            <p style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: savingsRate > 0 ? "#22C55E" : theme.textPrimary }}>
              {savingsRate > 0 ? `${savingsRate}%` : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Settings ─────────────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 3, marginBottom: 8 }}>PREFERENCES & SECURITY</p>
        <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.05)"}`, borderRadius: 16, overflow: "hidden" }}>
          {SETTINGS.map((item, i) => (
            <button
              key={item.label}
              onClick={() => item.to ? navigate({ to: item.to }) : item.modal ? setOpenModal(item.modal) : null}
              className="flex items-center justify-between w-full"
              style={{
                padding: "16px 20px", borderBottom: i < SETTINGS.length - 1 ? `1px solid ${isDay ? "rgba(139,105,20,0.1)" : "#1A1A1A"}` : "none",
                background: "transparent", cursor: "pointer", transition: "background 0.2s ease"
              }}
            >
              <div className="flex items-center" style={{ gap: 12 }}>
                <item.icon size={16} color={isDay ? "#8B6914" : "#D4AF37"} />
                <span style={{ fontFamily: "Inter", fontSize: 14, color: theme.textPrimary, fontWeight: 500 }}>{item.label}</span>
                {item.badge && (
                  <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: isDay ? "#8B6914" : "#D4AF37", background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)", borderRadius: 999, padding: "2px 6px" }}>
                    {item.badge}
                  </span>
                )}
              </div>
              <ChevronRight size={14} color={theme.textMuted} />
            </button>
          ))}
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.05)"}`, borderRadius: 16, overflow: "hidden" }}>
          <button
            onClick={handleSignOut}
            className="flex items-center w-full"
            style={{ padding: "16px 20px", gap: 12, background: "transparent", cursor: "pointer", transition: "background 0.2s ease" }}
          >
            <LogOut size={16} color="#EF4444" />
            <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444", fontWeight: 500 }}>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 32, paddingBottom: 20, textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: 0.5, marginBottom: 8 }}>
          <Shield size={12} color={theme.textMuted} />
          <span style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 1 }}>END-TO-END ENCRYPTED</span>
        </div>
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src={isDay ? "/vtec-logo.png" : "/vtec-icon-512.png"} alt="VTEC" style={{ width: 14, height: 14, objectFit: "contain", filter: isDay ? "grayscale(1) opacity(0.5)" : "none" }} />
          <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>VTEC Business Group</span>
        </div>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, opacity: 0.7 }}>Version {APP_VERSION} · vtecgroup.co.ke</p>
      </div>

      {/* ── Modals ───────────────────────────────────────────────── */}
      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <NotificationsModal open={openModal === "notifications"} onClose={() => setOpenModal(null)} />
      <SecurityModal      open={openModal === "security"}      onClose={() => setOpenModal(null)} />
      <ConnectedAccountsModal open={openModal === "connected"} onClose={() => setOpenModal(null)} />
      <EducationModal     open={openModal === "education"}     onClose={() => setOpenModal(null)} />
      <HelpModal          open={openModal === "help"}          onClose={() => setOpenModal(null)} />
      <AboutModal         open={openModal === "about"}         onClose={() => setOpenModal(null)} />
      
      <BottomNav />
    </div>
  );
}
