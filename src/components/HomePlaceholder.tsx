import { useMemo, useState, useEffect, useRef } from "react";
import {
  Bell,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  Smartphone,
  Target,
  TrendingUp,
  Lightbulb,
  ChevronRight,
  Activity,
  Wallet,
  PieChart,
  Sparkles,
  X,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { notify } from "../lib/notify";
import {
  useAssets,
  useGoals,
  useProfile,
  useTransactions,
} from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTheme } from "@/hooks/useTheme";
import { RecordTransactionModal } from "./modals/RecordTransactionModal";
import { MpesaSyncModal } from "./modals/MpesaSyncModal";
import { GoalModal } from "./modals/GoalModal";
import { useNavigate } from "@tanstack/react-router";

const FALLBACK_TIPS = [
  "Saving 10% of every income — no matter the amount — is the first habit that separates wealth builders from everyone else.",
  "Compound interest rewards patience. KES 5,000 saved monthly at 12% annual return becomes over KES 1.2M in 10 years.",
  "Your net worth is not your salary. It is the gap between what you earn and what you keep. MILIKI helps you protect that gap.",
];

const fmtKES = (n: number) =>
  "KES " + Math.round(n).toLocaleString("en-US");

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#EF4444",
  Transport: "#F97316",
  Rent: "#8B5CF6",
  Utilities: "#3B82F6",
  Entertainment: "#EC4899",
  Health: "#10B981",
  Education: "#F59E0B",
  Shopping: "#06B6D4",
  Other: "#6B7280",
};

