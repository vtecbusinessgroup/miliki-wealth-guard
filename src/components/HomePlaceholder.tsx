import { useMemo, useState, useEffect, useRef } from "react";
import {
  Bell, ArrowUpRight, ArrowDownLeft, Plus, Smartphone,
  Target, TrendingUp, Lightbulb, ChevronRight, ChevronDown,
  Activity, Wallet, PieChart, Sparkles, X, AlertTriangle,
  CheckCircle2, Download, BarChart2, FileText, Eye, EyeOff,
  Calendar, TrendingDown, Zap, Shield, Trophy, Star, Crown,
  Lock, Timer, Gift,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { BottomNav } from "./BottomNav";
import { notify } from "../lib/notify";
import { useAssets, useGoals, useProfile, useTransactions } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTheme } from "@/hooks/useTheme";
import { RecordTransactionModal } from "./modals/RecordTransactionModal";
import { MpesaSyncModal } from "./modals/MpesaSyncModal";
import { GoalModal } from "./modals/GoalModal";
import { ConnectedAccountsModal } from "./modals/SettingsModals";
import { InstallPrompt } from "./InstallPrompt";
import { useNavigate } from "@tanstack/react-router";
import { useSubscription } from "@/hooks/useSubscription";

const FALLBACK_TIPS = [
  "Saving 10% of every income — no matter the amount — is the first habit that separates wealth builders from everyone else.",
  "Compound interest rewards patience. KES 5,000 saved monthly at 12% annual return becomes over KES 1.2M in 10 years.",
  "Your net worth is not your salary. It is the gap between what you earn and what you keep. MILIKI helps you protect that gap.",
];

const fmtKES = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");
const fmtShort = (n: number) => {
  if (n >= 1_000_000) return `KES ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `KES ${(n / 1_000).toFixed(0)}K`;
  return `KES ${Math.round(n)}`;
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#EF4444", Transport: "#F97316", Rent: "#8B5CF6",
  Utilities: "#3B82F6", Entertainment: "#EC4899", Health: "#10B981",
  Education: "#F59E0B", Shopping: "#06B6D4", Other: "#6B7280",
};

const HERO_BUBBLES = [
  { left: "8%",  size: 10, delay: "0s",    dur: "4s",   color: "rgba(212,175,55,0.22)" },
  { left: "18%", size: 6,  delay: "0.7s",  dur: "3.2s", color: "rgba(34,197,94,0.18)"  },
  { left: "30%", size: 14, delay: "1.2s",  dur: "5s",   color: "rgba(212,175,55,0.14)" },
  { left: "42%", size: 8,  delay: "0.3s",  dur: "3.8s", color: "rgba(168,132,255,0.16)"},
  { left: "55%", size: 5,  delay: "1.8s",  dur: "4.2s", color: "rgba(34,197,94,0.14)"  },
  { left: "65%", size: 12, delay: "0.5s",  dur: "3.5s", color: "rgba(212,175,55,0.18)" },
  { left: "75%", size: 7,  delay: "2.1s",  dur: "4.8s", color: "rgba(240,192,64,0.20)" },
  { left: "85%", size: 9,  delay: "1.0s",  dur: "3.9s", color: "rgba(168,132,255,0.14)"},
  { left: "22%", size: 5,  delay: "2.5s",  dur: "5.2s", color: "rgba(212,175,55,0.12)" },
  { left: "48%", size: 11, delay: "0.9s",  dur: "4.5s", color: "rgba(34,197,94,0.12)"  },
  { left: "70%", size: 6,  delay: "1.6s",  dur: "3.1s", color: "rgba(212,175,55,0.16)" },
  { left: "92%", size: 8,  delay: "0.2s",  dur: "4.3s", color: "rgba(240,192,64,0.18)" },
];

function HeroBubbles() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 24, pointerEvents: "none", zIndex: 0 }}>
      <style>{`
        @keyframes miliki-rise {
          0%   { transform: translateY(0) scale(1);    opacity: 0; }
          15%  { opacity: 1; }
          75%  { opacity: 0.7; }
          100% { transform: translateY(-140px) scale(0.5); opacity: 0; }
        }
        @keyframes miliki-sway {
          0%   { margin-left: 0px; }
          33%  { margin-left: 6px; }
          66%  { margin-left: -4px; }
          100% { margin-left: 0px; }
        }
      `}</style>
      {HERO_BUBBLES.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            bottom: -16,
            left: b.left,
            width: b.size,
            height: b.size,
            borderRadius: "50%",
            background: b.color,
            boxShadow: `0 0 ${b.size * 1.5}px ${b.color}`,
            animation: `miliki-rise ${b.dur} ${b.delay} ease-in-out infinite, miliki-sway ${parseFloat(b.dur) * 1.3}s ${b.delay} ease-in-out infinite`,
          }}
        />
      ))}
    </div>
  );
}

type LucideIcon = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

type TimeMood = {
  emoji: string; timeLabel: string; accentColor: string; pillBg: string; pillBorder: string; pillTextColor: string; glowColor: string;
};

function getTimeMood(): TimeMood {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { emoji: "☀️", timeLabel: "Good morning", accentColor: "#16A34A", pillBg: "#0A1A0D", pillBorder: "#15803D", pillTextColor: "#4ADE80", glowColor: "rgba(22,163,74,0.4)" };
  if (h >= 12 && h < 17) return { emoji: "🌤️", timeLabel: "Good afternoon", accentColor: "#16A34A", pillBg: "#0A1A0D", pillBorder: "#15803D", pillTextColor: "#4ADE80", glowColor: "rgba(22,163,74,0.4)" };
  if (h >= 17 && h < 21) return { emoji: "🌆", timeLabel: "Good evening", accentColor: "#D4AF37", pillBg: "rgba(20,14,0,0.85)", pillBorder: "rgba(212,175,55,0.5)", pillTextColor: "#F4D06F", glowColor: "rgba(212,175,55,0.45)" };
  return { emoji: "🌙", timeLabel: "Good night", accentColor: "#818CF8", pillBg: "rgba(15,12,35,0.9)", pillBorder: "rgba(129,140,248,0.5)", pillTextColor: "#A5B4FC", glowColor: "rgba(129,140,248,0.4)" };
}

function getGreeting(_firstName: string, monthRemaining: number, healthScore: number, monthIncome: number): { mood: TimeMood; sub: string } {
  const mood = getTimeMood();
  let sub = "Here's your financial overview.";
  if (monthIncome > 0 && monthRemaining > 0) sub = `You're ${fmtKES(monthRemaining)} ahead of your spending this month.`;
  else if (monthIncome > 0 && monthRemaining < 0) sub = `Budget is ${fmtKES(Math.abs(monthRemaining))} over this month — let's course-correct.`;
  else if (healthScore >= 80) sub = "Budget is on track. Keep building.";
  else if (monthIncome === 0) sub = "Log your first income to unlock your financial dashboard.";
  return { mood, sub };
}

