import { Fragment, useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera, Shield, BarChart2, TrendingUp, TrendingDown, Target, PiggyBank,
  Bell, Lock, Smartphone, BookOpen, HelpCircle, Info, ChevronRight, LogOut,
  Crown, Sun, Moon, Flame, ChevronUp,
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
import { PLAN_MAX_RANK } from "./SubscriptionScreen";

// ── Plan → rank config ────────────────────────────────────────
const ALL_RANKS = ["Starter", "Wealth Builder", "Investor", "Financial Free"];

const PLAN_LABEL: Record<string, string> = {
  starter:        "Starter Plan",
  wealth_builder: "Wealth Builder Plan",
  investor:       "Investor Plan",
  financial_free: "Financial Free Plan",
};

const PLAN_COLOR: Record<string, string> = {
  starter:        "#888888",
  wealth_builder: "#C09040",
  investor:       "#A0A8B0",
  financial_free: "#D4AF37",
};

// ── Rank progress config ──────────────────────────────────────
const RANK_REQUIREMENTS: Record<string, { label: string; metric: string; target: number }> = {
  "Starter":       { label: "Progress to Wealth Builder", metric: "goals",   target: 1 },
  "Wealth Builder":{ label: "Progress to Investor",       metric: "savings", target: 10000 },
  "Investor":      { label: "Progress to Financial Free", metric: "savings", target: 50000 },
  "Financial Free":{ label: "Financial Free — Max Rank",  metric: "none",    target: 1 },
};

// ── Rank descriptions ─────────────────────────────────────────
const RANK_DESC: Record<string, string> = {
  "Starter":        "Begin your wealth journey. Add your first goal to level up.",
  "Wealth Builder": "You are building momentum. Save KES 10,000 to reach Investor.",
  "Investor":       "Serious wealth builder. Save KES 50,000 to reach Financial Free.",
  "Financial Free": "You have reached the highest MILIKI rank. Keep compounding.",
};

type SettingKey = "notifications" | "security" | "connected" | "education" | "help" | "about";
type SettingItem = { icon: typeof Bell; label: string; badge?: string; to?: string; modal?: SettingKey };

const SETTINGS: SettingItem[] = [
  { icon: Crown,      label: "Subscription & Billing", to: "/subscription" },
  { icon: Bell,       label: "Notifications",          modal: "notifications" },
  { icon: Lock,       label: "Security & Privacy",     modal: "security" },
  { icon: Smartphone, label: "Connected Accounts",     modal: "connected" },
  { icon: BookOpen,   label: "Financial Education",    badge: "IMA", modal: "education" },
  { icon: HelpCircle, label: "Help & Support",         modal: "help" },
  { icon: Info,       label: "About MILIKI",           modal: "about" },
];

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");

function formatJoinDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "2025";
  try { return new Date(dateStr).toLocaleString("en-US", { month: "long", year: "numeric" }); }
  catch { return "2025"; }
}

// ── Theme toggle ──────────────────────────────────────────────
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

// ── Streak calculator ─────────────────────────────────────────
function useStreak(transactions: any[]) {
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (transactions.length === 0) { setStreak(0); return; }

    // Get unique days with transactions (YYYY-MM-DD)
    const days = [...new Set(transactions.map((t) => t.date?.slice(0, 10)).filter(Boolean))].sort().reverse();
    if (days.length === 0) { setStreak(0); return; }

    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    // Streak must include today or yesterday to be active
    if (days[0] !== today && days[0] !== yesterday) { setStreak(0); return; }

    let count = 1;
    for (let i = 1; i < days.length; i++) {
      const prev = new Date(days[i - 1]);
      const curr = new Date(days[i]);
      const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
      if (diffDays === 1) count++;
      else break;
    }
    setStreak(count);
  }, [transactions]);

  return streak;
}