// Animated counter hook
function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  const raf = useRef<number>();
  useEffect(() => {
    const start = performance.now();
    const step = (now: number) => {
      const pct = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - pct, 3);
      setValue(Math.round(target * ease));
      if (pct < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [target, duration]);
  return value;
}

export function HomePlaceholder(_props: { title?: string }) {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const { data: profile } = useProfile();
  const { data: assets = [] } = useAssets();
  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(50);

  const [openRecord, setOpenRecord] = useState(false);
  const [openMpesa, setOpenMpesa] = useState(false);
  const [openGoal, setOpenGoal] = useState(false);
  const [aiTip, setAiTip] = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
recentTxs = transactions.slice(0, 5);

  // Current month
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  const monthTxs = transactions.filter((t) => t.date?.startsWith(currentMonth));
  const monthIncome = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpenses = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const monthRemaining = monthIncome - monthExpenses;
  const budgetUsedPct = monthIncome > 0
    ? Math.min(100, Math.round((monthExpenses / monthIncome) * 100))
    : monthExpenses > 0 ? 100 : 0;

  // Health score clamped 0–100
  const healthScore = monthIncome > 0
    ? Math.max(0, Math.min(100, Math.round(((monthIncome - monthExpenses) / monthIncome) * 100)))
    : 0;
  const healthColor = healthScore >= 60 ? "#22C55E" : healthScore >= 30 ? "#F59E0B" : "#EF4444";
  const healthLabel = healthScore >= 60
    ? "Saving well this month"
    : healthScore >= 30
    ? "Watch your spending"
    : monthExpenses > 0
    ? "Expenses exceed income"
    : "Add transactions to generate score";

  // Top spending categories
  const categoryTotals = monthTxs
    .filter((t) => t.type === "expense")
    .reduce((acc: Record<string, number>, t) => {
      const cat = t.category || "Other";
      acc[cat] = (acc[cat] || 0) + Number(t.amount);
      return acc;
    }, {});
  const topCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).slice(0, 3);

  // Net worth
  const totalWealth = assets.reduce((s, a) => s + Number(a.current_value), 0);
  const savings = assets.filter((a) => a.asset_type === "Savings").reduce((s, a) => s + Number(a.current_value), 0);
  const investments = assets.filter((a) => ["Stocks", "T-Bills", "Sacco"].includes(a.asset_type)).reduce((s, a) => s + Number(a.current_value), 0);

  const goalsMet = goals.filter((g) => g.status === "completed").length;
  const firstName = (profile?.full_name || "Friend").split(" ")[0];
  const initial = firstName[0]?.toUpperCase() ?? "M";
  const recentTxs = transactions.slice(0, 5);

  // Derived budgeting notifications (no extra table needed)
  const notifications = useMemo(() => {
    const items: { id: string; icon: typeof AlertTriangle; color: string; text: string }[] = [];

    if (budgetUsedPct >= 90) {
      items.push({
        id: "budget-critical",
        icon: AlertTriangle,
        color: "#EF4444",
        text: `You've used ${budgetUsedPct}% of your ${monthName} budget. Slow down on spending.`,
      });
    } else if (budgetUsedPct >= 70) {
      items.push({
        id: "budget-warning",
        icon: AlertTriangle,
        color: "#F59E0B",
        text: `You've used ${budgetUsedPct}% of your ${monthName} budget so far.`,
      });
    }

    if (monthRemaining < 0) {
      items.push({
        id: "overspent",
        icon: AlertTriangle,
        color: "#EF4444",
        text: `You've spent ${fmtKES(Math.abs(monthRemaining))} more than you earned this month.`,
      });
    }

    const dueSoonGoals = goals.filter((g) => {
      if (g.status === "completed" || !g.target_date) return false;
      const daysLeft = (new Date(g.target_date).getTime() - Date.now()) / 86400000;
      return daysLeft >= 0 && daysLeft <= 7;
    });
    dueSoonGoals.forEach((g) => {
      items.push({
        id: `goal-${g.id}`,
        icon: Target,
        color: "#D4AF37",
        text: `Your goal "${g.title}" is due within 7 days.`,
      });
    });

    if (items.length === 0 && monthIncome > 0) {
      items.push({
        id: "on-track",
        icon: CheckCircle2,
        color: "#22C55E",
        text: `You're on track this ${monthName}. Keep it up.`,
      });
    }

    return items;
  }, [budgetUsedPct, monthRemaining, monthIncome, monthName, goals]);

  // Animated counters
  const animatedIncome = useCountUp(monthIncome);
  const animatedExpenses = useCountUp(monthExpenses);
  const animatedRemaining = useCountUp(Math.abs(monthRemaining));
  const animatedHealth = useCountUp(healthScore);

  // Fallback tip
  const fallbackTip = useMemo(() => {
    const d = new Date();
    const idx = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000);
    return FALLBACK_TIPS[idx % FALLBACK_TIPS.length];
  }, []);

  // MALI AI tip
  useEffect(() => {
    let cancelled = false;
    const fetchTip = async () => {
      setTipLoading(true);
      try {
        const context = { monthIncome, monthExpenses, monthRemaining, healthScore, topCategories: topCategories.map(([cat, amt]) => ({ cat, amt })), totalWealth, goalsMet, totalGoals: goals.length };
        const res = await fetch("/api/mali/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `Based on this user's financial snapshot, give one short powerful wealth tip in 1-2 sentences. Be specific to their numbers. No labels or formatting, just the tip. Context: ${JSON.stringify(context)}`,
            context,
          }),
        });
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        const tip = data?.reply || data?.insights?.[0]?.detail || "";
        if (!cancelled && tip) setAiTip(tip);
      } catch { /* silently fall back */ }
      finally { if (!cancelled) setTipLoading(false); }
    };
    if (transactions.length > 0 || assets.length > 0) fetchTip();
    return () => { cancelled = true; };
  }, [transactions.length, assets.length]);

  const displayTip = aiTip || fallbackTip;

  // Day mode surface styles
  const surface = {
    background: isDay ? "#FFFFFF" : "#111111",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)"}`,
  };

  const textPrimary = isDay ? "#1A1400" : "#FFFFFF";
  const textMuted = isDay ? "#6B5A2A" : "#A0A0A0";
  const gold = isDay ? "#8B6914" : "#D4AF37";
  const goldDim = isDay ? "rgba(139,105,20,0.7)" : "rgba(212,175,55,0.7)";

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{
        paddingTop: 20,
        background: isDay
          ? "linear-gradient(180deg, #F0E8D0 0%, #F5F0E8 40%, #EDE5D0 100%)"
          : "#0A0A0A",
        transition: "background 1s ease",
      }}
    >
    {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, letterSpacing: 2 }}>
            KARIBU,
          </p>
          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: textPrimary }}>
            {firstName}
          </h1>
        </div>
        <div className="flex items-center gap-3" style={{ position: "relative" }}>
          <button
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            style={{
              width: 36, height: 36, borderRadius: "50%",
              background: isDay ? "rgba(139,105,20,0.1)" : "#1A1A1A",
              border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", position: "relative",
            }}
          >
            <Bell size={18} color={gold} strokeWidth={1.75} />
            {notifications.length > 0 && (
              <div style={{
                position: "absolute", top: 6, right: 6,
                width: 8, height: 8, borderRadius: "50%",
                background: "#EF4444",
                border: `1.5px solid ${isDay ? "#F5F0E8" : "#0A0A0A"}`,
              }} />
            )}
          </button>

          <button
            onClick={() => navigate({ to: "/profile" })}
            aria-label="Go to profile"
            style={{
              width: 40, height: 40, borderRadius: "50%",
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "Inter", fontWeight: 700, fontSize: 16, color: "#0A0A0A",
              border: "none", cursor: "pointer", padding: 0,
            }}
          >
            {initial}
          </button>

          {notifOpen && (
            <div style={{
              position: "absolute", top: 44, right: 0, width: 280, zIndex: 50,
              background: isDay ? "#FFFFFF" : "#141414",
              border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)"}`,
              borderRadius: 16, padding: 14,
              boxShadow: "0 8px 30px rgba(0,0,0,0.35)",
            }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, fontWeight: 700 }}>
                  NOTIFICATIONS
                </span>
                <button
                  onClick={() => setNotifOpen(false)}
                  aria-label="Close"
                  style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex" }}
                >
                  <X size={14} color={textMuted} />
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 280, overflowY: "auto" }}>
                {notifications.map((n) => {
                  const NIcon = n.icon;
                  return (
                    <div key={n.id} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <NIcon size={15} color={n.color} style={{ marginTop: 1, flexShrink: 0 }} />
                      <p style={{ fontFamily: "Inter", fontSize: 12, color: textPrimary, lineHeight: 1.5 }}>
                        {n.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

      {/* ── Day mode greeting banner ─────────────────────── */}
      {isDay && (
        <div className="px-5" style={{ marginTop: 8 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#8B6914", fontWeight: 500 }}>
            Good {new Date().getHours() < 12 ? "morning" : "afternoon"} — here is your financial overview.
          </p>
        </div>
      )}

      {/* ── THIS MONTH animated hero card ───────────────── */}
      <div className="px-5" style={{ marginTop: isDay ? 12 : 20 }}>
        <div style={{
          background: theme.heroGradient,
          border: `1px solid ${theme.cardBorder}`,
          borderRadius: 24,
          padding: 22,
          boxShadow: theme.heroGlow,
          position: "relative",
          overflow: "hidden",
        }}>
          {/* Decorative shimmer line */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 1,
            background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)",
          }} />

          {/* Decorative background orb */}
          <div style={{
            position: "absolute", top: -40, right: -40,
            width: 160, height: 160, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)",
            pointerEvents: "none",
          }} />

          {/* Card header */}
          <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.6)" }}>
                THIS MONTH
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>
                {monthName} Budget
              </p>
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: 5,
              background: "rgba(34,197,94,0.12)",
              border: "1px solid rgba(34,197,94,0.25)",
              borderRadius: 20, padding: "4px 10px",
            }}>
              <div style={{
                width: 6, height: 6, borderRadius: "50%", background: "#22C55E",
                animation: "pulse 2s ease-in-out infinite",
              }} />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#22C55E", fontWeight: 600 }}>
                LIVE
              </span>
            </div>
          </div>

          {/* Income / Spent / Remaining — animated */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
            {[
              { label: "INCOME", value: "KES " + animatedIncome.toLocaleString("en-US"), color: "#22C55E" },
              { label: "SPENT", value: "KES " + animatedExpenses.toLocaleString("en-US"), color: "#EF4444" },
              {
                label: "REMAINING",
                value: (monthRemaining < 0 ? "-" : "") + "KES " + animatedRemaining.toLocaleString("en-US"),
                color: monthRemaining >= 0 ? "#D4AF37" : "#EF4444",
              },
            ].map((item) => (
              <div key={item.label} style={{
                background: "rgba(255,255,255,0.04)",
                borderRadius: 12, padding: "10px 8px",
                border: "1px solid rgba(255,255,255,0.06)",
              }}>
                <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>
                  {item.label}
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: item.color, lineHeight: 1.2 }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Budget progress bar */}
          <div style={{ marginBottom: 16 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
                Budget used
              </span>
              <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: budgetUsedPct >= 80 ? "#EF4444" : "#D4AF37" }}>
                {budgetUsedPct}%
              </span>
            </div>
            <div style={{ height: 7, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
              <div style={{
                height: "100%", width: `${budgetUsedPct}%`, borderRadius: 99,
                background: budgetUsedPct >= 80
                  ? "linear-gradient(90deg, #EF4444, #DC2626)"
                  : "linear-gradient(90deg, #D4AF37, #F0C040, #A8860C)",
                transition: "width 1s cubic-bezier(0.4,0,0.2,1)",
                boxShadow: budgetUsedPct >= 80
                  ? "0 0 10px rgba(239,68,68,0.6)"
                  : "0 0 10px rgba(212,175,55,0.5)",
              }} />
            </div>
          </div>

          {/* Goals strip */}
          <div style={{ height: 1, background: "rgba(212,175,55,0.1)", marginBottom: 12 }} />
          <div className="flex items-center justify-between">
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.45)" }}>
              Goals met:{" "}
              <span style={{ color: "#FFFFFF", fontWeight: 700 }}>{goalsMet}/{goals.length}</span>
            </span>
            <button onClick={() => navigate({ to: "/goals" })} className="flex items-center" style={{ gap: 3 }}>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: goldDim }}>View goals</span>
              <ChevronRight size={11} color={goldDim} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Net Worth strip ─────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 10 }}>
        <div style={{
          ...surface, borderRadius: 14,
          padding: "13px 16px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Wallet size={15} color={gold} strokeWidth={1.5} />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>
              NET WORTH
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: gold }}>
              {fmtKES(totalWealth)}
            </span>
            <div style={{ width: 1, height: 14, background: isDay ? "#D4C89A" : "#2A2A2A" }} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>
              S: <span style={{ color: textPrimary }}>{fmtKES(savings)}</span>
            </span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>
              I: <span style={{ color: textPrimary }}>{fmtKES(investments)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* ── Quick Actions ───────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>
          QUICK ACTIONS
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
          {[
            { icon: Plus, label: "Add\nTransaction", onClick: () => setOpenRecord(true) },
            { icon: Smartphone, label: "M-Pesa\nSync", onClick: () => setOpenMpesa(true) },
            { icon: Target, label: "New\nGoal", onClick: () => setOpenGoal(true) },
            { icon: TrendingUp, label: "Projector", onClick: () => navigate({ to: "/projector" }) },
          ].map(({ icon: Icon, label, onClick }) => (
            <button key={label} onClick={onClick} style={{
              background: isDay ? "#FFFFFF" : "#141414",
              border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)"}`,
              borderRadius: 16, padding: "14px 8px",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
              cursor: "pointer", boxShadow: isDay ? "0 1px 4px rgba(139,105,20,0.08)" : "none",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: isDay
                  ? "linear-gradient(135deg, rgba(139,105,20,0.12), rgba(139,105,20,0.05))"
                  : "linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05))",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon size={18} color={gold} strokeWidth={1.75} />
              </div>
              <span style={{
                fontFamily: "Inter", fontSize: 10, color: textPrimary,
                textAlign: "center", lineHeight: 1.4, whiteSpace: "pre-line",
              }}>
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>
 {/* ── Financial Health ────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div style={{ ...surface, borderRadius: 20, padding: 20, display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: textMuted }}>
              FINANCIAL HEALTH
            </p>
            <p className="font-display" style={{
              fontSize: 32, fontWeight: 700, marginTop: 6, lineHeight: 1,
              color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : healthColor,
            }}>
              {animatedHealth}%
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 6, lineHeight: 1.5 }}>
              {healthLabel}
            </p>
          </div>
          <div style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}>
            <svg width={76} height={76} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={38} cy={38} r={34} fill="none"
                stroke={isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.05)"}
                strokeWidth={7} />
              <circle cx={38} cy={38} r={34} fill="none"
                stroke={healthScore === 0 ? (isDay ? "#D4C89A" : "#2A2A2A") : healthColor}
                strokeOpacity={0.85} strokeWidth={7}
                strokeDasharray={`${(healthScore / 100) * 213.6} 213.6`}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 1s ease" }} />
            </svg>
            <div style={{
              position: "absolute", inset: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "Inter", fontSize: 14, fontWeight: 700,
              color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : textPrimary,
            }}>
              {animatedHealth}%
            </div>
          </div>
        </div>
      </div>

      {/* ── Top Spending ────────────────────────────────── */}
      {topCategories.length > 0 && (
        <div className="px-5" style={{ marginTop: 18 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted }}>
              TOP SPENDING
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <PieChart size={11} color={textMuted} />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted }}>{monthName}</span>
            </div>
          </div>
          <div style={{ ...surface, borderRadius: 18, overflow: "hidden" }}>
            {topCategories.map(([cat, amount], i) => {
              const pct = monthExpenses > 0 ? Math.round((amount / monthExpenses) * 100) : 0;
              const color = CATEGORY_COLORS[cat] || "#6B7280";
              return (
                <div key={cat} style={{
                  padding: "14px 16px",
                  borderBottom: i < topCategories.length - 1
                    ? `1px solid ${isDay ? "rgba(139,105,20,0.08)" : "#1A1A1A"}`
                    : "none",
                }}>
                  <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
                      <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 600 }}>
                        {cat}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>{pct}%</span>
                      <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color }}>{fmtKES(amount)}</span>
                    </div>
                  </div>
                  <div style={{ height: 5, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, borderRadius: 99, background: color, opacity: 0.75 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── MALI AI Wealth Tip ──────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div style={{
          background: isDay
            ? "linear-gradient(145deg, #F0FFF0, #E8F5E8)"
            : "linear-gradient(145deg, #081A08, #0A1A0A)",
          border: `1px solid ${isDay ? "rgba(34,197,94,0.3)" : "rgba(34,197,94,0.2)"}`,
          borderRadius: 20, padding: 20,
          boxShadow: isDay ? "0 2px 16px rgba(34,197,94,0.08)" : "0 4px 24px rgba(34,197,94,0.05)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%",
              background: "rgba(34,197,94,0.15)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {tipLoading ? <Sparkles size={14} color="#22C55E" /> : <Lightbulb size={14} color="#22C55E" />}
            </div>
            <span style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#22C55E", fontWeight: 700 }}>
              {tipLoading ? "MALI AI THINKING..." : "MALI AI WEALTH TIP"}
            </span>
          </div>

          {tipLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[100, 85, 60].map((w) => (
                <div key={w} style={{
                  height: 10, width: `${w}%`,
                  background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
                  borderRadius: 6,
                }} />
              ))}
            </div>
          ) : (
            <p style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#1A3A1A" : "#FFFFFF", lineHeight: 1.7 }}>
              {displayTip}
            </p>
          )}

          <button onClick={() => navigate({ to: "/mali" })} style={{
            display: "flex", alignItems: "center", gap: 4, marginTop: 14,
            background: "none", border: "none", cursor: "pointer", padding: 0,
          }}>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: goldDim, fontWeight: 600 }}>
              Chat with MALI AI
            </span>
            <ChevronRight size={12} color={goldDim} />
          </button>
        </div>
      </div>

      {/* ── Recent Activity ─────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>
          RECENT ACTIVITY
        </p>
        {recentTxs.length === 0 ? (
          <div style={{
            ...surface, borderRadius: 18, padding: 28,
            display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
            borderStyle: "dashed",
          }}>
            <Activity size={32} color={gold} style={{ opacity: 0.3 }} strokeWidth={1.5} />
            <p style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, marginTop: 10 }}>
              No transactions yet
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, marginTop: 4 }}>
              Tap Add Transaction or M-Pesa Sync to get started
            </p>
          </div>
        ) : (
          <div style={{ ...surface, borderRadius: 18, overflow: "hidden" }}>
            {recentTxs.map((t, i) => {
              const isIncome = t.type === "income";
              const Icon = isIncome ? ArrowUpRight : ArrowDownLeft;
              const color = isIncome ? "#22C55E" : "#EF4444";
              return (
                <div key={t.id} className="flex items-center justify-between" style={{
                  padding: "14px 16px",
                  borderBottom: i < recentTxs.length - 1
                    ? `1px solid ${isDay ? "rgba(139,105,20,0.08)" : "#1A1A1A"}`
                    : "none",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
                      background: isIncome ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <Icon size={16} color={color} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{
                        fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 600,
                        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                      }}>
                        {t.description || t.category}
                      </p>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 2 }}>
                        {t.category} · {t.date}
                      </p>
                    </div>
                  </div>
                  <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color, flexShrink: 0, marginLeft: 8 }}>
                    {isIncome ? "+" : "-"}{fmtKES(Number(t.amount))}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RecordTransactionModal open={openRecord} onClose={() => setOpenRecord(false)} />
      <MpesaSyncModal open={openMpesa} onClose={() => setOpenMpesa(false)} />
      <GoalModal open={openGoal} onClose={() => setOpenGoal(false)} />
      <BottomNav />
    </div>
  );
}

void notify;