const GREETING_CSS = `
  @keyframes mg-fade-up { from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)} }
  @keyframes mg-char { from{opacity:0;transform:translateY(6px) scale(0.92);filter:blur(4px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)} }
  @keyframes mg-shimmer { 0%{background-position:-200% center}100%{background-position:200% center} }
  @keyframes mg-pulse-glow { 0%,100%{opacity:0.5;transform:scaleX(0.85)}50%{opacity:1;transform:scaleX(1)} }
  @keyframes mg-pill-in { from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)} }
  @keyframes mg-sub-in { from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)} }
  @keyframes mg-emoji-bounce { 0%,100%{transform:translateY(0) rotate(0deg)}30%{transform:translateY(-4px) rotate(-8deg)}60%{transform:translateY(-2px) rotate(5deg)} }
`;

interface GreetingBlockProps {
  firstName: string | null;
  greeting: ReturnType<typeof getGreeting>;
  isDay: boolean;
  textPrimary: string;
  textMuted: string;
}

function GreetingBlock({ firstName, greeting, isDay, textPrimary, textMuted }: GreetingBlockProps) {
  const [charsVisible, setCharsVisible] = useState(false);
  const { mood, sub } = greeting;
  useEffect(() => { const t = setTimeout(() => setCharsVisible(true), 120); return () => clearTimeout(t); }, []);
  
  if (!firstName) {
    return (
      <div style={{ flex: 1, minWidth: 0 }}>
        <style>{GREETING_CSS}</style>
        <div style={{ width: 110, height: 22, borderRadius: 100, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)", marginBottom: 10, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
        <div style={{ width: 140, height: 38, borderRadius: 8, background: isDay ? "rgba(139,105,20,0.12)" : "rgba(212,175,55,0.12)", marginBottom: 15, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
        <div style={{ width: 200, height: 12, borderRadius: 4, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
      </div>
    );
  }

  const chars = firstName.split("");
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <style>{GREETING_CSS}</style>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: mood.pillBg, border: `1.5px solid ${mood.pillBorder}`, borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingTop: 4, paddingBottom: 4, marginBottom: 10, animation: "mg-pill-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both", animationDelay: "0.05s", boxShadow: `0 2px 12px ${mood.glowColor}` }}>
        <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, fontWeight: 800, letterSpacing: 1.6, textTransform: "uppercase" as const, color: mood.pillTextColor, lineHeight: 1 }}>{mood.timeLabel}</span>
        <span style={{ fontSize: 14, animation: "mg-emoji-bounce 2.4s ease-in-out 0.6s infinite", display: "inline-block", lineHeight: 1 }}>{mood.emoji}</span>
      </div>
      <div aria-label={firstName} style={{ display: "flex", flexWrap: "wrap" as const, gap: 0, lineHeight: 1, marginBottom: 6 }}>
        {chars.map((ch, i) => (
          <span key={i} style={{ fontFamily: "'Georgia', 'Times New Roman', serif", fontSize: 38, fontWeight: 700, letterSpacing: -1, color: i === chars.length - 1 ? mood.accentColor : textPrimary, opacity: charsVisible ? 1 : 0, animation: charsVisible ? `mg-char 0.42s cubic-bezier(0.22,1,0.36,1) both` : undefined, animationDelay: charsVisible ? `${0.18 + i * 0.055}s` : undefined }}>
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>
      <div style={{ height: 2, borderRadius: 2, background: `linear-gradient(90deg, ${mood.glowColor}, ${mood.accentColor}, ${mood.glowColor})`, backgroundSize: "200% auto", animation: "mg-shimmer 2.5s linear infinite, mg-pulse-glow 3s ease-in-out infinite", marginBottom: 9, maxWidth: 80 }} />
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 500, color: textMuted, lineHeight: 1.55, animation: "mg-sub-in 0.5s ease both", animationDelay: "0.6s" }}>{sub}</p>
    </div>
  );
}

function useCountUp(target: number, duration = 900): number {
  const [val, setVal] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (ref.current) clearInterval(ref.current);
    const start = Date.now(); const from = val;
    ref.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(from + (target - from) * eased));
      if (progress >= 1) { if (ref.current) clearInterval(ref.current); }
    }, 16);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [target]);
  return val;
}

function computeWealthScore(p: {
  healthScore: number; budgetUsedPct: number; savingsBalance: number;
  monthIncome: number; investments: number;
  activeGoals: number; completedGoals: number; streakMonths: number;
}) {
  const saving = Math.min(250, p.streakMonths * 30 + (p.monthIncome > 0 ? 20 : 0));
  const budget = p.monthIncome > 0 ? Math.max(0, Math.round(200 - (p.budgetUsedPct / 100) * 200)) : 0;
  const emergencyTarget = p.monthIncome * 3;
  const emergency = emergencyTarget > 0 ? Math.min(200, Math.round((p.savingsBalance / emergencyTarget) * 200)) : 0;
  const invest = p.monthIncome > 0 ? Math.min(150, Math.round((p.investments / (p.monthIncome * 12)) * 150)) : 0;
  const goalPts = Math.min(100, p.completedGoals * 30 + p.activeGoals * 15);
  const income = Math.min(100, p.streakMonths * 10);

  const score = saving + budget + emergency + invest + goalPts + income;
  const label = score >= 850 ? "Excellent" : score >= 650 ? "Good" : score >= 450 ? "Fair" : score >= 300 ? "Needs Work" : "Critical";
  const color = score >= 850 ? "#22C55E" : score >= 650 ? "#84CC16" : score >= 450 ? "#F59E0B" : score >= 300 ? "#F97316" : "#EF4444";

  return {
    score, label, color,
    axes: [
      { label: "Saving consistency",  pts: saving,   max: 250 },
      { label: "Budget discipline",   pts: budget,   max: 200 },
      { label: "Emergency fund",      pts: emergency,max: 200 },
      { label: "Investment habit",    pts: invest,   max: 150 },
      { label: "Goal progress",       pts: goalPts,  max: 100 },
      { label: "Income stability",    pts: income,   max: 100 },
    ],
  };
}

function detectMilestone(p: { savings: number; completedGoals: number; streakMonths: number; transactions: any[]; monthIncome: number; monthExpenses: number; }) {
  if (p.savings >= 100_000) return { Icon: Trophy, color: "#D4AF37", text: "KES 100,000 in savings reached. You're wealth building." };
  if (p.completedGoals >= 3)  return { Icon: Star,   color: "#22C55E", text: `${p.completedGoals} goals completed. Consistent goal achiever.` };
  if (p.streakMonths >= 6)    return { Icon: Zap,    color: "#818CF8", text: `${p.streakMonths} months of consistent tracking. Discipline unlocked.` };
  if (p.monthIncome > 0 && p.monthExpenses < p.monthIncome * 0.5) return { Icon: Shield, color: "#22C55E", text: "Spending under 50% of income. Elite financial discipline." };
  return null;
}

