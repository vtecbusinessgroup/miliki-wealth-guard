import { useState, useEffect } from "react";
import {
  Sparkles, Trophy, TrendingUp, Scissors, Target,
  CreditCard, ChevronRight, Calculator, ArrowLeft,
  BarChart2, Zap, Shield, Brain, CheckCircle, Lock,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { useTransactions, useGoals } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTheme } from "@/hooks/useTheme";
import { useSubscription } from "@/hooks/useSubscription";
import { UpgradeModal } from "./modals/UpgradeModal";

const fmt = (n: number) => `KES ${Math.round(n).toLocaleString("en-US")}`;

// ─── Contextual screen pill — Projector tab ──────────────────────────────────
// "Angalia Mbele" = "Look ahead" — Swahili, forward-looking, wealth simulation
const PROJECTOR_PILL = {
  label: "ANGALIA MBELE", emoji: "🔭",
  accentColor: "#A884FF",
  pillBg: "rgba(15,10,30,0.90)", pillBorder: "rgba(168,132,255,0.50)",
  pillTextColor: "#C4A8FF", glowColor: "rgba(168,132,255,0.40)",
};

const GREETING_CSS = `
  @keyframes mg-char{from{opacity:0;transform:translateY(6px) scale(0.92);filter:blur(4px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}
  @keyframes mg-shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
  @keyframes mg-pulse-glow{0%,100%{opacity:0.5;transform:scaleX(0.85)}50%{opacity:1;transform:scaleX(1)}}
  @keyframes mg-pill-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}}
  @keyframes mg-sub-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
  @keyframes mg-emoji-bounce{0%,100%{transform:translateY(0) rotate(0deg)}30%{transform:translateY(-4px) rotate(-8deg)}60%{transform:translateY(-2px) rotate(5deg)}}
`;

function GreetingBlock({ title, subtitle, textPrimary, textMuted }: { title: string; subtitle?: string; textPrimary: string; textMuted: string }) {
  const [charsVisible, setCharsVisible] = useState(false);
  const pill = PROJECTOR_PILL;
  useEffect(() => { const t = setTimeout(() => setCharsVisible(true), 80); return () => clearTimeout(t); }, []);
  const chars = title.split("");
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <style>{GREETING_CSS}</style>

      {/* ── Contextual pill ── */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        background: pill.pillBg, border: `1.5px solid ${pill.pillBorder}`,
        borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingTop: 4, paddingBottom: 4,
        marginBottom: 8,
        animation: "mg-pill-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both",
        animationDelay: "0.05s",
        boxShadow: `0 2px 14px ${pill.glowColor}`,
      }}>
        <span style={{
          fontFamily: "Inter, sans-serif", fontSize: 9, fontWeight: 800,
          letterSpacing: 1.8, textTransform: "uppercase" as const,
          color: pill.pillTextColor, lineHeight: 1,
        }}>{pill.label}</span>
        <span style={{
          fontSize: 13, display: "inline-block", lineHeight: 1,
          animation: "mg-emoji-bounce 2.4s ease-in-out 0.6s infinite",
        }}>{pill.emoji}</span>
      </div>

      {/* ── Char-by-char title ── */}
      <div aria-label={title} style={{ display: "flex", flexWrap: "wrap" as const, gap: 0, lineHeight: 1, marginBottom: 6 }}>
        {chars.map((ch, i) => (
          <span key={i} style={{
            fontFamily: "'Georgia', 'Times New Roman', serif",
            fontSize: 30, fontWeight: 700, letterSpacing: -0.5,
            color: i === chars.length - 1 ? pill.accentColor : textPrimary,
            opacity: charsVisible ? 1 : 0,
            animation: charsVisible ? "mg-char 0.42s cubic-bezier(0.22,1,0.36,1) both" : undefined,
            animationDelay: charsVisible ? `${0.14 + i * 0.046}s` : undefined,
          }}>
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>

      {/* ── Shimmer underline ── */}
      <div style={{
        height: 2, borderRadius: 2,
        background: `linear-gradient(90deg, ${pill.glowColor}, ${pill.accentColor}, ${pill.glowColor})`,
        backgroundSize: "200% auto",
        animation: "mg-shimmer 2.5s linear infinite, mg-pulse-glow 3s ease-in-out infinite",
        marginBottom: subtitle ? 7 : 0, maxWidth: 80,
      }} />

      {subtitle && (
        <p style={{
          fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 500,
          color: textMuted, lineHeight: 1.55,
          animation: "mg-sub-in 0.5s ease both", animationDelay: "0.6s",
        }}>{subtitle}</p>
      )}
    </div>
  );
}
// ────────────────────────────────────────────────────────────────────────────

const PERIODS = [
  { label: "1 yr", years: 1 },
  { label: "3 yrs", years: 3 },
  { label: "5 yrs", years: 5 },
  { label: "10 yrs", years: 10 },
];

function compound(pmt: number, annualRate: number, years: number, pv: number) {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return pmt * n + pv;
  return pmt * ((Math.pow(1 + r, n) - 1) / r) + pv * Math.pow(1 + r, n);
}

function monthsToTarget(pmt: number, annualRate: number, pv: number, target: number) {
  if (pmt <= 0 && pv >= target) return 0;
  if (pmt <= 0) return null;
  const r = annualRate / 100 / 12;
  let months = 0;
  let balance = pv;
  while (months < 1200) {
    balance = balance * (1 + r) + pmt;
    months++;
    if (balance >= target) return months;
  }
  return null;
}

function yearsToMillion(pmt: number, annualRate: number, pv: number) {
  const m = monthsToTarget(pmt, annualRate, pv, 1_000_000);
  if (m === null) return null;
  return { years: Math.floor(m / 12), months: m % 12 };
}

type Tool = "landing" | "analyzer" | "whatif" | "goalpath" | "debt" | "compound";

const EXPENSE_CATS = [
  "Food", "Transport", "Rent", "Utilities",
  "Entertainment", "Health", "Education", "Shopping", "Other",
];

// ── ToolHeader — module-level to avoid SSR nested-component issues ──
function ToolHeader({ title, subtitle, onBack, accentColor = "#D4AF37", isDay, textMuted }: {
  title: string; subtitle: string; onBack: () => void;
  accentColor?: string; isDay: boolean; textMuted: string;
}) {
  return (
    <div style={{ marginBottom: 18 }}>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", cursor: "pointer", padding: "4px 0", marginBottom: 16 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: isDay ? "#E8E0D0" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "#2A2A2A"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <ArrowLeft size={15} color={textMuted} />
        </div>
        <span style={{ fontFamily: "Inter", fontSize: 12, color: textMuted }}>All Tools</span>
      </button>
      <div style={{ background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)", border: `1px solid ${accentColor}55`, borderRadius: 20, padding: 20, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: `linear-gradient(90deg, transparent, ${accentColor}80, transparent)` }} />
        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: `${accentColor}99` }}>WEALTH PROJECTOR</p>
        <p style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: accentColor, marginTop: 4 }}>{title}</p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 6, lineHeight: 1.5 }}>{subtitle}</p>
      </div>
    </div>
  );
}

