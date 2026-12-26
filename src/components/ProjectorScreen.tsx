import { HeroBubbles } from "@/components/HeroBubbles";
import { useState, useEffect, useRef } from "react";
import {
  Sparkles, Trophy, TrendingUp, Scissors, Target,
  CreditCard, ChevronRight, Calculator, ArrowLeft,
  BarChart2, Zap, Shield, Brain, CheckCircle,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { useTransactions, useGoals } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTheme } from "@/hooks/useTheme";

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

      {/* ── Title leads — char-by-char ── */}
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

      {/* ── Shimmer underline under the title ── */}
      <div style={{
        height: 2, borderRadius: 2,
        background: `linear-gradient(90deg, ${pill.glowColor}, ${pill.accentColor}, ${pill.glowColor})`,
        backgroundSize: "200% auto",
        animation: "mg-shimmer 2.5s linear infinite, mg-pulse-glow 3s ease-in-out infinite",
        marginBottom: 10, maxWidth: 80,
      }} />

      {/* ── Pill below as contextual tagline ── */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        background: pill.pillBg, border: `1.5px solid ${pill.pillBorder}`,
        borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingTop: 4, paddingBottom: 4,
        marginBottom: subtitle ? 7 : 0,
        animation: "mg-pill-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both",
        animationDelay: "0.3s",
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

function timeToTarget(pmt: number, annualRate: number, pv: number, target: number) {
  const m = monthsToTarget(pmt, annualRate, pv, target);
  if (m === null) return null;
  return { years: Math.floor(m / 12), months: m % 12 };
}

type Tool = "landing" | "analyzer" | "whatif" | "goalpath" | "debt" | "compound";

const EXPENSE_CATS = [
  "Food", "Transport", "Rent", "Utilities",
  "Entertainment", "Health", "Education", "Shopping", "Other",
];

// ── ToolHeader — module-level to avoid SSR nested-component issues ──
// Defining components inside a render function causes React to treat them
// as new component types on every render, breaking SSR reconciliation.
// One jewel per tool, matching its icon on the landing page: [main, deep, light]
const JEWELS = {
  analyzer: ["#12835C", "#07432F", "#7FE0B8"],
  whatif:   ["#B08C14", "#5E4804", "#F0D478"],
  goalpath: ["#6A4AA8", "#35225F", "#C9B5F5"],
  debt:     ["#A83A4A", "#591722", "#F5AAB6"],
  compound: ["#24628F", "#0E2F4A", "#A9D4F5"],
} as const;

function ToolHeader({ title, subtitle, onBack, accentColor = "#D4AF37", jewel, isDay, textMuted }: {
  title: string; subtitle: string; onBack: () => void;
  accentColor?: string; jewel?: readonly string[]; isDay: boolean; textMuted: string;
}) {
  return (
    <div style={{ marginBottom: 18 }}>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", cursor: "pointer", padding: "4px 0", marginBottom: 16 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: isDay ? "#E8E0D0" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "#2A2A2A"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <ArrowLeft size={15} color={textMuted} />
        </div>
        <span style={{ fontFamily: "Inter", fontSize: 12, color: textMuted }}>All Tools</span>
      </button>
      <div style={{ background: jewel ? `linear-gradient(145deg, ${jewel[0]}, ${jewel[1]} 75%)` : "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)", border: jewel ? "1px solid rgba(212,175,55,0.55)" : `1px solid ${accentColor}55`, borderRadius: 22, padding: 22, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: `linear-gradient(90deg, transparent, ${accentColor}80, transparent)` }} />
        <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, letterSpacing: 3, color: jewel ? "#F0D478" : `${accentColor}99` }}>WEALTH PROJECTOR</p>
        <p style={{ fontFamily: "Inter", fontSize: 18, fontWeight: 700, color: jewel ? "#FFFFFF" : accentColor, marginTop: 4 }}>{title}</p>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: jewel ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.4)", marginTop: 6, lineHeight: 1.5 }}>{subtitle}</p>
      </div>
    </div>
  );
}

// Longest horizon in the compound calculator.
const MAX_HORIZON = 50;

// Counts smoothly from the last value to the new one as inputs change.
function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value;
      setShown(value);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 500);
      const next = start + (value - start) * (1 - Math.pow(1 - t, 3));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{fmt(shown)}</>;
}

// Same tile sizing as the Home hero card.
function tileFontSize(finalText: string): number {
  const n = finalText.length;
  if (n <= 11) return 12;
  if (n === 12) return 11;
  if (n === 13) return 10;
  if (n === 14) return 9;
  return 8;
}