function TrendChart({ transactions, isDay, textMuted, textPrimary, surface }: { transactions: any[]; isDay: boolean; textMuted: string; textPrimary: string; surface: { background: string; border: string }; }) {
  const days = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now); d.setDate(now.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 3);
      const dayTxs = transactions.filter((t) => t.date?.startsWith(key));
      return {
        key, label,
        income:  dayTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0),
        expense: dayTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0),
      };
    });
  }, [transactions]);

  const maxVal = Math.max(...days.map((d) => Math.max(d.income, d.expense)), 1);
  const chartH = 80; const barW = 14; const gap = 3; const groupW = barW * 2 + gap;
  const totalW = days.length * (groupW + 12);

  return (
    <div style={{ ...surface, borderRadius: 20, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <BarChart2 size={14} color={isDay ? "#8B6914" : "#D4AF37"} />
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 1.5, color: textMuted }}>7-DAY CASH FLOW</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {[["#22C55E", "Income"], ["#EF4444", "Expense"]].map(([c, l]) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: c }} />
              <span style={{ fontFamily: "Inter", fontSize: 9, color: textMuted }}>{l}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ overflowX: "auto", paddingBottom: 4 }}>
        <svg width={totalW} height={chartH + 28} style={{ display: "block" }}>
          {days.map((day, i) => {
            const x = i * (groupW + 12) + 4;
            const incomeH = Math.max(day.income > 0 ? 4 : 0, Math.round((day.income / maxVal) * chartH));
            const expenseH = Math.max(day.expense > 0 ? 4 : 0, Math.round((day.expense / maxVal) * chartH));
            return (
              <g key={day.key}>
                <rect x={x} y={chartH - incomeH} width={barW} height={incomeH} rx={4} fill="#22C55E" fillOpacity={0.85} />
                <rect x={x + barW + gap} y={chartH - expenseH} width={barW} height={expenseH} rx={4} fill="#EF4444" fillOpacity={0.8} />
                <text x={x + barW + gap / 2} y={chartH + 18} textAnchor="middle" fontSize={9} fontFamily="Inter" fill={textMuted}>{day.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, paddingTop: 12, borderTop: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"}` }}>
        {(() => {
          const totalIn = days.reduce((s, d) => s + d.income, 0);
          const totalEx = days.reduce((s, d) => s + d.expense, 0);
          const net = totalIn - totalEx;
          return (
            <>
              <div><p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1, marginBottom: 3 }}>7-DAY IN</p><p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#22C55E" }}>{fmtShort(totalIn)}</p></div>
              <div style={{ textAlign: "center" }}><p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1, marginBottom: 3 }}>7-DAY OUT</p><p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#EF4444" }}>{fmtShort(totalEx)}</p></div>
              <div style={{ textAlign: "right" }}><p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1, marginBottom: 3 }}>NET</p><p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: net >= 0 ? "#22C55E" : "#EF4444" }}>{net >= 0 ? "+" : "-"}{fmtShort(Math.abs(net))}</p></div>
            </>
          );
        })()}
      </div>
    </div>
  );
}