export function ProjectorScreen() {
  useRequireAuth();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  // ── Modified Hooks: Pulling isLoading to manage skeletons ────────
  const { data: transactions = [], isLoading: isTxLoading } = useTransactions(200);
  const { data: goals = [], isLoading: isGoalsLoading } = useGoals();
  const [activeTool, setActiveTool] = useState<Tool>("landing");

  // ── Subscription gating ───────────────────────────────────────
  const sub = useSubscription();
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean }>({ open: false });

  // maxYears: how far ahead the user can project
  // starter=1, wealth_builder=5, financial_free/trial=10
  const maxYears: number =
    sub.effectivePlan === "financial_free" || sub.effectivePlan === "trial" ? 10
    : sub.effectivePlan === "wealth_builder" ? 5
    : 1;

  // Label for the Snapshot "PROJECTION" metric
  const projectionLabel = maxYears === 10 ? "10 Yrs" : maxYears === 5 ? "5 Yrs" : "1 Yr";

  // Helper: open upgrade modal
  const handleLockedPeriod = () => setUpgradeModal({ open: true });

  // input styles — theme-aware
  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: isDay ? "#FFFFFF" : "#1A1A1A",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.25)" : "rgba(212,175,55,0.2)"}`,
    borderRadius: 12,
    padding: "13px 14px",
    color: theme.textPrimary,
    fontFamily: "Inter",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: "Inter",
    fontSize: 12,
    color: theme.textMuted,
    marginBottom: 6,
    display: "block",
  };

  // ── Compound state ────────────────────────────────────────
  const [monthly, setMonthly] = useState("5000");
  const [rate, setRate] = useState("12");
  const [years, setYears] = useState(5);
  const [starting, setStarting] = useState("0");
  const [compoundResult, setCompoundResult] = useState<{
    fv: number; totalSaved: number; interest: number;
    growthPct: number; monthly: number; rate: number;
    years: number; isDemo: boolean;
  }>(() => {
    const pmt = 5000; const r = 12; const yr = 5; const pv = 0;
    const fv = compound(pmt, r, yr, pv);
    const totalSaved = pmt * yr * 12 + pv;
    const interest = fv - totalSaved;
    return { fv, totalSaved, interest, growthPct: (interest / Math.max(totalSaved, 1)) * 100, monthly: pmt, rate: r, years: yr, isDemo: true };
  });

  const [whatifCat, setWhatifCat] = useState("Food");
  const [whatifCut, setWhatifCut] = useState("2000");
  const [whatifYears, setWhatifYears] = useState(5);
  const [whatifRate, setWhatifRate] = useState("12");
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [goalRate, setGoalRate] = useState("12");
  const [debtAmount, setDebtAmount] = useState("");
  const [debtRate, setDebtRate] = useState("24");
  const [debtMonthly, setDebtMonthly] = useState("");

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // ── Safe year clamps — must come AFTER useState declarations for years/whatifYears ──
  const safeYears = Math.min(years, maxYears);
  const safeWhatifYears = Math.min(whatifYears, maxYears);
  const monthTxs = transactions.filter((t) => t.date?.startsWith(currentMonth));
  const monthIncome = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpenses = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const monthlySavings = monthIncome - monthExpenses;
  const savingsRate = monthIncome > 0 ? Math.round((monthlySavings / monthIncome) * 100) : 0;
  const recommended = Math.round(monthIncome * 0.2);
  const savingsGap = recommended - Math.max(0, monthlySavings);

  const spendByCat = monthTxs.filter((t) => t.type === "expense").reduce((acc: Record<string, number>, t) => {
    const cat = t.category || "Other";
    acc[cat] = (acc[cat] || 0) + Number(t.amount);
    return acc;
  }, {});

  const calculateCompound = () => {
    const pmt = parseFloat(monthly) || 0;
    const r = parseFloat(rate) || 0;
    const pv = parseFloat(starting) || 0;
    const fv = compound(pmt, r, safeYears, pv);
    const totalSaved = pmt * safeYears * 12 + pv;
    const interest = fv - totalSaved;
    setCompoundResult({ fv, totalSaved, interest, growthPct: totalSaved > 0 ? (interest / totalSaved) * 100 : 0, monthly: pmt, rate: r, years: safeYears, isDemo: false });
  };

  const barHeights = (() => {
    const finalFv = compound(compoundResult.monthly, compoundResult.rate, compoundResult.years, 0);
    return Array.from({ length: 5 }, (_, i) => {
      const yr = ((i + 1) / 5) * compoundResult.years;
      const fv = compound(compoundResult.monthly, compoundResult.rate, yr, 0);
      return finalFv > 0 ? (fv / finalFv) * 100 : 0;
    });
  })();

  const milestone = yearsToMillion(compoundResult.monthly, compoundResult.rate, 0);
  const cutAmount = parseFloat(whatifCut) || 0;
  const whatifFv = compound(cutAmount, parseFloat(whatifRate) || 12, safeWhatifYears, 0);
  const currentCatSpend = spendByCat[whatifCat] || 0;
  const selectedGoal = goals.find((g) => g.id === selectedGoalId);
  const goalRemaining = selectedGoal ? Math.max(0, Number(selectedGoal.target_amount) - Number(selectedGoal.saved_amount)) : 0;
  const goalMonthsLeft = selectedGoal?.target_date
    ? Math.max(1, Math.round((new Date(selectedGoal.target_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30)))
    : 12;
  const goalMonthlyNeeded = goalMonthsLeft > 0 ? Math.ceil(goalRemaining / goalMonthsLeft) : 0;
  const goalWithInterest = selectedGoal
    ? monthsToTarget(goalMonthlyNeeded, parseFloat(goalRate) || 0, Number(selectedGoal.saved_amount), Number(selectedGoal.target_amount))
    : null;
  const debt = parseFloat(debtAmount) || 0;
  const dRate = parseFloat(debtRate) || 0;
  const dMonthly = parseFloat(debtMonthly) || 0;
  const debtMonths = dMonthly > 0 && debt > 0
    ? monthsToTarget(dMonthly, 0, 0, debt + (debt * dRate / 100 / 12)) : null;
  const totalInterestPaid = dMonthly > 0 && debt > 0 && debtMonths
    ? Math.max(0, dMonthly * debtMonths - debt) : 0;

  const goBack = () => setActiveTool("landing");

  // Shimmer generator helper for tool insights
  const getInsightLoader = (color: string) => <span style={{ display: "inline-block", width: 120, height: 10, borderRadius: 3, background: `${color}33`, animation: "mg-pulse-glow 1.5s ease-in-out infinite", verticalAlign: "middle" }} />;

  const TOOLS = [
    { key: "analyzer" as Tool, icon: TrendingUp, label: "Savings Analyzer", desc: "See your savings rate vs the 20% rule and close the gap.", color: "#22C55E", bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.2)", insight: isTxLoading ? getInsightLoader("#22C55E") : monthIncome > 0 ? `Your savings rate is ${savingsRate}% this month` : "Add income to see your savings rate", insightColor: savingsRate >= 20 ? "#22C55E" : "#F59E0B" },
    { key: "whatif" as Tool, icon: Scissors, label: "What-If Modeler", desc: "Cut one expense. See how much wealth it creates over time.", color: "#D4AF37", bg: "rgba(212,175,55,0.08)", border: "rgba(212,175,55,0.2)", insight: isTxLoading ? getInsightLoader("#D4AF37") : maxYears < 5 ? "Unlock 5 & 10-year simulations with Wealth Builder+" : currentCatSpend > 0 ? `You spent ${fmt(currentCatSpend)} on ${whatifCat} this month` : "Model spending cuts to grow wealth faster", insightColor: maxYears < 5 ? "#F59E0B" : "#D4AF37" },
    { key: "goalpath" as Tool, icon: Target, label: "Goal Path Calculator", desc: "Pick a goal. Get the exact monthly savings plan to hit it on time.", color: "#A884FF", bg: "rgba(168,132,255,0.08)", border: "rgba(168,132,255,0.2)", insight: isGoalsLoading ? getInsightLoader("#A884FF") : goals.length > 0 ? `You have ${goals.filter((g) => g.status === "active").length} active goal${goals.filter((g) => g.status === "active").length !== 1 ? "s" : ""}` : "Create a goal to plan your path", insightColor: "#A884FF" },
    { key: "debt" as Tool, icon: CreditCard, label: "Debt Payoff Planner", desc: "Enter your debt. See the fastest, cheapest way to clear it.", color: "#EF4444", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)", insight: "M-Shwari, Fuliza, bank loans, credit cards", insightColor: "#EF4444" },
    { key: "compound" as Tool, icon: Calculator, label: "Compound Calculator", desc: "Set your monthly savings and see how wealth compounds over years.", color: "#F59E0B", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)", insight: "KES 5,000/month at 12% = KES 408,000 in 5 years", insightColor: "#F59E0B" },
  ];

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      {/* Header */}
      <div className="px-5 pt-2">
        <GreetingBlock
          title="Wealth Projector"
          subtitle="Plan, simulate and grow your wealth."
          textPrimary={theme.textPrimary}
          textMuted={theme.textMuted}
        />
      </div>

      {/* ── LANDING ── */}
      {activeTool === "landing" && (
        <div className="px-5" style={{ marginTop: 20 }}>
          {/* ── Snapshot card — premium 4-column grid ── */}
          <div style={{
            background: "radial-gradient(ellipse at top left, #2A2500 0%, #0D0C00 70%)",
            border: "1px solid rgba(212,175,55,0.35)",
            borderRadius: 20,
            padding: 20,
            marginBottom: 24,
            position: "relative",
            overflow: "hidden",
            boxShadow: "inset 0 1px 0 rgba(212,175,55,0.25), 0 8px 32px rgba(0,0,0,0.6)",
          }}>
            <style>{`@keyframes snap-shimmer{0%{transform:translateX(-130%) skewX(-12deg)}100%{transform:translateX(230%) skewX(-12deg)}}`}</style>
            {/* Shimmer strip */}
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              <div style={{ position: "absolute", top: 0, bottom: 0, width: "30%", background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.05), transparent)", animation: "snap-shimmer 5s ease-in-out infinite" }} />
            </div>
            {/* Top edge bevel */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)" }} />

            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, position: "relative", zIndex: 1 }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Brain size={16} color="#D4AF37" />
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 2 }}>YOUR SNAPSHOT</p>
            </div>

            {/* 4-metric grid container */}
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8,
              background: "rgba(0,0,0,0.4)", borderRadius: 14, padding: 12,
              position: "relative", zIndex: 1,
            }}>
              {/* SAVINGS RATE */}
              <div style={{ background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: "12px 8px", borderLeft: "2px solid #22C55E" }}>
                <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Savings Rate</p>
                {isTxLoading ? (
                   <div style={{ width: 40, height: 16, borderRadius: 4, background: "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                ) : (
                   <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: savingsRate >= 20 ? "#22C55E" : "#F59E0B", lineHeight: 1.2 }}>
                     {monthIncome > 0 ? `${savingsRate}%` : "—"}
                   </p>
                )}
              </div>

              {/* MONTHLY SAVED */}
              <div style={{ background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: "12px 8px", borderLeft: "2px solid #D4AF37" }}>
                <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Monthly Saved</p>
                {isTxLoading ? (
                   <div style={{ width: 50, height: 16, borderRadius: 4, background: "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                ) : (
                   <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#D4AF37", lineHeight: 1.2 }}>
                     {monthIncome > 0 ? (monthlySavings > 0 ? `${Math.round(monthlySavings / 1000)}K` : "—") : "—"}
                   </p>
                )}
              </div>

              {/* ACTIVE GOALS */}
              <div style={{ background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: "12px 8px", borderLeft: "2px solid #A884FF" }}>
                <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Active Goals</p>
                {isGoalsLoading ? (
                   <div style={{ width: 30, height: 16, borderRadius: 4, background: "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                ) : (
                   <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#A884FF", lineHeight: 1.2 }}>
                     {goals.filter((g) => g.status === "active").length}
                   </p>
                )}
              </div>

              {/* PROJECTION — plan-locked horizon */}
              <div style={{ background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: "12px 8px", borderLeft: "2px solid #F59E0B" }}>
                <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Projection</p>
                <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#F59E0B", lineHeight: 1.2 }}>
                  {projectionLabel}
                </p>
              </div>
            </div>
          </div>

          <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: theme.textMuted, marginBottom: 14 }}>FINANCIAL TOOLS</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {TOOLS.map(({ key, icon: Icon, label, desc, color, bg, border, insight, insightColor }) => (
              <button key={key} onClick={() => setActiveTool(key)} style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${border}`, borderRadius: 18, padding: 18, display: "flex", alignItems: "center", gap: 16, cursor: "pointer", textAlign: "left" }}>
                <div style={{ width: 46, height: 46, borderRadius: 14, background: bg, border: `1px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icon size={20} color={color} strokeWidth={1.75} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: "Inter", fontSize: 14, color: theme.textPrimary, fontWeight: 700, marginBottom: 3 }}>{label}</p>
                  <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, lineHeight: 1.5 }}>{desc}</p>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 8, background: `${insightColor}12`, border: `1px solid ${insightColor}30`, borderRadius: 999, padding: "3px 10px" }}>
                    <Zap size={9} color={insightColor} />
                    <span style={{ fontFamily: "Inter", fontSize: 10, color: insightColor, fontWeight: 500 }}>{insight}</span>
                  </div>
                </div>
                <ChevronRight size={16} color={isDay ? "#C0A870" : "#444"} style={{ flexShrink: 0 }} />
              </button>
            ))}
          </div>

          <div style={{ marginTop: 24, background: isDay ? "#F0E8D0" : "#0A0A0A", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "#1A1A1A"}`, borderRadius: 14, padding: 16, display: "flex", alignItems: "flex-start", gap: 12 }}>
            <Shield size={16} color={isDay ? "#B09040" : "#555"} style={{ flexShrink: 0 }} />
            <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, lineHeight: 1.6 }}>
              All projections are estimates based on your inputs. MILIKI does not provide regulated financial advice. Consult a licensed advisor for investment decisions.
            </p>
          </div>
        </div>
      )}

      {/* ── TOOL 1: SAVINGS ANALYZER ── */}
      {activeTool === "analyzer" && (
        <div className="px-5" style={{ marginTop: 18 }}>
          <ToolHeader title="Savings Rate Analyzer" subtitle="Your live savings rate vs the 20% rule — and what the gap costs you." onBack={goBack} accentColor="#22C55E" isDay={isDay} textMuted={theme.textMuted} />
          <div style={{ background: "linear-gradient(145deg, #071A07, #0A1A0A)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 20, padding: 22, marginBottom: 14 }}>
            <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(34,197,94,0.6)" }}>THIS MONTH</p>
            <p style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: "#22C55E", marginTop: 2, marginBottom: 16 }}>Savings Rate Analysis</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              {[
                { label: "YOUR RATE", value: `${savingsRate}%`, color: savingsRate >= 20 ? "#22C55E" : savingsRate >= 10 ? "#F59E0B" : "#EF4444", isLoading: isTxLoading },
                { label: "RECOMMENDED", value: "20%", color: "#D4AF37", isLoading: false },
                { label: "YOU SAVE", value: fmt(Math.max(0, monthlySavings)), color: "#22C55E", isLoading: isTxLoading },
                { label: "TARGET SAVE", value: fmt(recommended), color: "#D4AF37", isLoading: isTxLoading },
              ].map((item) => (
                <div key={item.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "12px 10px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>{item.label}</p>
                  {item.isLoading ? (
                     <div style={{ width: 60, height: 18, borderRadius: 4, background: "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                  ) : (
                     <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: item.color }}>{item.value}</p>
                  )}
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>Savings rate</span>
                <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: savingsRate >= 20 ? "#22C55E" : "#F59E0B" }}>
                  {isTxLoading ? <div style={{ display: "inline-block", width: 40, height: 10, borderRadius: 2, background: "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : `${savingsRate}% / 20% goal`}
                </span>
              </div>
              <div style={{ height: 8, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", position: "relative" }}>
                <div style={{ height: "100%", width: `${Math.min(100, savingsRate)}%`, background: savingsRate >= 20 ? "linear-gradient(90deg, #22C55E, #16A34A)" : "linear-gradient(90deg, #F59E0B, #D97706)", borderRadius: 99 }} />
                <div style={{ position: "absolute", top: 0, bottom: 0, left: "20%", width: 2, background: "rgba(212,175,55,0.8)" }} />
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", marginTop: 4 }}>Gold line = 20% recommended savings rate</p>
            </div>
          </div>
          {savingsGap > 0 && monthIncome > 0 && (
            <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: "1px solid rgba(245,158,11,0.25)", borderRadius: 16, padding: 16, marginBottom: 14 }}>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textPrimary, fontWeight: 600, marginBottom: 6 }}>Savings Gap: <span style={{ color: "#F59E0B" }}>{isTxLoading ? <span style={{ display: "inline-block", width: 40, height: 10, borderRadius: 2, background: "rgba(245,158,11,0.3)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : `${fmt(savingsGap)}/month`}</span></p>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>To reach 20% on {isTxLoading ? "your" : fmt(monthIncome)} income, save an additional {isTxLoading ? "..." : fmt(savingsGap)}/month.</p>
              <div style={{ marginTop: 12 }}>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginBottom: 8 }}>Invested at 12% annually, that extra {isTxLoading ? "..." : fmt(savingsGap)}/month becomes:</p>
                {[1, 3, 5].map((yr) => (
                  <div key={yr} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted }}>{yr} year{yr > 1 ? "s" : ""}</span>
                    <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>
                       {isTxLoading ? <span style={{ display: "inline-block", width: 60, height: 12, borderRadius: 2, background: "rgba(212,175,55,0.3)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : fmt(compound(savingsGap, 12, yr, 0))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {savingsRate >= 20 && !isTxLoading && (
            <div style={{ background: "#0A1A0A", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 16, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <Trophy size={16} color="#22C55E" />
                <span style={{ fontFamily: "Inter", fontSize: 12, color: "#22C55E", fontWeight: 700 }}>Excellent savings discipline</span>
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6 }}>You are saving {savingsRate}% of your income — above the recommended 20%. Keep this discipline and your wealth will compound significantly over time.</p>
            </div>
          )}
          {monthIncome === 0 && !isTxLoading && (
            <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px dashed ${theme.surfaceBorder}`, borderRadius: 16, padding: 20, textAlign: "center" }}>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary }}>No income recorded this month</p>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, marginTop: 4 }}>Add your income to see your savings rate analysis.</p>
            </div>
          )}
        </div>
      )}

      {/* ── TOOL 2: WHAT-IF ── */}
      {activeTool === "whatif" && (
        <div className="px-5" style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <ToolHeader title="What-If Modeler" subtitle="Reduce one spending category. See how much wealth it builds over time." onBack={goBack} accentColor="#D4AF37" isDay={isDay} textMuted={theme.textMuted} />
          <div>
            <label style={labelStyle}>Category to cut</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {EXPENSE_CATS.map((c) => (
                <button key={c} onClick={() => setWhatifCat(c)} style={{ background: whatifCat === c ? "rgba(212,175,55,0.15)" : isDay ? "#F0E8D8" : "#1A1A1A", border: whatifCat === c ? "1px solid rgba(212,175,55,0.4)" : `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "#2A2A2A"}`, borderRadius: 999, padding: "6px 14px", fontFamily: "Inter", fontSize: 12, color: whatifCat === c ? "#D4AF37" : theme.textMuted, fontWeight: whatifCat === c ? 700 : 400, cursor: "pointer" }}>{c}</button>
              ))}
            </div>
            {currentCatSpend > 0 && !isTxLoading && <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 8 }}>You currently spend <span style={{ color: "#EF4444", fontWeight: 700 }}>{fmt(currentCatSpend)}</span> on {whatifCat} this month.</p>}
            {isTxLoading && <div style={{ width: 140, height: 10, borderRadius: 2, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite", marginTop: 8 }} />}
          </div>
          <div>
            <label style={labelStyle}>Monthly reduction amount (KES)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 600 }}>KES</span>
              <input type="number" value={whatifCut} onChange={(e) => setWhatifCut(e.target.value)} style={{ ...inputStyle, paddingLeft: 52 }} inputMode="numeric" />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Invested at annual return (%)</label>
            <div style={{ position: "relative" }}>
              <input type="number" value={whatifRate} onChange={(e) => setWhatifRate(e.target.value)} style={{ ...inputStyle, paddingRight: 36 }} inputMode="decimal" />
              <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Over how many years</label>
            <div style={{ display: "flex", gap: 8 }}>
              {PERIODS.map((p) => {
                const isLocked  = p.years > maxYears;
                const isActive  = safeWhatifYears === p.years && !isLocked;
                return (
                  <button
                    key={p.label}
                    onClick={() => {
                      if (isLocked) { handleLockedPeriod(); return; }
                      setWhatifYears(p.years);
                    }}
                    style={{
                      flex: 1, position: "relative" as const,
                      background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : isDay ? "#F0E8D8" : "#1A1A1A",
                      border: isActive ? "1px solid transparent" : `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "#2A2A2A"}`,
                      color: isActive ? "#0A0A0A" : theme.textMuted,
                      borderRadius: 999, padding: "10px 0",
                      fontFamily: "Inter", fontSize: 12, fontWeight: isActive ? 700 : 500,
                      cursor: isLocked ? "pointer" : "pointer",
                      opacity: isLocked ? 0.4 : 1,
                      filter: isLocked ? "grayscale(1)" : "none",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 3,
                    }}
                  >
                    {isLocked && <Lock size={9} color={theme.textMuted} />}
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
          {cutAmount > 0 && (
            <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 18, padding: 20 }}>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#22C55E", marginBottom: 12 }}>SCENARIO RESULT</p>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textMuted, marginBottom: 6 }}>Cutting <span style={{ color: theme.textPrimary, fontWeight: 600 }}>{fmt(cutAmount)}</span> from {whatifCat} monthly and investing at {whatifRate}% for {safeWhatifYears} year{safeWhatifYears > 1 ? "s" : ""}:</p>
              <p className="font-display" style={{ fontSize: 32, fontWeight: 700, color: "#22C55E", marginBottom: 16 }}>{fmt(whatifFv)}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[
                  { label: "TOTAL INVESTED", value: fmt(cutAmount * safeWhatifYears * 12) },
                  { label: "INTEREST EARNED", value: fmt(Math.max(0, whatifFv - cutAmount * safeWhatifYears * 12)) },
                ].map((item) => (
                  <div key={item.label} style={{ background: isDay ? "#F5F0E8" : "#1A1A1A", borderRadius: 10, padding: "10px 12px" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 1.5, color: theme.textMuted, marginBottom: 4 }}>{item.label}</p>
                    <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary }}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TOOL 3: GOAL PATH ── */}
      {activeTool === "goalpath" && (
        <div className="px-5" style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <ToolHeader title="Goal Path Calculator" subtitle="Select a goal and get the exact monthly savings plan to hit it on time." onBack={goBack} accentColor="#A884FF" isDay={isDay} textMuted={theme.textMuted} />
          
          {isGoalsLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[1, 2].map(i => (
                <div key={i} style={{ background: isDay ? "#F5F0E8" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.12)" : "#2A2A2A"}`, borderRadius: 14, padding: "14px 16px", marginBottom: 4 }}>
                   <div style={{ width: 100, height: 14, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite", marginBottom: 6 }} />
                   <div style={{ width: 160, height: 10, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.05)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                </div>
              ))}
            </div>
          ) : goals.length === 0 ? (
            <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px dashed ${theme.surfaceBorder}`, borderRadius: 16, padding: 24, textAlign: "center" }}>
              <Target size={28} color="#D4AF37" style={{ opacity: 0.3, margin: "0 auto 10px" }} />
              <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary }}>No goals found</p>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, marginTop: 4 }}>Create a savings goal from the Goals tab first.</p>
            </div>
          ) : (
            <>
              <div>
                <label style={labelStyle}>Select a goal</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {goals.filter((g) => g.status === "active").map((g) => {
                    const pct = g.target_amount > 0 ? Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100) : 0;
                    return (
                      <button key={g.id} onClick={() => setSelectedGoalId(g.id)} style={{ background: selectedGoalId === g.id ? "rgba(168,132,255,0.1)" : isDay ? "#F5F0E8" : "#1A1A1A", border: selectedGoalId === g.id ? "1px solid rgba(168,132,255,0.4)" : `1px solid ${isDay ? "rgba(139,105,20,0.12)" : "#2A2A2A"}`, borderRadius: 14, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
                        <div style={{ textAlign: "left" }}>
                          <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, fontWeight: 600 }}>{g.name}</p>
                          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 2 }}>{fmt(Number(g.saved_amount))} of {fmt(Number(g.target_amount))} · {pct}%</p>
                        </div>
                        <ChevronRight size={16} color={selectedGoalId === g.id ? "#A884FF" : "#444"} />
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedGoal && (
                <>
                  <div>
                    <label style={labelStyle}>Expected annual return on savings (%)</label>
                    <div style={{ position: "relative" }}>
                      <input type="number" value={goalRate} onChange={(e) => setGoalRate(e.target.value)} style={{ ...inputStyle, paddingRight: 36 }} inputMode="decimal" />
                      <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
                    </div>
                  </div>
                  <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: "1px solid rgba(168,132,255,0.2)", borderRadius: 18, padding: 20 }}>
                    <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#A884FF", marginBottom: 14 }}>GOAL PLAN</p>
                    {[
                      { label: "Goal", value: selectedGoal.name },
                      { label: "Remaining", value: fmt(goalRemaining) },
                      { label: "Time left", value: selectedGoal.target_date ? `${goalMonthsLeft} months` : "No deadline set" },
                      { label: "Save monthly", value: fmt(goalMonthlyNeeded), highlight: true },
                    ].map((row) => (
                      <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "#1A1A1A"}` }}>
                        <span style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted }}>{row.label}</span>
                        <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: (row as any).highlight ? "#A884FF" : theme.textPrimary }}>{row.value}</span>
                      </div>
                    ))}
                    <div style={{ background: "rgba(168,132,255,0.06)", border: "1px solid rgba(168,132,255,0.12)", borderRadius: 10, padding: "10px 14px", marginTop: 4 }}>
                      <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>At {goalRate}% return, saving {fmt(goalMonthlyNeeded)}/month gets you to <span style={{ color: "#A884FF", fontWeight: 700 }}>{selectedGoal.name}</span> in <span style={{ color: theme.textPrimary, fontWeight: 700 }}>{goalWithInterest !== null ? `${goalWithInterest} months` : "your target timeframe"}</span>.</p>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* ── TOOL 4: DEBT PAYOFF ── */}
      {activeTool === "debt" && (
        <div className="px-5" style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <ToolHeader title="Debt Payoff Planner" subtitle="Enter your debt. See the fastest, cheapest path to financial freedom." onBack={goBack} accentColor="#EF4444" isDay={isDay} textMuted={theme.textMuted} />
          <div>
            <label style={labelStyle}>Total debt amount (KES)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#EF4444", fontFamily: "Inter", fontSize: 12, fontWeight: 600 }}>KES</span>
              <input type="number" value={debtAmount} onChange={(e) => setDebtAmount(e.target.value)} placeholder="e.g. 50,000" style={{ ...inputStyle, paddingLeft: 52 }} inputMode="numeric" />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Annual interest rate (%)</label>
            <div style={{ position: "relative" }}>
              <input type="number" value={debtRate} onChange={(e) => setDebtRate(e.target.value)} placeholder="e.g. 24" style={{ ...inputStyle, paddingRight: 36 }} inputMode="decimal" />
              <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
            </div>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 6 }}>Typical M-Shwari: 7.5% · Bank loan: 13–18% · Credit card: 24–36%</p>
          </div>
          <div>
            <label style={labelStyle}>Monthly payment (KES)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 600 }}>KES</span>
              <input type="number" value={debtMonthly} onChange={(e) => setDebtMonthly(e.target.value)} placeholder="e.g. 5,000" style={{ ...inputStyle, paddingLeft: 52 }} inputMode="numeric" />
            </div>
          </div>
          {debt > 0 && dMonthly > 0 && (
            <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 18, padding: 20 }}>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#EF4444", marginBottom: 14 }}>PAYOFF PROJECTION</p>
              {debtMonths !== null ? (
                <>
                  {[
                    { label: "Debt free in", value: `${Math.floor(debtMonths / 12)}yr ${debtMonths % 12}mo`, color: "#22C55E" },
                    { label: "Total payments", value: fmt(dMonthly * debtMonths), color: theme.textPrimary },
                    { label: "Interest paid", value: fmt(totalInterestPaid), color: "#EF4444" },
                    { label: "Monthly payment", value: fmt(dMonthly), color: "#D4AF37" },
                  ].map((row) => (
                    <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "#1A1A1A"}` }}>
                      <span style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted }}>{row.label}</span>
                      <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: row.color }}>{row.value}</span>
                    </div>
                  ))}
                  <div style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.15)", borderRadius: 10, padding: "10px 14px", marginTop: 4 }}>
                    <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>After clearing this debt, redirect {fmt(dMonthly)}/month to investments. At 12% annual return, that becomes <span style={{ color: "#22C55E", fontWeight: 700 }}>{fmt(compound(dMonthly, 12, 5, 0))}</span> in 5 years.</p>
                  </div>
                </>
              ) : (
                <p style={{ fontFamily: "Inter", fontSize: 13, color: "#EF4444" }}>Monthly payment is too low to cover interest. Increase your payment amount.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── TOOL 5: COMPOUND ── */}
      {activeTool === "compound" && (
        <div className="px-5" style={{ marginTop: 18 }}>
          <ToolHeader title="Compound Calculator" subtitle="See how consistent saving builds extraordinary wealth over time." onBack={goBack} accentColor="#F59E0B" isDay={isDay} textMuted={theme.textMuted} />
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={labelStyle}>Monthly Savings (KES)</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 600 }}>KES</span>
                <input type="number" value={monthly} onChange={(e) => setMonthly(e.target.value)} style={{ ...inputStyle, paddingLeft: 52 }} inputMode="numeric" />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Expected Annual Return (%)</label>
              <div style={{ position: "relative" }}>
                <input type="number" value={rate} onChange={(e) => setRate(e.target.value)} style={{ ...inputStyle, paddingRight: 36 }} inputMode="decimal" />
                <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
              </div>
            </div>
            <div>
              <label style={labelStyle}>Investment Period</label>
              <div style={{ display: "flex", gap: 8 }}>
                {PERIODS.map((p) => {
                  const isLocked = p.years > maxYears;
                  const isActive = safeYears === p.years && !isLocked;
                  return (
                    <button
                      key={p.label}
                      onClick={() => {
                        if (isLocked) { handleLockedPeriod(); return; }
                        setYears(p.years);
                      }}
                      style={{
                        flex: 1, position: "relative" as const,
                        background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : isDay ? "#F0E8D8" : "#1A1A1A",
                        border: isActive ? "1px solid transparent" : `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "#2A2A2A"}`,
                        color: isActive ? "#0A0A0A" : theme.textMuted,
                        borderRadius: 999, padding: "10px 0",
                        fontFamily: "Inter", fontSize: 12, fontWeight: isActive ? 700 : 500,
                        cursor: "pointer",
                        opacity: isLocked ? 0.4 : 1,
                        filter: isLocked ? "grayscale(1)" : "none",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 3,
                      }}
                    >
                      {isLocked && <Lock size={9} color={theme.textMuted} />}
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label style={labelStyle}>Starting Amount (KES) — Optional</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 600 }}>KES</span>
                <input type="number" value={starting} onChange={(e) => setStarting(e.target.value)} style={{ ...inputStyle, paddingLeft: 52 }} inputMode="numeric" />
              </div>
            </div>
            <button onClick={calculateCompound} style={{ height: 50, background: "linear-gradient(135deg, #D4AF37, #A8860C)", color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 15, borderRadius: 12, width: "100%", border: "none", cursor: "pointer" }}>
              Calculate My Wealth
            </button>
            <div style={{ background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(212,175,55,0.3)" : "rgba(212,175,55,0.25)"}`, borderRadius: 20, padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 2 }}>PROJECTION RESULT</span>
                {compoundResult.isDemo && <span style={{ background: "rgba(34,197,94,0.15)", color: "#22C55E", fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>DEMO</span>}
              </div>
              <p className="font-display" style={{ fontSize: 34, fontWeight: 700, color: "#D4AF37", lineHeight: 1.1 }}>{fmt(compoundResult.fv)}</p>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6, marginTop: 8 }}>Based on {fmt(compoundResult.monthly)}/month at {compoundResult.rate}% over {compoundResult.years} years.</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 16 }}>
                {[
                  { label: "TOTAL SAVED", value: fmt(compoundResult.totalSaved) },
                  { label: "INTEREST", value: fmt(compoundResult.interest) },
                  { label: "GROWTH", value: `${Math.round(compoundResult.growthPct)}%` },
                ].map((p) => (
                  <div key={p.label} style={{ background: isDay ? "#F5F0E8" : "#1A1A1A", borderRadius: 10, padding: "10px 8px" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 8, color: theme.textMuted, letterSpacing: 1.5, marginBottom: 4 }}>{p.label}</p>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: theme.textPrimary }}>{p.value}</p>
                  </div>
                ))}
              </div>
              <div style={{ height: 1, background: "rgba(212,175,55,0.1)", margin: "18px 0 14px" }} />
              <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>Year-by-Year Growth</p>
              <div style={{ display: "flex", alignItems: "flex-end", height: 80, gap: 8 }}>
                {barHeights.map((h, i) => (
                  <div key={i} style={{ flex: 1, height: "100%", display: "flex", alignItems: "flex-end" }}>
                    <div style={{ width: "100%", height: `${Math.max(h, 6)}%`, background: "linear-gradient(180deg, #D4AF37, #A8860C)", borderRadius: "4px 4px 0 0" }} />
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {[1, 2, 3, 4, 5].map((y) => (
                  <div key={y} style={{ flex: 1, textAlign: "center", fontFamily: "Inter", fontSize: 10, color: theme.textMuted }}>Y{y}</div>
                ))}
              </div>
            </div>
            {milestone && (
              <div style={{ background: "#0A1A0A", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 16, padding: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <Trophy size={16} color="#22C55E" />
                  <span style={{ fontFamily: "Inter", fontSize: 10, color: "#22C55E", letterSpacing: 2 }}>WEALTH MILESTONE</span>
                </div>
                <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", lineHeight: 1.6 }}>At this rate, you reach KES 1,000,000 in <span style={{ color: "#22C55E", fontWeight: 700 }}>{milestone.years} years and {milestone.months} months.</span></p>
                <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 6 }}>Consistent action today creates extraordinary results tomorrow.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Projection-limit upgrade modal ── */}
      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal({ open: false })}
        onUpgrade={() => { setUpgradeModal({ open: false }); }}
        reason="projection_limit"
        currentPlan={sub.storedPlan}
        usedCount={maxYears}
      />

      <BottomNav />
    </div>
  );
}