export function ProfileScreen() {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const { data: profile } = useProfile();
  const { data: goals = [] } = useGoals();
  const { data: txns = [] } = useTransactions();
  const [editOpen, setEditOpen] = useState(false);
  const [openModal, setOpenModal] = useState<SettingKey | null>(null);

  const fullName   = profile?.full_name || "Friend";
  const initial    = fullName[0]?.toUpperCase() ?? "M";
  const plan       = profile?.plan ?? "starter";
  const joinDate   = formatJoinDate(profile?.created_at);
  const planColor  = PLAN_COLOR[plan] ?? "#D4AF37";
  const planLabel  = PLAN_LABEL[plan] ?? "Starter Plan";

  // Rank derived from plan (auto-updates when plan changes)
  const maxRankForPlan = PLAN_MAX_RANK[plan] ?? "Wealth Builder";
  const activeGoals    = goals.filter((g) => g.status === "active").length;
  const totalSaved     = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const income         = txns.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense        = txns.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  // Determine current rank based on plan AND achievements
  const determineRank = (): string => {
    if (plan === "financial_free") return "Financial Free";
    if (plan === "investor")       return totalSaved >= 50000 ? "Financial Free" : "Investor";
    if (plan === "wealth_builder") return totalSaved >= 10000 ? "Investor" : "Wealth Builder";
    // starter
    return activeGoals >= 1 ? "Wealth Builder" : "Starter";
  };
  const rank = determineRank();

  // Live streak from transaction history
  const streak = useStreak(txns);

  // Rank progress
  const req = RANK_REQUIREMENTS[rank] ?? RANK_REQUIREMENTS["Starter"];
  const progressValue = req.metric === "goals" ? activeGoals : req.metric === "savings" ? totalSaved : 1;
  const progressPct   = req.target > 0 ? Math.min(100, Math.round((progressValue / req.target) * 100)) : 100;

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify.info("Signed out successfully");
    navigate({ to: "/auth" });
  };

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in" style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}>
      <div className="px-5 pt-2">
        <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 3 }}>YOUR ACCOUNT</p>
        <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: theme.textPrimary }}>Profile</h1>
      </div>

      {/* ── Profile card ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div className="flex flex-col items-center text-center" style={{
          background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
          border: `1px solid ${planColor}55`,
          borderRadius: 20, padding: 24,
          boxShadow: `0 4px 24px ${planColor}15`,
        }}>
          {/* Avatar */}
          <div style={{ position: "relative", width: 72, height: 72 }}>
            <div className="flex items-center justify-center font-display text-white" style={{
              width: 72, height: 72, borderRadius: "50%",
              background: profile?.avatar_url ? `url(${profile.avatar_url}) center/cover` : `linear-gradient(135deg, ${planColor}, ${planColor}99)`,
              fontSize: 28, fontWeight: 700,
            }}>
              {!profile?.avatar_url && initial}
            </div>
            <div className="flex items-center justify-center" style={{ position: "absolute", bottom: 0, right: 0, width: 20, height: 20, borderRadius: "50%", background: "#D4AF37", border: "2px solid #0A0A0A" }}>
              <Camera size={10} color="#000000" />
            </div>
          </div>

          <h2 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700, marginTop: 12 }}>{fullName}</h2>

          {/* Plan badge — dynamically colored */}
          <span style={{
            display: "inline-block",
            background: `${planColor}18`,
            border: `1px solid ${planColor}55`,
            borderRadius: 999, padding: "3px 12px",
            fontFamily: "Inter", fontSize: 10,
            color: planColor, letterSpacing: 1, marginTop: 6,
          }}>
            ✦ {planLabel.toUpperCase()}
          </span>

          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>
            {rank} · Member since {joinDate}
          </p>

          {/* Stats — streak is now live */}
          <div className="flex items-center justify-between" style={{ width: "100%", marginTop: 20, gap: 8 }}>
            {[
              { label: "GOALS", value: String(activeGoals) },
              { label: "STREAK", value: streak > 0 ? `${streak} days` : "0 days", highlight: streak > 0 },
              { label: "RANK", value: rank },
            ].map((p, i, arr) => (
              <Fragment key={p.label}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>{p.label}</p>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 4 }}>
                    {p.label === "STREAK" && streak > 0 && <Flame size={12} color="#F97316" />}
                    <p style={{ fontFamily: "Inter", fontSize: p.label === "RANK" ? 11 : 14, fontWeight: 700, color: (p as any).highlight ? "#F97316" : "#FFFFFF" }}>{p.value}</p>
                  </div>
                </div>
                {i < arr.length - 1 && <div style={{ width: 1, height: 32, background: "rgba(212,175,55,0.25)" }} />}
              </Fragment>
            ))}
          </div>

          <button onClick={() => setEditOpen(true)} style={{ marginTop: 20, border: `1px solid ${planColor}`, color: planColor, fontFamily: "Inter", fontSize: 12, fontWeight: 700, borderRadius: 8, padding: "8px 24px", background: "transparent", cursor: "pointer" }}>
            Edit Profile
          </button>
        </div>
      </div>

      {/* ── Rank card — connected to plan ───────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: "#111111", border: `1px solid ${planColor}33`, borderRadius: 16, padding: 20 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
            <div className="flex items-center" style={{ gap: 8 }}>
              <Shield size={18} color={planColor} />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>YOUR MILIKI RANK</span>
            </div>
            {/* Tap to upgrade hint */}
            {plan !== "financial_free" && (
              <button onClick={() => navigate({ to: "/subscription" })} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 3 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: planColor }}>Upgrade</span>
                <ChevronRight size={11} color={planColor} />
              </button>
            )}
          </div>

          <p className="font-display" style={{ fontSize: 24, fontWeight: 700, color: planColor, marginTop: 8 }}>{rank}</p>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.5, marginTop: 4 }}>
            {RANK_DESC[rank]}
          </p>

          {/* Progress bar */}
          {rank !== "Financial Free" && (
            <>
              <div className="flex items-center justify-between" style={{ marginTop: 16 }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{req.label}</span>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: planColor }}>
                  {req.metric === "goals"
                    ? `${progressValue} / ${req.target} goals`
                    : req.metric === "savings"
                    ? `${fmt(progressValue)} / ${fmt(req.target)}`
                    : ""}
                </span>
              </div>
              <div style={{ height: 6, background: "#2A2A2A", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
                <div style={{ width: `${progressPct}%`, height: "100%", background: `linear-gradient(90deg, ${planColor}, ${planColor}99)`, transition: "width 0.8s ease" }} />
              </div>
            </>
          )}

          {/* Rank ladder */}
          <div className="flex flex-col" style={{ gap: 10, marginTop: 16 }}>
            {ALL_RANKS.map((r) => {
              const isCurrent = r === rank;
              const isLocked  = ALL_RANKS.indexOf(r) > ALL_RANKS.indexOf(maxRankForPlan);
              return (
                <div key={r} className="flex items-center justify-between">
                  <div className="flex items-center" style={{ gap: 10 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: isCurrent ? planColor : "transparent", border: isCurrent ? "none" : "1px solid #333333", display: "inline-block" }} />
                    <span style={{ fontFamily: "Inter", fontSize: 12, color: isCurrent ? planColor : isLocked ? "#333333" : "#555555", fontWeight: isCurrent ? 700 : 400 }}>{r}</span>
                  </div>
                  {isLocked && (
                    <span style={{ fontFamily: "Inter", fontSize: 9, color: "#444", background: "#1A1A1A", borderRadius: 999, padding: "2px 8px" }}>
                      Upgrade to unlock
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Plan upgrade CTA if not on top plan */}
          {plan !== "financial_free" && (
            <button
              onClick={() => navigate({ to: "/subscription" })}
              style={{
                width: "100%", marginTop: 16, height: 40, borderRadius: 10,
                background: `${planColor}15`,
                border: `1px solid ${planColor}40`,
                color: planColor, fontFamily: "Inter", fontSize: 12,
                fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <Crown size={13} color={planColor} />
              Upgrade Plan to Unlock More Ranks
            </button>
          )}
        </div>
      </div>

      {/* ── Streak card ──────────────────────────────────── */}
      {streak > 0 && (
        <div className="px-5" style={{ marginTop: 16 }}>
          <div style={{
            background: "linear-gradient(135deg, #1A0A00, #111111)",
            border: "1px solid rgba(249,115,22,0.3)",
            borderRadius: 14, padding: 16,
            display: "flex", alignItems: "center", gap: 14,
          }}>
            <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(249,115,22,0.12)", border: "1px solid rgba(249,115,22,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Flame size={22} color="#F97316" strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>ACTIVE STREAK</p>
              <p className="font-display" style={{ fontSize: 22, color: "#F97316", fontWeight: 700 }}>{streak} day{streak !== 1 ? "s" : ""}</p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>
                Keep recording daily to maintain your streak.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Financial snapshot ───────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 16, padding: 20 }}>
          <div className="flex items-center" style={{ gap: 8 }}>
            <BarChart2 size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>FINANCIAL SNAPSHOT</span>
          </div>
          {[
            { Icon: TrendingUp,   color: "#22C55E", label: "Total Income Logged",   value: fmt(income) },
            { Icon: TrendingDown, color: "#EF4444", label: "Total Expenses Logged", value: fmt(expense) },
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

      {/* ── Biometric ─────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <BiometricEnroll />
      </div>

      {/* ── Settings ──────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3, marginBottom: 8 }}>SETTINGS</p>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
          <ThemeToggleRow />
          {SETTINGS.map((item, i) => (
            <button key={item.label} onClick={() => item.to ? navigate({ to: item.to }) : item.modal ? setOpenModal(item.modal) : null}
              className="flex items-center justify-between w-full"
              style={{ padding: "16px 20px", borderBottom: i < SETTINGS.length - 1 ? "1px solid #1A1A1A" : "none", background: "transparent", cursor: "pointer" }}>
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

      {/* ── Sign out ──────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 24 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#EF4444", letterSpacing: 3, marginBottom: 8 }}>ACCOUNT</p>
        <div style={{ background: "#111111", borderRadius: 16, overflow: "hidden" }}>
          <button onClick={handleSignOut} className="flex items-center w-full" style={{ padding: "16px 20px", gap: 12, background: "transparent", cursor: "pointer" }}>
            <LogOut size={16} color="#EF4444" />
            <span style={{ fontFamily: "Inter", fontSize: 14, color: "#EF4444" }}>Sign Out</span>
          </button>
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────────── */}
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
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", marginTop: 2 }}>Version 1.0.0-RC1 · vtecgroup.co.ke</p>
      </div>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <NotificationsModal open={openModal === "notifications"} onClose={() => setOpenModal(null)} />
      <SecurityModal open={openModal === "security"} onClose={() => setOpenModal(null)} />
      <ConnectedAccountsModal open={openModal === "connected"} onClose={() => setOpenModal(null)} />
      <EducationModal open={openModal === "education"} onClose={() => setOpenModal(null)} />
      <HelpModal open={openModal === "help"} onClose={() => setOpenModal(null)} />
      <AboutModal open={openModal === "about"} onClose={() => setOpenModal(null)} />
      <BottomNav />
    </div>
  );
}