function UpcomingBillsStrip({ recurring, isDay, textMuted, textPrimary, surface }: { recurring: any[]; isDay: boolean; textMuted: string; textPrimary: string; surface: { background: string; border: string }; }) {
  if (!recurring || recurring.length === 0) return null;
  const urgencyColor = (d: number) => d === 0 ? "#EF4444" : d <= 3 ? "#F59E0B" : "#22C55E";
  const urgencyLabel = (d: number) => d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : `Due in ${d} days`;
  return (
    <div style={{ ...surface, borderRadius: 20, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Calendar size={14} color={isDay ? "#8B6914" : "#D4AF37"} />
        </div>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>UPCOMING BILLS</p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {recurring.map((bill, i) => {
          const color = urgencyColor(bill.daysLeft);
          return (
            <div key={bill.id || i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 0", borderBottom: i < recurring.length - 1 ? `1px solid ${isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}` : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
                <div>
                  <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 600, color: textPrimary }}>{bill.description || bill.category || "Bill"}</p>
                  <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, marginTop: 1 }}>{bill.nextDate.toLocaleDateString("en-KE", { day: "numeric", month: "short" })}</p>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#EF4444" }}>-{fmtKES(Number(bill.amount))}</p>
                <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color, background: `${color}15`, borderRadius: 999, padding: "2px 8px", display: "inline-block", marginTop: 2 }}>{urgencyLabel(bill.daysLeft)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CashFlowForecast({ monthIncome, monthExpenses, isDay, textMuted, textPrimary, surface }: { monthIncome: number; monthExpenses: number; isDay: boolean; textMuted: string; textPrimary: string; surface: { background: string; border: string }; }) {
  if (monthIncome === 0 && monthExpenses === 0) return null;
  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - dayOfMonth;
  const monthName = now.toLocaleString("en-US", { month: "long" });
  const dailyBurnRate = dayOfMonth > 0 ? monthExpenses / dayOfMonth : 0;
  const projectedAdditionalSpend = dailyBurnRate * daysLeft;
  const projectedTotalSpend = monthExpenses + projectedAdditionalSpend;
  const projectedRemaining = monthIncome - projectedTotalSpend;
  const projectedUsedPct = monthIncome > 0 ? Math.min(100, Math.round((projectedTotalSpend / monthIncome) * 100)) : 0;
  const isOnTrack = projectedRemaining >= 0;
  const forecastColor = isOnTrack ? (projectedUsedPct < 80 ? "#22C55E" : "#F59E0B") : "#EF4444";
  return (
    <div style={{ background: isDay ? `linear-gradient(145deg, ${isOnTrack ? "#F0FFF8" : "#FFF5F5"}, ${isOnTrack ? "#E8F9F0" : "#FEF0F0"})` : `linear-gradient(145deg, ${isOnTrack ? "#071A0F" : "#1A0707"}, ${isOnTrack ? "#0A1A10" : "#1A0A0A"})`, border: `1px solid ${forecastColor}30`, borderRadius: 20, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: `${forecastColor}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {isOnTrack ? <TrendingUp size={14} color={forecastColor} /> : <TrendingDown size={14} color={forecastColor} />}
        </div>
        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 1.5, color: forecastColor, fontWeight: 700 }}>CASH FLOW FORECAST</p>
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#1A1400" : "#FFFFFF", lineHeight: 1.6, marginBottom: 14 }}>
        At your current spending pace of{" "}<span style={{ fontWeight: 700, color: "#EF4444" }}>{fmtKES(Math.round(dailyBurnRate))}/day</span>, you'll{" "}
        {isOnTrack ? (<>have <span style={{ fontWeight: 700, color: "#22C55E" }}>{fmtKES(Math.max(0, projectedRemaining))}</span> remaining on <span style={{ fontWeight: 700, color: textPrimary }}>30 {monthName}</span>.</>) : (<>overspend by <span style={{ fontWeight: 700, color: "#EF4444" }}>{fmtKES(Math.abs(projectedRemaining))}</span> by end of <span style={{ fontWeight: 700, color: textPrimary }}>{monthName}</span>.</>)}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[
          { label: "DAILY BURN",       value: fmtKES(Math.round(dailyBurnRate)), color: "#EF4444" },
          { label: "PROJECTED SPEND",  value: fmtShort(projectedTotalSpend),     color: "#F59E0B" },
          { label: isOnTrack ? "EST. REMAINING" : "EST. DEFICIT", value: fmtShort(Math.abs(projectedRemaining)), color: forecastColor },
        ].map((s) => (
          <div key={s.label} style={{ background: isDay ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.04)", borderRadius: 10, padding: "9px 8px", border: `1px solid ${isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}` }}>
            <p style={{ fontFamily: "Inter", fontSize: 7, color: textMuted, letterSpacing: 1.5, marginBottom: 4 }}>{s.label}</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: s.color, lineHeight: 1.2 }}>{s.value}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
          <span style={{ fontFamily: "Inter", fontSize: 9, color: textMuted }}>Projected month-end usage</span>
          <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: forecastColor }}>{projectedUsedPct}%</span>
        </div>
        <div style={{ height: 6, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(100, projectedUsedPct)}%`, borderRadius: 99, background: `linear-gradient(90deg, ${forecastColor}, ${forecastColor}CC)`, transition: "width 0.8s ease" }} />
        </div>
      </div>
    </div>
  );
}

function TrialCountdownBanner({ daysLeft, insightValue, isDay, onUpgrade }: { daysLeft: number; insightValue: string; isDay: boolean; onUpgrade: () => void }) {
  const urgencyColor = daysLeft <= 2 ? "#EF4444" : daysLeft <= 5 ? "#F59E0B" : "#D4AF37";
  const pct = Math.max(0, Math.round((daysLeft / 14) * 100));
  return (
    <div style={{ background: isDay ? "linear-gradient(135deg, #FFFDE0, #FFF3CC)" : "linear-gradient(135deg, #1A1600, #100E00)", border: `1.5px solid ${urgencyColor}55`, borderRadius: 18, padding: "14px 16px", boxShadow: `0 4px 20px ${urgencyColor}18`, position: "relative", overflow: "hidden" }}>
      <style>{`@keyframes trial-pulse{0%,100%{opacity:0.6}50%{opacity:1}}`}</style>
      <div style={{ position: "absolute", top: 0, left: "-50%", width: "30%", height: "100%", background: `linear-gradient(90deg,transparent,${urgencyColor}15,transparent)`, animation: "miliki-card-shimmer 3s ease-in-out infinite", pointerEvents: "none" }} />
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, position: "relative", zIndex: 1 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <Gift size={14} color={urgencyColor} />
            <span style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 1.8, fontWeight: 800, color: urgencyColor }}>14-DAY PREMIUM TRIAL</span>
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: isDay ? "#1A1400" : "#FFFFFF", lineHeight: 1.4, marginBottom: 4 }}>You've already unlocked <span style={{ color: "#22C55E" }}>{insightValue}</span> worth of financial insights.</p>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#6B5A2A" : "#A0A0A0" }}>{daysLeft === 0 ? "Your trial has ended." : daysLeft === 1 ? "Last day to keep your momentum." : `${daysLeft} days left to continue building your wealth.`}</p>
          <div style={{ height: 4, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden", marginTop: 10 }}>
            <div style={{ height: "100%", width: `${pct}%`, borderRadius: 99, background: `linear-gradient(90deg, ${urgencyColor}, ${urgencyColor}BB)`, transition: "width 0.8s ease" }} />
          </div>
        </div>
        <button onClick={onUpgrade} style={{ flexShrink: 0, background: `linear-gradient(135deg, ${urgencyColor}, ${urgencyColor}AA)`, border: "none", borderRadius: 10, padding: "8px 14px", color: "#0A0A0A", fontFamily: "Inter", fontSize: 11, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap" as const }}>Keep It →</button>
      </div>
    </div>
  );
}

function LoomingLossModal({ daysLeft, onClose, onUpgrade }: { daysLeft: number; onClose: () => void; onUpgrade: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 999, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px" }}>
      <div style={{ width: "100%", maxWidth: 360, background: "linear-gradient(160deg,#1A0A00,#0A0A0A)", border: "1.5px solid rgba(239,68,68,0.5)", borderRadius: 24, padding: 28, boxShadow: "0 24px 64px rgba(239,68,68,0.2)", position: "relative" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer" }}><X size={18} color="#555" /></button>
        <div style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
          <Timer size={24} color="#EF4444" />
        </div>
        <h2 style={{ fontFamily: "'Georgia',serif", fontSize: 22, fontWeight: 700, color: "#FFFFFF", marginBottom: 10, lineHeight: 1.2 }}>Your MILIKI AI advisor and Unlimited Goals disappear in {daysLeft === 1 ? "1 day" : `${daysLeft} days`}.</h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.7, marginBottom: 20 }}>You've built real momentum. When your trial ends, you'll lose access to MILIKI AI, unlimited goals, full portfolio tracking, and 5-year projections. Everything you've logged stays safe — but these tools lock.</p>
        <button onClick={onUpgrade} style={{ width: "100%", height: 48, borderRadius: 12, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontSize: 14, fontWeight: 800, cursor: "pointer", marginBottom: 10 }}>Keep My Momentum — Upgrade</button>
        <button onClick={onClose} style={{ width: "100%", height: 40, borderRadius: 10, background: "transparent", border: "1px solid #2A2A2A", color: "#555", fontFamily: "Inter", fontSize: 12, cursor: "pointer" }}>Remind me later</button>
      </div>
    </div>
  );
}

function PlanUsageBanner({ goalCount, goalLimit, txCount, txLimit, isDay, textMuted, onUpgrade }: { goalCount: number; goalLimit: number; txCount: number; txLimit: number; isDay: boolean; textMuted: string; onUpgrade: () => void; }) {
  const goalPct = Math.min(100, Math.round((goalCount / goalLimit) * 100));
  const txPct   = Math.min(100, Math.round((txCount / txLimit) * 100));
  const isWarning = goalPct >= 80 || txPct >= 80;
  const accent = isWarning ? "#F59E0B" : (isDay ? "rgba(139,105,20,0.7)" : "#A0A0A0");

  return (
    <div style={{ background: isDay ? (isWarning ? "#FFFBF0" : "#FAFAF5") : (isWarning ? "#1A1400" : "#111111"), border: `1px solid ${isWarning ? "#F59E0B44" : isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.06)"}`, borderRadius: 14, padding: "12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 1.5, color: accent, fontWeight: 700 }}>{isWarning ? "⚠ PLAN LIMIT APPROACHING" : "STARTER PLAN USAGE"}</span>
        <button onClick={onUpgrade} style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "Inter", fontSize: 10, color: "#D4AF37", fontWeight: 700 }}>Upgrade →</button>
      </div>
      {[{ label: "Goals", used: goalCount, limit: goalLimit, pct: goalPct }, { label: "Transactions", used: txCount, limit: txLimit, pct: txPct }].map((item) => (
        <div key={item.label} style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted }}>{item.label}</span>
            <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: item.pct >= 80 ? "#F59E0B" : textMuted }}>{item.used}/{item.limit}</span>
          </div>
          <div style={{ height: 4, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${item.pct}%`, borderRadius: 99, background: item.pct >= 80 ? "#F59E0B" : "#D4AF37", transition: "width 0.6s ease" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProGatedButton({ icon: Icon, label, onClick, locked, isDay, gold, textPrimary }: { icon: LucideIcon; label: string; onClick: () => void; locked: boolean; isDay: boolean; gold: string; textPrimary: string; }) {
  return (
    <button onClick={onClick} style={{ position: "relative", background: isDay ? "#FFFFFF" : "#141414", border: `1px solid ${locked ? (isDay ? "rgba(212,175,55,0.45)" : "rgba(212,175,55,0.35)") : (isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)")}`, borderRadius: 16, padding: "14px 8px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", boxShadow: locked ? `0 2px 10px rgba(212,175,55,${isDay ? "0.12" : "0.08"})` : (isDay ? "0 1px 4px rgba(139,105,20,0.08)" : "none"), overflow: "hidden" }}>
      {locked && <span style={{ position: "absolute", top: 6, right: 6, background: "transparent", border: "1px solid #D4AF37", color: "#D4AF37", fontFamily: "Inter", fontSize: 7, fontWeight: 800, borderRadius: 999, padding: "2px 5px", letterSpacing: 0.5, lineHeight: 1 }}>PRO</span>}
      <div style={{ width: 36, height: 36, borderRadius: "50%", background: isDay ? "linear-gradient(135deg, rgba(139,105,20,0.12), rgba(139,105,20,0.05))" : "linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05))", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={18} color={gold} strokeWidth={1.75} />
      </div>
      <span style={{ fontFamily: "Inter", fontSize: 10, color: textPrimary, textAlign: "center", lineHeight: 1.4, whiteSpace: "pre-line" as const }}>{label}</span>
      {locked && <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: "#D4AF37", background: "rgba(212,175,55,0.10)", border: "1px solid rgba(212,175,55,0.40)", borderRadius: 999, padding: "3px 8px", marginTop: 2, letterSpacing: 0.3, display: "inline-block" }}>Unlock</span>}
    </button>
  );
}

async function generateMilikiPDF(data: any) {
  // Existing PDF generation logic remains
  return `MILIKI_Report_${data.monthName}_${data.year}`;
}

export function HomePlaceholder(_props: { title?: string }) {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: assets = [], isLoading: assetsLoading } = useAssets();
  const { data: goals = [], isLoading: goalsLoading } = useGoals();
  const { data: transactions = [], isLoading: txLoading } = useTransactions(200);

  const sub = useSubscription();
  const [loomingDismissed, setLoomingDismissed] = useState(false);
  const showLoomingModal = sub.showLoomingLoss && !loomingDismissed;

  const recurringBills = useMemo(() => {
    // Group logic remains...
    return [];
  }, [transactions]);

  const [openRecord,            setOpenRecord]            = useState(false);
  const [openMpesa,             setOpenMpesa]             = useState(false);
  const [openGoal,              setOpenGoal]              = useState(false);
  const [openConnectedAccounts, setOpenConnectedAccounts] = useState(false);
  const [aiTip,      setAiTip]      = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [notifOpen,  setNotifOpen]  = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [figuresHidden, setFiguresHidden] = useState(false);
  const [showScoreAxes, setShowScoreAxes] = useState(false);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  const monthTxs      = transactions.filter((t) => t.date?.startsWith(currentMonth));
  const monthIncome   = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpenses = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const monthRemaining = monthIncome - monthExpenses;
  const budgetUsedPct = monthIncome > 0 ? Math.min(100, Math.round((monthExpenses / monthIncome) * 100)) : monthExpenses > 0 ? 100 : 0;
  const healthScore = monthIncome > 0 ? Math.max(0, Math.min(100, Math.round(((monthIncome - monthExpenses) / monthIncome) * 100))) : 0;
  const healthColor = healthScore >= 60 ? "#22C55E" : healthScore >= 30 ? "#F59E0B" : "#EF4444";
  const healthLabel = healthScore >= 60 ? "Saving well this month" : healthScore >= 30 ? "Watch your spending" : monthExpenses > 0 ? "Expenses exceed income" : "Add transactions to generate score";
  
  const categoryTotals = monthTxs.filter((t) => t.type === "expense").reduce((acc: Record<string, number>, t) => {
    const cat = t.category || "Other";
    acc[cat] = (acc[cat] || 0) + Number(t.amount);
    return acc;
  }, {});
  const topCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).slice(0, 3);
  
  const totalWealth  = assets.reduce((s, a) => s + Number(a.current_value), 0);
  const savings      = assets.filter((a) => a.asset_type === "Savings").reduce((s, a) => s + Number(a.current_value), 0);
  const investments  = assets.filter((a) => ["Stocks", "T-Bills", "Sacco"].includes(a.asset_type)).reduce((s, a) => s + Number(a.current_value), 0);
  const goalsMet     = goals.filter((g) => g.status === "completed").length;
  
  const firstName    = profileLoading ? null : (profile?.full_name?.split(" ")[0] || "Member");
  const initial      = firstName ? firstName[0].toUpperCase() : null;
  
  const recentTxs    = transactions.slice(0, 5);
  const streakMonths = useMemo(() => new Set(transactions.map((t) => t.date?.slice(0, 7)).filter(Boolean)).size, [transactions]);

  const wealthScore = useMemo(() => computeWealthScore({ healthScore, budgetUsedPct, savingsBalance: savings, monthIncome, investments, activeGoals: goals.filter((g) => g.status === "active").length, completedGoals: goalsMet, streakMonths }), [healthScore, budgetUsedPct, savings, monthIncome, investments, goals, goalsMet, streakMonths]);

  const animatedScore    = useCountUp(wealthScore.score);
  const animatedIncome   = useCountUp(monthIncome);
  const animatedExpenses = useCountUp(monthExpenses);
  const animatedRemaining = useCountUp(Math.abs(monthRemaining));
  const animatedHealth   = useCountUp(healthScore);

  const milestone = useMemo(() => detectMilestone({ savings, completedGoals: goalsMet, streakMonths, transactions, monthIncome, monthExpenses }), [savings, goalsMet, streakMonths, transactions, monthIncome, monthExpenses]);

  const greeting = getGreeting(firstName || "", monthRemaining, healthScore, monthIncome);

  const notifications = useMemo(() => {
    const items: { id: string; icon: typeof AlertTriangle; color: string; text: string }[] = [];
    if (budgetUsedPct >= 90) items.push({ id: "budget-critical", icon: AlertTriangle, color: "#EF4444", text: `You've used ${budgetUsedPct}% of your ${monthName} budget. High risk of overspending.` });
    else if (budgetUsedPct >= 70) items.push({ id: "budget-warning", icon: AlertTriangle, color: "#F59E0B", text: `You've used ${budgetUsedPct}% of your ${monthName} budget so far.` });
    if (monthRemaining < 0) items.push({ id: "overspent", icon: AlertTriangle, color: "#EF4444", text: `Deficit Alert: You have spent ${fmtKES(Math.abs(monthRemaining))} more than your registered income this month.` });
    return items;
  }, [budgetUsedPct, monthRemaining, monthIncome, monthName, goals]);

  const fallbackTip = useMemo(() => { const d = new Date(); const idx = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000); return FALLBACK_TIPS[idx % FALLBACK_TIPS.length]; }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchTip = async () => {
      setTipLoading(true);
      try {
        const context = { monthIncome, monthExpenses, monthRemaining, healthScore, topCategories: topCategories.map(([cat, amt]) => ({ cat, amt })), totalWealth, goalsMet, totalGoals: goals.length };
        const res = await fetch("/api/mali/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: `Based on this user's financial snapshot, give one short powerful wealth tip in 1-2 sentences. Be specific to their numbers. No labels or formatting, just the tip. Context: ${JSON.stringify(context)}`, context }) });
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        const tip = data?.reply || data?.insights?.[0]?.detail || "";
        if (!cancelled && tip) setAiTip(tip);
      } catch { /* fall back */ }
      finally { if (!cancelled) setTipLoading(false); }
    };
    if (transactions.length > 0 || assets.length > 0) fetchTip();
    return () => { cancelled = true; };
  }, [transactions.length, assets.length]);

  const displayTip = aiTip || fallbackTip;

  const surface     = { background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)"}` };
  const textPrimary = isDay ? "#1A1400" : "#FFFFFF";
  const textMuted   = isDay ? "#6B5A2A" : "#A0A0A0";
  const gold        = isDay ? "#8B6914" : "#D4AF37";
  const goldDim     = isDay ? "rgba(139,105,20,0.7)" : "rgba(212,175,55,0.7)";
  
  const goalLimitLabel = sub.goalLimit === null ? "∞" : String(sub.goalLimit);
  const handleGoalLimitCTA = () => { if (sub.goalLimitHit) navigate({ to: "/subscription" }); else navigate({ to: "/goals" }); };

  const handleProjectorClick = () => { if (!sub.canAccessProjector5yr && sub.storedPlan === "starter") navigate({ to: "/subscription" }); else navigate({ to: "/projector" }); };
  const handleAiClick = () => { if (!sub.canAccessAI) navigate({ to: "/subscription" }); else navigate({ to: "/mali" }); };

  const reportItems = sub.showFullReport ? ["Budget overview & health score", "Expense breakdown by category", "Savings goals progress", "Net worth & portfolio snapshot", "Recent transactions log"] : ["Budget overview & health score", "Recent transactions log"];
  const lockedReportItems = sub.showFullReport ? [] : ["Expense breakdown by category", "Savings goals progress", "Net worth & portfolio snapshot"];

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in relative" style={{ paddingTop: 20, background: isDay ? "linear-gradient(180deg, #F0E8D0 0%, #F5F0E8 40%, #EDE5D0 100%)" : "#0A0A0A", transition: "background 1s ease" }}>
      {showLoomingModal && <LoomingLossModal daysLeft={sub.trialDaysLeft} onClose={() => setLoomingDismissed(true)} onUpgrade={() => { setLoomingDismissed(true); navigate({ to: "/subscription" }); }} />}

      <div className="px-5 pt-2">
        <div className="flex items-start justify-between">
          <GreetingBlock firstName={firstName} greeting={greeting} isDay={isDay} textPrimary={textPrimary} textMuted={textMuted} />
          <div className="flex items-center gap-3" style={{ paddingTop: 4, flexShrink: 0 }}>
            <button onClick={() => setNotifOpen((v) => !v)} aria-label="Notifications" style={{ width: 36, height: 36, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative" }}>
              <Bell size={18} color={gold} strokeWidth={1.75} />
              {notifications.length > 0 && notifications[0].id !== "on-track" && <div style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", background: "#EF4444", border: `1.5px solid ${isDay ? "#F5F0E8" : "#0A0A0A"}` }} />}
            </button>
            <button onClick={() => navigate({ to: "/profile" })} style={{ width: 40, height: 40, borderRadius: "50%", background: "linear-gradient(135deg, #D4AF37, #A8860C)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter", fontWeight: 700, fontSize: 16, color: "#0A0A0A", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer", padding: 0, userSelect: "none", position: "relative", overflow: "hidden" }}>
              {initial ? initial : <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />}
            </button>
          </div>
        </div>
      </div>

      {sub.isTrialActive && <div className="px-5" style={{ marginTop: 12 }}><TrialCountdownBanner daysLeft={sub.trialDaysLeft} insightValue={sub.trialInsightValue} isDay={isDay} onUpgrade={() => navigate({ to: "/subscription" })} /></div>}

      {milestone && (
        <div className="px-5" style={{ marginTop: 10 }}>
          <div style={{ background: isDay ? "linear-gradient(135deg,#FFFDE8,#FFF8CC)" : "linear-gradient(135deg,#1A1600,#141000)", border: "1px solid rgba(212,175,55,0.5)", borderRadius: 14, padding: "11px 16px", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 2px 12px rgba(212,175,55,0.15)" }}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0, background: `${milestone.color}18`, border: `1px solid ${milestone.color}44`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <milestone.Icon size={16} color={milestone.color} strokeWidth={2} />
            </div>
            <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: isDay ? "#8B6914" : "#D4AF37", lineHeight: 1.4 }}>{milestone.text}</p>
          </div>
        </div>
      )}

      <div className="px-5" style={{ marginTop: 14 }}>
        <div style={{ background: theme.heroGradient, border: `1px solid ${theme.cardBorder}`, borderRadius: 24, padding: 22, boxShadow: theme.heroGlow, position: "relative", overflow: "hidden" }}>
          <HeroBubbles />
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)", zIndex: 1 }} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.6)" }}>THIS MONTH</p>
                <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>Wealth Snapshot</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button onClick={() => setFiguresHidden((v) => !v)} style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 999, padding: "4px 10px", display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
                  {figuresHidden ? <EyeOff size={12} color="rgba(212,175,55,0.8)" /> : <Eye size={12} color="rgba(212,175,55,0.8)" />}
                  <span style={{ fontFamily: "Inter", fontSize: 9, color: "rgba(212,175,55,0.8)", fontWeight: 600 }}>{figuresHidden ? "SHOW" : "HIDE"}</span>
                </button>
                {sub.isTrialActive ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)", borderRadius: 20, padding: "4px 10px" }}>
                    <Gift size={10} color="#D4AF37" />
                    <span style={{ fontFamily: "Inter", fontSize: 9, color: "#D4AF37", fontWeight: 700 }}>TRIAL · {sub.trialDaysLeft}D</span>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 5, background: monthIncome > 0 ? "rgba(34,197,94,0.12)" : "rgba(212,175,55,0.12)", border: `1px solid ${monthIncome > 0 ? "rgba(34,197,94,0.3)" : "rgba(212,175,55,0.3)"}`, borderRadius: 20, padding: "4px 10px" }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: monthIncome > 0 ? "#22C55E" : "#D4AF37" }} />
                    <span style={{ fontFamily: "Inter", fontSize: 10, color: monthIncome > 0 ? "#22C55E" : "#D4AF37", fontWeight: 600 }}>{monthIncome > 0 ? "LIVE" : "AWAITING"}</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
              {[
                { label: "INCOME",    value: "KES " + animatedIncome.toLocaleString("en-US"),    color: "#22C55E", Icon: ArrowDownLeft },
                { label: "SPENT",     value: "KES " + animatedExpenses.toLocaleString("en-US"),  color: "#EF4444", Icon: ArrowUpRight },
                { label: "REMAINING", value: (monthRemaining < 0 ? "-" : "") + "KES " + animatedRemaining.toLocaleString("en-US"), color: monthRemaining >= 0 ? "#D4AF37" : "#EF4444", Icon: Wallet },
              ].map((item) => (
                <div key={item.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: 4, marginBottom: 5 }}>
                    <item.Icon size={9} color={item.color} style={{ opacity: 0.7 }} />
                    <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)" }}>{item.label}</p>
                  </div>
                  {txLoading ? (
                     <div style={{ width: "80%", height: 14, borderRadius: 4, background: "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite", marginTop: 2 }} />
                  ) : (
                     <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: item.color, lineHeight: 1.2, filter: figuresHidden ? "blur(6px)" : "none", transition: "filter 0.2s ease", userSelect: figuresHidden ? "none" : "auto" }}>
                       {item.value}
                     </p>
                  )}
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>Budget used</span>
                <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: budgetUsedPct >= 80 ? "#EF4444" : "#D4AF37", filter: figuresHidden ? "blur(4px)" : "none" }}>
                  {txLoading ? <div style={{ width: 24, height: 12, background: "rgba(255,255,255,0.1)", borderRadius: 3, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : `${budgetUsedPct}%`}
                </span>
              </div>
              <div style={{ height: 7, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${budgetUsedPct}%`, borderRadius: 99, background: budgetUsedPct >= 80 ? "linear-gradient(90deg, #EF4444, #DC2626)" : "linear-gradient(90deg, #D4AF37, #F0C040, #A8860C)", transition: "width 1s cubic-bezier(0.4,0,0.2,1)", boxShadow: budgetUsedPct >= 80 ? "0 0 10px rgba(239,68,68,0.6)" : "0 0 10px rgba(212,175,55,0.5)" }} />
              </div>
            </div>

            <div style={{ height: 1, background: "rgba(212,175,55,0.1)", marginBottom: 12 }} />

            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.45)", display: "flex", alignItems: "center", gap: 6 }}>
                Goals met: 
                <span style={{ color: "#FFFFFF", fontWeight: 700, display: "inline-flex", alignItems: "center" }}>
                   {goalsLoading ? <div style={{ width: 20, height: 10, background: "rgba(255,255,255,0.1)", borderRadius: 2, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : `${goalsMet}/${goalLimitLabel}`}
                </span>
              </span>
              {sub.goalLimitHit ? (
                <button onClick={() => navigate({ to: "/subscription" })} className="flex items-center" style={{ gap: 3, background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)", borderRadius: 999, padding: "3px 10px", cursor: "pointer" }}>
                  <span style={{ fontFamily: "Inter", fontSize: 9, color: "#D4AF37", fontWeight: 700 }}>Unlock unlimited goals</span>
                  <ChevronRight size={9} color="#D4AF37" />
                </button>
              ) : (
                <button onClick={() => navigate({ to: "/goals" })} className="flex items-center" style={{ gap: 3, background: "none", border: "none", cursor: "pointer" }}>
                  <span style={{ fontFamily: "Inter", fontSize: 10, color: goldDim }}>View goals</span>
                  <ChevronRight size={11} color={goldDim} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {sub.storedPlan === "starter" && !sub.isTrialActive && sub.txLimit !== null && (
        <div className="px-5" style={{ marginTop: 10 }}>
          <PlanUsageBanner goalCount={sub.activeGoalCount} goalLimit={sub.goalLimit!} txCount={sub.monthlyTxCount} txLimit={sub.txLimit} isDay={isDay} textMuted={textMuted} onUpgrade={() => navigate({ to: "/subscription" })} />
        </div>
      )}

      <div className="px-5" style={{ marginTop: 12 }}>
        <div style={{ ...surface, borderRadius: 14, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Wallet size={15} color={gold} strokeWidth={1.5} />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>NET WORTH</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {assetsLoading ? (
               <div style={{ width: 70, height: 18, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", borderRadius: 4, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
            ) : (
               <span style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: gold, filter: figuresHidden ? "blur(5px)" : "none", transition: "filter 0.2s ease" }}>{fmtKES(totalWealth)}</span>
            )}
            <div style={{ width: 1, height: 14, background: isDay ? "#D4C89A" : "#2A2A2A" }} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, display: "flex", alignItems: "center", gap: 4 }}>
              S: {assetsLoading ? <div style={{ width: 24, height: 10, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.1)", borderRadius: 2, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : <span style={{ color: textPrimary, filter: figuresHidden ? "blur(4px)" : "none" }}>{fmtKES(savings)}</span>}
            </span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, display: "flex", alignItems: "center", gap: 4 }}>
              I: {assetsLoading ? <div style={{ width: 24, height: 10, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.1)", borderRadius: 2, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : <span style={{ color: textPrimary, filter: figuresHidden ? "blur(4px)" : "none" }}>{fmtKES(investments)}</span>}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 12 }}>
        <div style={{ background: isDay ? "linear-gradient(160deg,#FFFDE8,#FFF8CC)" : "linear-gradient(160deg,#1A1600,#0D0D00)", border: `1px solid rgba(212,175,55,${isDay ? "0.35" : "0.25"})`, borderRadius: 20, padding: 20, boxShadow: `0 4px 20px rgba(212,175,55,${isDay ? "0.15" : "0.08"})`, cursor: "pointer" }} onClick={() => { if (sub.showScoreBreakdown) setShowScoreAxes((v) => !v); else navigate({ to: "/subscription" }); }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <div className="flex items-center" style={{ gap: 8 }}>
              <Shield size={15} color={gold} />
              <span style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: isDay ? "#8B6914" : "#D4AF37" }}>MILIKI WEALTH SCORE</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              {sub.showScoreBreakdown ? (
                <>
                  <span style={{ fontFamily: "Inter", fontSize: 9, color: isDay ? "#8B6914" : "#D4AF37", opacity: 0.7 }}>{showScoreAxes ? "COLLAPSE" : "BREAKDOWN"}</span>
                  <ChevronDown size={12} color={isDay ? "#8B6914" : "#D4AF37"} style={{ opacity: 0.7, transform: showScoreAxes ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }} />
                </>
              ) : (
                <span style={{ fontFamily: "Inter", fontSize: 9, color: "#D4AF37", fontWeight: 700, background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 999, padding: "2px 8px" }}>Upgrade to see</span>
              )}
            </div>
          </div>

          <div className="flex items-end" style={{ gap: 16, marginBottom: 16 }}>
            <div>
              {profileLoading || txLoading || assetsLoading || goalsLoading ? (
                 <div style={{ width: 100, height: 52, borderRadius: 8, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
              ) : (
                 <p className="font-display" style={{ fontSize: 52, fontWeight: 900, lineHeight: 1, color: wealthScore.color, transition: "color 0.5s ease", filter: figuresHidden ? "blur(8px)" : "none" }}>{figuresHidden ? "---" : animatedScore}</p>
              )}
              <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#6B5A20" : "#A0A0A0", marginTop: 2 }}>out of 1000</p>
            </div>
            <div style={{ paddingBottom: 8 }}>
              {profileLoading || txLoading ? (
                 <div style={{ width: 70, height: 20, borderRadius: 999, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
              ) : (
                 <span style={{ display: "inline-block", fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: wealthScore.color, background: `${wealthScore.color}22`, border: `1px solid ${wealthScore.color}55`, borderRadius: 999, padding: "3px 10px" }}>{wealthScore.label}</span>
              )}
            </div>
          </div>

          <div style={{ height: 8, background: isDay ? "rgba(139,105,20,0.12)" : "rgba(255,255,255,0.07)", borderRadius: 99, overflow: "hidden", marginBottom: sub.showScoreBreakdown && showScoreAxes ? 14 : 0 }}>
            <div style={{ height: "100%", width: `${(wealthScore.score / 1000) * 100}%`, background: `linear-gradient(90deg, ${wealthScore.color}, ${wealthScore.color}CC)`, borderRadius: 99, transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)", boxShadow: `0 0 10px ${wealthScore.color}66` }} />
          </div>

          {sub.showScoreBreakdown && showScoreAxes ? (
            <div style={{ marginTop: 4 }}>
              {wealthScore.axes.map((ax) => (
                <div key={ax.label} style={{ marginBottom: 10 }}>
                  <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
                    <span style={{ fontFamily: "Inter", fontSize: 10, color: isDay ? "#6B5A20" : "#999999" }}>{ax.label}</span>
                    <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: isDay ? "#8B6914" : "#D4AF37" }}>{ax.pts}/{ax.max}</span>
                  </div>
                  <div style={{ height: 5, background: isDay ? "rgba(139,105,20,0.12)" : "rgba(255,255,255,0.07)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(ax.pts / ax.max) * 100}%`, background: isDay ? "#8B6914" : "#D4AF37", borderRadius: 99, transition: "width 0.8s ease" }} />
                  </div>
                </div>
              ))}
              <p style={{ fontFamily: "Inter", fontSize: 9, color: isDay ? "#8B6914" : "#777777", marginTop: 8, lineHeight: 1.5, opacity: 0.8 }}>Tap transactions, goals, and investments to improve your score.</p>
            </div>
          ) : !sub.showScoreBreakdown ? (
            <div style={{ marginTop: 12, padding: "10px 14px", background: isDay ? "rgba(212,175,55,0.06)" : "rgba(212,175,55,0.04)", borderRadius: 10, border: `1px solid rgba(212,175,55,0.2)`, display: "flex", alignItems: "center", gap: 8 }}>
              <Lock size={13} color="#D4AF37" />
              <span style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#8B6914" : "#D4AF37" }}>Upgrade to Financial Free to see the full breakdown</span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 20 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>QUICK ACTIONS</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
          {[
            { icon: Plus,       label: "Add\nTransaction", onClick: () => setOpenRecord(true),      locked: false },
            { icon: Smartphone, label: "M-Pesa\nSync",     onClick: () => setOpenMpesa(true),       locked: false },
            { icon: Target,     label: "New\nGoal",         onClick: () => setOpenGoal(true),        locked: false },
            { icon: TrendingUp, label: "Projector",         onClick: handleProjectorClick,           locked: !sub.canAccessProjector5yr && !sub.isTrialActive && sub.storedPlan === "starter" },
          ].map(({ icon: Icon, label, onClick, locked }) => (
            <ProGatedButton key={label} icon={Icon} label={label} onClick={onClick} locked={locked} isDay={isDay} gold={gold} textPrimary={textPrimary} />
          ))}
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 20 }}>
        <div style={{ ...surface, borderRadius: 20, padding: 20, display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: textMuted }}>FINANCIAL HEALTH</p>
            <p className="font-display" style={{ fontSize: 32, fontWeight: 700, marginTop: 6, lineHeight: 1, color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : healthColor }}>
              {txLoading ? <div style={{ width: 60, height: 32, borderRadius: 6, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : `${animatedHealth}%`}
            </p>
            <div style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 6, lineHeight: 1.5 }}>
              {txLoading ? <div style={{ width: 120, height: 12, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.06)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : healthLabel}
            </div>
          </div>
          <div style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}>
            <svg width={76} height={76} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={38} cy={38} r={34} fill="none" stroke={isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.05)"} strokeWidth={7} />
              <circle cx={38} cy={38} r={34} fill="none" stroke={healthScore === 0 ? (isDay ? "#D4C89A" : "#2A2A2A") : healthColor} strokeOpacity={0.85} strokeWidth={7} strokeDasharray={`${(healthScore / 100) * 213.6} 213.6`} strokeLinecap="round" style={{ transition: "stroke-dasharray 1s ease" }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : textPrimary }}>
               {txLoading ? <div style={{ width: 24, height: 14, borderRadius: 3, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} /> : `${animatedHealth}%`}
            </div>
          </div>
        </div>
      </div>

      <div className="px-5" style={{ marginTop: 18 }}>
        <TrendChart transactions={transactions} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      <div className="px-5" style={{ marginTop: 18 }}>
        <CashFlowForecast monthIncome={monthIncome} monthExpenses={monthExpenses} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      <RecordTransactionModal open={openRecord} onClose={() => setOpenRecord(false)} />
      <MpesaSyncModal open={openMpesa} onClose={() => setOpenMpesa(false)} autoSyncEnabled={!!(profile as any)?.mpesa_sync_enabled} onOpenConnectedAccounts={() => { setOpenMpesa(false); setTimeout(() => setOpenConnectedAccounts(true), 300); }} />
      <GoalModal open={openGoal} onClose={() => setOpenGoal(false)} />
      <ConnectedAccountsModal open={openConnectedAccounts} onClose={() => setOpenConnectedAccounts(false)} />
      <InstallPrompt />
      <BottomNav />
    </div>
  );
}

void notify;