export function ProjectorScreen() {
  useRequireAuth();
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const { data: transactions = [] } = useTransactions(200);
  const { data: goals = [] } = useGoals();
  const [activeTool, setActiveTool] = useState<Tool>("landing");

  // Longest projection horizon available (all horizons are open to everyone)
  const maxYears: number = Math.max(...PERIODS.map((p) => p.years));
  const projectionLabel = `${maxYears} Yrs`;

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
  const [target, setTarget] = useState("1000000");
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

  const cPmt = Math.max(0, parseFloat(monthly) || 0);
  const cRate = Math.max(0, Math.min(30, parseFloat(rate) || 0));
  const cStart = Math.max(0, parseFloat(starting) || 0);
  const cFv = compound(cPmt, cRate, years, cStart);
  const cPaidIn = cPmt * years * 12 + cStart;
  const cInterest = Math.max(0, cFv - cPaidIn);
  const barCount = Math.min(8, years);
  const bars = Array.from({ length: barCount }, (_, i) => {
    const yr = Math.round(((i + 1) * years) / barCount);
    return { yr, h: cFv > 0 ? (compound(cPmt, cRate, yr, cStart) / cFv) * 100 : 0 };
  });
  const targetAmount = Math.max(0, parseFloat(target) || 0);
  const milestone = targetAmount > 0 ? timeToTarget(cPmt, cRate, cStart, targetAmount) : null;
  // What the result would buy today, assuming 6% yearly inflation
  const cToday = cFv / Math.pow(1.06, years);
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

  // Theme-aware surface
  const surface = {
    background: isDay ? "#FFFFFF" : "#111111",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)"}`,
  };

  const TOOLS = [
    { key: "analyzer" as Tool, icon: TrendingUp, label: "Savings Analyzer", desc: "See your savings rate vs the 20% rule and close the gap.", color: "#22C55E", bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.2)", insight: monthIncome > 0 ? `Your savings rate is ${savingsRate}% this month` : "Add income to see your savings rate", insightColor: savingsRate >= 20 ? "#22C55E" : "#F59E0B" },
    { key: "whatif" as Tool, icon: Scissors, label: "What-If Modeler", desc: "Cut one expense. See how much wealth it creates over time.", color: "#D4AF37", bg: "rgba(212,175,55,0.08)", border: "rgba(212,175,55,0.2)", insight: maxYears < 5 ? "Unlock 5 & 10-year simulations with Wealth Builder+" : currentCatSpend > 0 ? `You spent ${fmt(currentCatSpend)} on ${whatifCat} this month` : "Model spending cuts to grow wealth faster", insightColor: maxYears < 5 ? "#F59E0B" : "#D4AF37" },
    { key: "goalpath" as Tool, icon: Target, label: "Goal Path Calculator", desc: "Pick a goal. Get the exact monthly savings plan to hit it on time.", color: "#A884FF", bg: "rgba(168,132,255,0.08)", border: "rgba(168,132,255,0.2)", insight: goals.length > 0 ? `You have ${goals.filter((g) => g.status === "active").length} active goal${goals.filter((g) => g.status === "active").length !== 1 ? "s" : ""}` : "Create a goal to plan your path", insightColor: "#A884FF" },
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
          {/* ── Snapshot card ── */}
          <div style={{ position: "relative", overflow: "hidden", isolation: "isolate", background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)", border: "1px solid rgba(212,175,55,0.35)", borderRadius: 22, padding: 22, marginBottom: 24 }}>
            <HeroBubbles />
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 3, fontWeight: 700, color: "rgba(212,175,55,0.75)", textTransform: "uppercase" }}>This month</p>
            <p style={{ fontFamily: "Inter", fontSize: 17, fontWeight: 700, color: "#D4AF37", margin: "4px 0 16px" }}>Your Snapshot</p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 18 }}>
              {[
                { label: "Saving rate", Icon: TrendingUp, value: monthIncome <= 0 ? "—" : monthlySavings < 0 ? "Over" : `${savingsRate}%`, color: monthlySavings < 0 ? "#EF4444" : savingsRate >= 20 ? "#22C55E" : "#D4AF37" },
                { label: "Saved",       Icon: Calculator, value: `${monthlySavings < 0 ? "-" : ""}${fmt(Math.abs(monthlySavings))}`, color: monthlySavings < 0 ? "#EF4444" : "#22C55E" },
                { label: "Goals",       Icon: Target,     value: String(goals.filter((g) => g.status === "active").length), color: "#D4AF37" },
              ].map((item) => (
                <div key={item.label} style={{ minWidth: 0, background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: 4, marginBottom: 5 }}>
                    <item.Icon size={9} color={item.color} style={{ opacity: 0.7 }} />
                    <p style={{ fontWeight: 600, fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.7)", whiteSpace: "nowrap" }}>{item.label}</p>
                  </div>
                  <p style={{ fontFamily: "Inter", fontSize: tileFontSize(item.value), fontWeight: 700, color: item.color, lineHeight: "16px", height: 16, whiteSpace: "nowrap", overflow: "hidden" }}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between" style={{ marginBottom: 7, fontFamily: "Inter", fontSize: 11, fontWeight: 700 }}>
              <span style={{ color: "rgba(255,255,255,0.75)" }}>Progress to 20% savings rule</span>
              <span style={{ color: "#D4AF37" }}>{Math.max(0, Math.min(100, savingsRate * 5))}%</span>
            </div>
            <div style={{ height: 7, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginBottom: 14 }}>
              <div style={{ width: `${Math.max(0, Math.min(100, savingsRate * 5))}%`, height: "100%", background: "linear-gradient(90deg, #D4AF37, #F0C040)", borderRadius: 99 }} />
            </div>

            <div style={{ height: 1, background: "rgba(212,175,55,0.1)", marginBottom: 12 }} />
            <div className="flex items-center justify-between" style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.75)" }}>
              <span>Projection: <b style={{ color: "#FFFFFF" }}>Up to {MAX_HORIZON} years</b></span>
              <span style={{ color: monthlySavings < 0 ? "#EF4444" : "#D4AF37" }}>{monthlySavings < 0 ? "Spending exceeds income" : `20% target: ${fmt(recommended)}`}</span>
            </div>
          </div>

          <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginBottom: 14 }}>Financial tools</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {TOOLS.map(({ key, icon: Icon, label, desc, insight }) => {
              // Jewel tones: one identity per tool, all at home beside gold and cream
              const jewel = {
                analyzer: ["#12835C", "#0A5A3F"], // emerald
                whatif:   ["#C09A1E", "#8A6D0A"], // antique gold
                goalpath: ["#6A4AA8", "#46307A"], // royal plum
                debt:     ["#A83A4A", "#76222F"], // burgundy
                compound: ["#24628F", "#14405F"], // sapphire
              }[key as "analyzer" | "whatif" | "goalpath" | "debt" | "compound"];
              const alert = key === "analyzer" && monthIncome > 0 && monthlySavings < 0;
              const accent = alert ? "#DC2626" : theme.gold;
              return (
              <button key={key} onClick={() => setActiveTool(key)} style={{ background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${isDay ? "rgba(168,134,12,0.28)" : "rgba(212,175,55,0.12)"}`, borderRadius: 20, padding: 16, display: "flex", alignItems: "center", gap: 14, cursor: "pointer", textAlign: "left" }}>
                {/* Glass tile: a jewel orb behind a frosted pane */}
                <div style={{ position: "relative", width: 52, height: 52, flexShrink: 0 }}>
                  <div style={{ position: "absolute", top: 0, left: 0, width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(145deg, ${jewel[0]}, ${jewel[1]})` }} />
                  <div style={{
                    position: "absolute", right: 0, bottom: 0, width: 44, height: 44, borderRadius: 14,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    background: isDay
                      ? `linear-gradient(145deg, rgba(255,255,255,0.55), ${jewel[0]}26)`
                      : `linear-gradient(145deg, rgba(255,255,255,0.16), ${jewel[0]}40)`,
                    backdropFilter: "blur(7px) saturate(160%)",
                    WebkitBackdropFilter: "blur(7px) saturate(160%)",
                    border: `1px solid ${isDay ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.22)"}`,
                    boxShadow: `0 6px 16px ${jewel[1]}33, inset 0 1px 0 rgba(255,255,255,0.6)`,
                  }}>
                    <Icon size={21} color={isDay ? jewel[1] : "#FBF0C9"} strokeWidth={2.2} />
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: "Inter", fontSize: 14, color: theme.textPrimary, fontWeight: 700, marginBottom: 3 }}>{label}</p>
                  <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 500, color: theme.textMuted, lineHeight: 1.45 }}>{desc}</p>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 5, marginTop: 8 }}>
                    <Zap size={11} color={accent} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontFamily: "Inter", fontSize: 11, color: accent, fontWeight: 700 }}>{alert ? "Spending exceeds income this month" : insight}</span>
                  </div>
                </div>
                <ChevronRight size={16} color={theme.gold} style={{ flexShrink: 0 }} />
              </button>
              );
            })}
          </div>

          <div style={{ marginTop: 24, background: isDay ? "#FBF6E9" : "#0A0A0A", border: `1px solid ${isDay ? "rgba(168,134,12,0.28)" : "#1A1A1A"}`, borderRadius: 20, padding: 16, display: "flex", alignItems: "flex-start", gap: 12 }}>
            <Shield size={16} color={theme.gold} style={{ flexShrink: 0 }} />
            <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, lineHeight: 1.6 }}>
              All projections are estimates based on your inputs. MILIKI does not provide regulated financial advice. Consult a licensed advisor for investment decisions.
            </p>
          </div>
        </div>
      )}

      {/* ── TOOL 1: SAVINGS ANALYZER ── */}
      {activeTool === "analyzer" && (() => {
        const overspent = monthlySavings < 0;
        const progress = Math.max(0, Math.min(100, savingsRate * 5)); // 100% = the 20% goal
        const card = { background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${JEWELS.analyzer[0]}55`, borderRadius: 20, padding: 18 };
        const heading = { fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginBottom: 6 };
        const body = { fontFamily: "Inter", fontSize: 12, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6 };
        return (
        <div className="px-5" style={{ marginTop: 18 }}>
          <button onClick={goBack} className="flex items-center" style={{ gap: 8, background: "transparent", border: "none", cursor: "pointer", padding: "4px 0", marginBottom: 14 }}>
            <span className="flex items-center justify-center" style={{ width: 32, height: 32, borderRadius: "50%", ...card, padding: 0 }}>
              <ArrowLeft size={15} color={theme.gold} />
            </span>
            <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: theme.textPrimary }}>All tools</span>
          </button>

          <div style={{ background: `linear-gradient(145deg, ${JEWELS.analyzer[0]}, ${JEWELS.analyzer[1]} 75%)`, border: "1px solid rgba(212,175,55,0.55)", borderRadius: 22, padding: 22, marginBottom: 14 }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 3, fontWeight: 700, color: "#F0D478", textTransform: "uppercase" }}>This month</p>
            <p style={{ fontFamily: "Inter", fontSize: 17, fontWeight: 700, color: "#FFFFFF", margin: "4px 0 16px" }}>Savings Analyzer</p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 18 }}>
              {[
                { label: "Your rate", Icon: TrendingUp, value: monthIncome <= 0 ? "—" : overspent ? "Over" : `${savingsRate}%`, color: overspent ? "#FFC2BA" : savingsRate >= 20 ? "#B7F5D0" : "#F0D478" },
                { label: overspent ? "Shortfall" : "Saved", Icon: Calculator, value: fmt(Math.abs(monthlySavings)), color: overspent ? "#FFC2BA" : "#B7F5D0" },
                { label: "Target", Icon: Target, value: fmt(recommended), color: "#F0D478" },
              ].map((item) => (
                <div key={item.label} style={{ minWidth: 0, background: "rgba(255,255,255,0.10)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: 4, marginBottom: 5 }}>
                    <item.Icon size={9} color={item.color} style={{ opacity: 0.7 }} />
                    <p style={{ fontWeight: 600, fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.7)", whiteSpace: "nowrap" }}>{item.label}</p>
                  </div>
                  <p style={{ fontFamily: "Inter", fontSize: tileFontSize(item.value), fontWeight: 700, color: item.color, lineHeight: "16px", height: 16, whiteSpace: "nowrap", overflow: "hidden" }}>{item.value}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between" style={{ marginBottom: 7, fontFamily: "Inter", fontSize: 11, fontWeight: 700 }}>
              <span style={{ color: "rgba(255,255,255,0.75)" }}>Progress to 20% savings rule</span>
              <span style={{ color: "#F0D478" }}>{progress}%</span>
            </div>
            <div style={{ height: 7, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
              <div style={{ width: `${progress}%`, height: "100%", background: "linear-gradient(90deg, #F0D478, #F0C040)", borderRadius: 99 }} />
            </div>
          </div>

          {monthIncome <= 0 && (
            <div style={card}>
              <p style={heading}>No income recorded this month</p>
              <p style={body}>Add your income to see your savings analysis.</p>
            </div>
          )}

          {monthIncome > 0 && overspent && (
            <div style={card}>
              <p style={{ ...heading, color: "#DC2626" }}>Close the shortfall first</p>
              <p style={body}>You have spent {fmt(Math.abs(monthlySavings))} more than the {fmt(monthIncome)} you earned this month. Check that your entries are correct, then pause non-essential spending before setting a savings target.</p>
            </div>
          )}

          {monthIncome > 0 && !overspent && savingsGap > 0 && (
            <div style={card}>
              <p style={heading}>Savings gap: <span style={{ color: theme.gold }}>{fmt(savingsGap)} a month</span></p>
              <p style={body}>Save this much more to reach 20% of your {fmt(monthIncome)} income.</p>
              <p style={{ ...body, margin: "12px 0 4px" }}>If invested monthly at an assumed 12% a year (not guaranteed):</p>
              {[1, 3, 5].map((yr) => (
                <div key={yr} className="flex justify-between" style={{ padding: "8px 0", borderTop: "1px solid rgba(168,134,12,0.18)", fontFamily: "Inter", fontSize: 13 }}>
                  <span style={{ color: theme.textMuted, fontWeight: 600 }}>{yr} year{yr > 1 ? "s" : ""}</span>
                  <span style={{ color: theme.textPrimary, fontWeight: 700 }}>{fmt(compound(savingsGap, 12, yr, 0))}</span>
                </div>
              ))}
            </div>
          )}

          {monthIncome > 0 && savingsRate >= 20 && (
            <div style={card}>
              <div className="flex items-center" style={{ gap: 8, marginBottom: 6 }}>
                <Trophy size={16} color={theme.gold} />
                <p style={{ ...heading, marginBottom: 0 }}>Excellent savings discipline</p>
              </div>
              <p style={body}>You are saving {savingsRate}% of your income, above the recommended 20%. Keep it up.</p>
            </div>
          )}
        </div>
        );
      })()}

      {/* ── TOOL 2: WHAT-IF ── */}
      {activeTool === "whatif" && (
        <div className="px-5" style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <ToolHeader title="What-If Modeler" subtitle="Reduce one spending category. See how much wealth it builds over time." onBack={goBack} accentColor="#D4AF37" jewel={JEWELS.whatif} isDay={isDay} textMuted={theme.textMuted} />
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Category to cut</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {EXPENSE_CATS.map((c) => (
                <button key={c} onClick={() => setWhatifCat(c)} style={{ background: whatifCat === c ? JEWELS.whatif[0] : isDay ? "#F0E8D8" : "#1A1A1A", border: whatifCat === c ? "1px solid rgba(212,175,55,0.4)" : `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "#2A2A2A"}`, borderRadius: 999, padding: "6px 14px", fontFamily: "Inter", fontSize: 12, color: whatifCat === c ? "#FFFFFF" : theme.textMuted, fontWeight: whatifCat === c ? 700 : 400, cursor: "pointer" }}>{c}</button>
              ))}
            </div>
            {currentCatSpend > 0 && <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 8 }}>You currently spend <span style={{ color: "#EF4444", fontWeight: 700 }}>{fmt(currentCatSpend)}</span> on {whatifCat} this month.</p>}
          </div>
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Monthly reduction amount (KES)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: (isDay ? JEWELS.whatif[1] : JEWELS.whatif[2]), fontFamily: "Inter", fontSize: 12, fontWeight: 600 }}>KES</span>
              <input type="number" value={whatifCut} onChange={(e) => setWhatifCut(e.target.value)} style={{ ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.whatif[0]}55`, paddingLeft: 52 }} inputMode="numeric" />
            </div>
          </div>
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Invested at annual return (%)</label>
            <div style={{ position: "relative" }}>
              <input type="number" value={whatifRate} onChange={(e) => setWhatifRate(e.target.value)} style={{ ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.whatif[0]}55`, paddingRight: 36 }} inputMode="decimal" />
              <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
            </div>
          </div>
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Over how many years</label>
            <div style={{ display: "flex", gap: 8 }}>
              {PERIODS.map((p) => {
                const isActive  = safeWhatifYears === p.years;
                return (
                  <button
                    key={p.label}
                    onClick={() => {
                      setWhatifYears(p.years);
                    }}
                    style={{
                      flex: 1, position: "relative" as const,
                      background: isActive ? `linear-gradient(135deg, ${JEWELS.whatif[0]}, ${JEWELS.whatif[1]})` : isDay ? "#F0E8D8" : "#1A1A1A",
                      border: isActive ? "1px solid transparent" : `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "#2A2A2A"}`,
                      color: isActive ? "#FFFFFF" : theme.textMuted,
                      borderRadius: 999, padding: "10px 0",
                      fontFamily: "Inter", fontSize: 12, fontWeight: isActive ? 700 : 500,
                      cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 3,
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
          {cutAmount > 0 && (
            <div style={{ background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${JEWELS.whatif[0]}66`, borderRadius: 18, padding: 20 }}>
              <p style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: (isDay ? JEWELS.whatif[1] : JEWELS.whatif[2]), marginBottom: 12 }}>Scenario result</p>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textMuted, marginBottom: 6 }}>Cutting <span style={{ color: theme.textPrimary, fontWeight: 600 }}>{fmt(cutAmount)}</span> from {whatifCat} monthly and investing at {whatifRate}% for {safeWhatifYears} year{safeWhatifYears > 1 ? "s" : ""}:</p>
              <p style={{ fontFamily: "Inter", fontSize: 30, fontWeight: 800, color: (isDay ? JEWELS.whatif[1] : JEWELS.whatif[2]), marginBottom: 16 }}>{fmt(whatifFv)}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[
                  { label: "Total invested", value: fmt(cutAmount * safeWhatifYears * 12) },
                  { label: "Interest earned", value: fmt(Math.max(0, whatifFv - cutAmount * safeWhatifYears * 12)) },
                ].map((item) => (
                  <div key={item.label} style={{ background: isDay ? "#F5F0E8" : "#1A1A1A", borderRadius: 10, padding: "10px 12px" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: theme.textMuted, marginBottom: 4 }}>{item.label}</p>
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
          <ToolHeader title="Goal Path Calculator" subtitle="Select a goal and get the exact monthly savings plan to hit it on time." onBack={goBack} accentColor={isDay ? JEWELS.goalpath[1] : JEWELS.goalpath[2]} jewel={JEWELS.goalpath} isDay={isDay} textMuted={theme.textMuted} />
          {goals.length === 0 ? (
            <div style={{ background: isDay ? "#FBF6E9" : "#111111", border: `1px dashed ${theme.surfaceBorder}`, borderRadius: 16, padding: 24, textAlign: "center" }}>
              <Target size={28} color="#D4AF37" style={{ opacity: 0.3, margin: "0 auto 10px" }} />
              <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary }}>No goals found</p>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, marginTop: 4 }}>Create a savings goal from the Goals tab first.</p>
            </div>
          ) : (
            <>
              <div>
                <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Select a goal</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {goals.filter((g) => g.status === "active").map((g) => {
                    const pct = g.target_amount > 0 ? Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100) : 0;
                    return (
                      <button key={g.id} onClick={() => setSelectedGoalId(g.id)} style={{ background: selectedGoalId === g.id ? `${JEWELS.goalpath[0]}22` : isDay ? "#FBF6E9" : "#1A1A1A", border: selectedGoalId === g.id ? `2px solid ${JEWELS.goalpath[0]}` : `1px solid ${JEWELS.goalpath[0]}44`, borderRadius: 14, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
                        <div style={{ textAlign: "left" }}>
                          <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, fontWeight: 600 }}>{g.name}</p>
                          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 2 }}>{fmt(Number(g.saved_amount))} of {fmt(Number(g.target_amount))} · {pct}%</p>
                        </div>
                        <ChevronRight size={16} color={(isDay ? JEWELS.goalpath[1] : JEWELS.goalpath[2])} />
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedGoal && (
                <>
                  <div>
                    <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Expected annual return on savings (%)</label>
                    <div style={{ position: "relative" }}>
                      <input type="number" value={goalRate} onChange={(e) => setGoalRate(e.target.value)} style={{ ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.goalpath[0]}55`, paddingRight: 36 }} inputMode="decimal" />
                      <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
                    </div>
                  </div>
                  <div style={{ background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${JEWELS.goalpath[0]}66`, borderRadius: 18, padding: 20 }}>
                    <p style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: (isDay ? JEWELS.goalpath[1] : JEWELS.goalpath[2]), marginBottom: 14 }}>Goal plan</p>
                    {[
                      { label: "Goal", value: selectedGoal.name },
                      { label: "Remaining", value: fmt(goalRemaining) },
                      { label: "Time left", value: selectedGoal.target_date ? `${goalMonthsLeft} months` : "No deadline set" },
                      { label: "Save monthly", value: fmt(goalMonthlyNeeded), highlight: true },
                    ].map((row) => (
                      <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "#1A1A1A"}` }}>
                        <span style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted }}>{row.label}</span>
                        <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: (row as any).highlight ? (isDay ? JEWELS.goalpath[1] : JEWELS.goalpath[2]) : theme.textPrimary }}>{row.value}</span>
                      </div>
                    ))}
                    <div style={{ background: `${JEWELS.goalpath[0]}14`, border: `1px solid ${JEWELS.goalpath[0]}33`, borderRadius: 10, padding: "10px 14px", marginTop: 4 }}>
                      <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>At {goalRate}% return, saving {fmt(goalMonthlyNeeded)}/month gets you to <span style={{ color: (isDay ? JEWELS.goalpath[1] : JEWELS.goalpath[2]), fontWeight: 700 }}>{selectedGoal.name}</span> in <span style={{ color: theme.textPrimary, fontWeight: 700 }}>{goalWithInterest !== null ? `${goalWithInterest} months` : "your target timeframe"}</span>.</p>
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
          <ToolHeader title="Debt Payoff Planner" subtitle="Enter your debt. See the fastest, cheapest path to financial freedom." onBack={goBack} accentColor="#EF4444" jewel={JEWELS.debt} isDay={isDay} textMuted={theme.textMuted} />
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Total debt amount (KES)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: (isDay ? JEWELS.debt[1] : JEWELS.debt[2]), fontFamily: "Inter", fontSize: 12, fontWeight: 700 }}>KES</span>
              <input type="number" value={debtAmount} onChange={(e) => setDebtAmount(e.target.value)} placeholder="e.g. 50,000" style={{ ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.debt[0]}55`, paddingLeft: 52 }} inputMode="numeric" />
            </div>
          </div>
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Annual interest rate (%)</label>
            <div style={{ position: "relative" }}>
              <input type="number" value={debtRate} onChange={(e) => setDebtRate(e.target.value)} placeholder="e.g. 24" style={{ ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.debt[0]}55`, paddingRight: 36 }} inputMode="decimal" />
              <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
            </div>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 6 }}>Bank loan: about 13–18% a year. Credit card: about 24–36%. M-Shwari charges 7.5% per 30-day loan, roughly 90% a year, so enter 90.</p>
          </div>
          <div>
            <label style={{ ...labelStyle, fontWeight: 700, color: theme.textPrimary }}>Monthly payment (KES)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: (isDay ? JEWELS.debt[1] : JEWELS.debt[2]), fontFamily: "Inter", fontSize: 12, fontWeight: 700 }}>KES</span>
              <input type="number" value={debtMonthly} onChange={(e) => setDebtMonthly(e.target.value)} placeholder="e.g. 5,000" style={{ ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.debt[0]}55`, paddingLeft: 52 }} inputMode="numeric" />
            </div>
          </div>
          {debt > 0 && dMonthly > 0 && (
            <div style={{ background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${JEWELS.debt[0]}66`, borderRadius: 18, padding: 20 }}>
              <p style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: (isDay ? JEWELS.debt[1] : JEWELS.debt[2]), marginBottom: 14 }}>Payoff projection</p>
              {debtMonths !== null ? (
                <>
                  {[
                    { label: "Debt free in", value: `${Math.floor(debtMonths / 12)}yr ${debtMonths % 12}mo`, color: isDay ? "#12835C" : "#22C55E" },
                    { label: "Total payments", value: fmt(dMonthly * debtMonths), color: theme.textPrimary },
                    { label: "Interest paid", value: fmt(totalInterestPaid), color: "#EF4444" },
                    { label: "Monthly payment", value: fmt(dMonthly), color: (isDay ? JEWELS.debt[1] : JEWELS.debt[2]) },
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
      {activeTool === "compound" && (() => {
        const accent = isDay ? JEWELS.compound[1] : JEWELS.compound[2];
        const label = { ...labelStyle, fontWeight: 700, color: theme.textPrimary };
        const field = { ...inputStyle, background: isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.compound[0]}55` };
        const card = { background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${JEWELS.compound[0]}55`, borderRadius: 20, padding: 20 };
        const prefix = { position: "absolute" as const, left: 14, top: "50%", transform: "translateY(-50%)", color: accent, fontFamily: "Inter", fontSize: 12, fontWeight: 700 };
        return (
        <div className="px-5" style={{ marginTop: 18 }}>
          <ToolHeader title="Compound Calculator" subtitle="Move the numbers and watch your wealth grow." onBack={goBack} jewel={JEWELS.compound} isDay={isDay} textMuted={theme.textMuted} />
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Live result stays above the controls, so changes are visible */}
            <div style={card} aria-live="off">
              <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: accent }}>In {years} year{years > 1 ? "s" : ""} you could have</p>
              <p style={{ fontFamily: "Inter", fontSize: 32, fontWeight: 800, color: theme.textPrimary, fontVariantNumeric: "tabular-nums", margin: "4px 0 14px", overflowWrap: "anywhere" }}>
                <CountUp value={cFv} />
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[{ name: "You put in", value: cPaidIn }, { name: "Growth earned", value: cInterest }].map((r) => (
                  <div key={r.name} style={{ background: `${JEWELS.compound[0]}14`, borderRadius: 12, padding: "10px 12px", minWidth: 0 }}>
                    <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: theme.textMuted }}>{r.name}</p>
                    <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}><CountUp value={r.value} /></p>
                  </div>
                ))}
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: theme.textMuted, marginTop: 10 }}>
                In today's money, about <b style={{ color: theme.textPrimary }}>{fmt(cToday)}</b> (assuming 6% yearly inflation).
              </p>
              <div style={{ display: "flex", alignItems: "flex-end", height: 90, gap: 6, marginTop: 16 }}>
                {bars.map((bar) => (
                  <div key={bar.yr} style={{ flex: 1, height: `${Math.max(bar.h, 4)}%`, background: `linear-gradient(180deg, ${JEWELS.compound[0]}, ${JEWELS.compound[1]})`, borderTop: "2px solid #D4AF37", borderRadius: "5px 5px 0 0", transition: "height 0.5s ease" }} />
                ))}
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                {bars.map((bar) => (
                  <div key={bar.yr} style={{ flex: 1, textAlign: "center", fontFamily: "Inter", fontSize: 11, fontWeight: 600, color: theme.textMuted }}>Y{bar.yr}</div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label style={label} htmlFor="horizon">How long will you invest?</label>
                <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 800, color: accent }}>{years} yr{years > 1 ? "s" : ""}</span>
              </div>
              <input id="horizon" type="range" min={1} max={MAX_HORIZON} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} style={{ width: "100%", accentColor: JEWELS.compound[0], margin: "8px 0 10px" }} />
              <div style={{ display: "flex", gap: 8 }}>
                {[5, 10, 20, 30, 50].map((y) => (
                  <button key={y} onClick={() => setYears(y)} style={{ flex: 1, borderRadius: 999, padding: "9px 0", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", background: years === y ? `linear-gradient(135deg, ${JEWELS.compound[0]}, ${JEWELS.compound[1]})` : isDay ? "#FBF6E9" : "#1A1A1A", border: `1px solid ${JEWELS.compound[0]}44`, color: years === y ? "#FFFFFF" : theme.textMuted }}>
                    {y} yrs
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={label}>Monthly savings (KES)</label>
              <div style={{ position: "relative" }}>
                <span style={prefix}>KES</span>
                <input type="number" value={monthly} onChange={(e) => setMonthly(e.target.value)} style={{ ...field, paddingLeft: 52 }} inputMode="numeric" />
              </div>
              <input type="range" aria-label="Monthly savings" min={500} max={100000} step={500} value={Math.min(100000, cPmt)} onChange={(e) => setMonthly(e.target.value)} style={{ width: "100%", accentColor: JEWELS.compound[0], marginTop: 10 }} />
            </div>

            <div>
              <label style={label}>Expected annual return (%, up to 30)</label>
              <div style={{ position: "relative" }}>
                <input type="number" value={rate} onChange={(e) => setRate(e.target.value)} style={{ ...field, paddingRight: 36 }} inputMode="decimal" />
                <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: theme.textMuted, fontFamily: "Inter", fontSize: 12 }}>%</span>
              </div>
            </div>

            <div>
              <label style={label}>Starting amount (KES), optional</label>
              <div style={{ position: "relative" }}>
                <span style={prefix}>KES</span>
                <input type="number" value={starting} onChange={(e) => setStarting(e.target.value)} style={{ ...field, paddingLeft: 52 }} inputMode="numeric" />
              </div>
            </div>

            {/* The user's own wealth milestone */}
            <div style={{ background: `linear-gradient(145deg, ${JEWELS.compound[0]}, ${JEWELS.compound[1]} 75%)`, border: "1px solid rgba(212,175,55,0.55)", borderRadius: 20, padding: 18 }}>
              <div className="flex items-center" style={{ gap: 6, marginBottom: 10 }}>
                <Trophy size={16} color="#F0D478" />
                <label htmlFor="target" style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#F0D478" }}>Your wealth milestone</label>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", borderRadius: 12, padding: "10px 12px", marginBottom: 10 }}>
                <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#F0D478" }}>KES</span>
                <input id="target" type="number" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none", fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#FFFFFF" }} />
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                {[["1M", 1_000_000], ["5M", 5_000_000], ["10M", 10_000_000], ["50M", 50_000_000]].map(([name, v]) => (
                  <button key={name} onClick={() => setTarget(String(v))} style={{ flex: 1, borderRadius: 999, padding: "7px 0", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", border: "1px solid rgba(212,175,55,0.55)", background: targetAmount === v ? "#F0D478" : "transparent", color: targetAmount === v ? "#14100A" : "#FFFFFF" }}>
                    {name}
                  </button>
                ))}
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 600, color: "#FFFFFF", lineHeight: 1.6 }}>
                {targetAmount <= 0 ? "Enter an amount to see how long it takes."
                  : !milestone ? "At this pace it takes more than 100 years. Try saving more each month."
                  : milestone.years === 0 && milestone.months === 0 ? "You are already there."
                  : `You reach ${fmt(targetAmount)} in ${milestone.years} year${milestone.years === 1 ? "" : "s"} and ${milestone.months} month${milestone.months === 1 ? "" : "s"}.`}
              </p>
            </div>

            <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6 }}>
              An estimate, not a promise. Returns are not guaranteed, and inflation means money will buy less in future than it does today.
            </p>
          </div>
        </div>
        );
      })()}

      <BottomNav />
    </div>
  );
}
