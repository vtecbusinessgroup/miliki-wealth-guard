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
  ChevronDown,
  Activity,
  Wallet,
  PieChart,
  Sparkles,
  X,
  AlertTriangle,
  CheckCircle2,
  Download,
  BarChart2,
  FileText,
  Eye,
  EyeOff,
  Calendar,
  TrendingDown,
  Zap,
  Shield,
  Trophy,
  Star,
  Crown,
  Lock,
  Timer,
  Gift,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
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
import { ConnectedAccountsModal } from "./modals/SettingsModals";
import { InstallPrompt } from "./InstallPrompt";
import { useNavigate } from "@tanstack/react-router";
import { useSubscription } from "@/hooks/useSubscription";

// ─────────────────────────────────────────────────────────────────
// All helper functions and sub-components preserved exactly from
// original HomePlaceholder.tsx (bubbles, greeting, TrendChart,
// UpcomingBillsStrip, CashFlowForecast, generateMilikiPDF, etc.)
// ─────────────────────────────────────────────────────────────────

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

// ── Animated rising bubbles ──────────────────────────────────────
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
  emoji: string;
  timeLabel: string;
  accentColor: string;
  pillBg: string;
  pillBorder: string;
  pillTextColor: string;
  glowColor: string;
};

function getTimeMood(): TimeMood {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return {
    emoji: "☀️", timeLabel: "Good morning", accentColor: "#16A34A",
    pillBg: "#0A1A0D", pillBorder: "#15803D", pillTextColor: "#4ADE80",
    glowColor: "rgba(22,163,74,0.4)",
  };
  if (h >= 12 && h < 17) return {
    emoji: "🌤️", timeLabel: "Good afternoon", accentColor: "#16A34A",
    pillBg: "#0A1A0D", pillBorder: "#15803D", pillTextColor: "#4ADE80",
    glowColor: "rgba(22,163,74,0.4)",
  };
  if (h >= 17 && h < 21) return {
    emoji: "🌆", timeLabel: "Good evening", accentColor: "#D4AF37",
    pillBg: "rgba(20,14,0,0.85)", pillBorder: "rgba(212,175,55,0.5)",
    pillTextColor: "#F4D06F", glowColor: "rgba(212,175,55,0.45)",
  };
  return {
    emoji: "🌙", timeLabel: "Good night", accentColor: "#818CF8",
    pillBg: "rgba(15,12,35,0.9)", pillBorder: "rgba(129,140,248,0.5)",
    pillTextColor: "#A5B4FC", glowColor: "rgba(129,140,248,0.4)",
  };
}

function getGreeting(
  _firstName: string,
  monthRemaining: number,
  healthScore: number,
  monthIncome: number,
): { mood: TimeMood; sub: string } {
  const mood = getTimeMood();
  let sub = "Here's your financial overview.";
  if (monthIncome > 0 && monthRemaining > 0) {
    sub = `You're ${fmtKES(monthRemaining)} ahead of your spending this month.`;
  } else if (monthIncome > 0 && monthRemaining < 0) {
    sub = `Budget is ${fmtKES(Math.abs(monthRemaining))} over this month — let's course-correct.`;
  } else if (healthScore >= 80) {
    sub = "Budget is on track. Keep building.";
  } else if (monthIncome === 0) {
    sub = "Log your first income to unlock your financial dashboard.";
  }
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
  firstName: string;
  greeting: ReturnType<typeof getGreeting>;
  isDay: boolean;
  textPrimary: string;
  textMuted: string;
}

function GreetingBlock({ firstName, greeting, isDay, textPrimary, textMuted }: GreetingBlockProps) {
  const [charsVisible, setCharsVisible] = useState(false);
  const { mood, sub } = greeting;
  useEffect(() => { const t = setTimeout(() => setCharsVisible(true), 120); return () => clearTimeout(t); }, []);
  const chars = firstName.split("");
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <style>{GREETING_CSS}</style>

      {/* ── Name leads — big serif, char-by-char ── */}
      <div aria-label={firstName} style={{ display: "flex", flexWrap: "wrap" as const, gap: 0, lineHeight: 1, marginBottom: 6 }}>
        {chars.map((ch, i) => (
          <span key={i} style={{ fontFamily: "'Georgia', 'Times New Roman', serif", fontSize: 38, fontWeight: 700, letterSpacing: -1, color: i === chars.length - 1 ? mood.accentColor : textPrimary, opacity: charsVisible ? 1 : 0, animation: charsVisible ? `mg-char 0.42s cubic-bezier(0.22,1,0.36,1) both` : undefined, animationDelay: charsVisible ? `${0.18 + i * 0.055}s` : undefined }}>
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>

      {/* ── Shimmer underline sits under the name ── */}
      <div style={{ height: 2, borderRadius: 2, background: `linear-gradient(90deg, ${mood.glowColor}, ${mood.accentColor}, ${mood.glowColor})`, backgroundSize: "200% auto", animation: "mg-shimmer 2.5s linear infinite, mg-pulse-glow 3s ease-in-out infinite", marginBottom: 10, maxWidth: 80 }} />

      {/* ── Pill now reads as a tagline beneath the name ── */}
      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: mood.pillBg, border: `1.5px solid ${mood.pillBorder}`, borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingTop: 4, paddingBottom: 4, marginBottom: 9, animation: "mg-pill-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both", animationDelay: "0.3s", boxShadow: `0 2px 12px ${mood.glowColor}` }}>
        <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, fontWeight: 800, letterSpacing: 1.6, textTransform: "uppercase" as const, color: mood.pillTextColor, lineHeight: 1 }}>{mood.timeLabel}</span>
        <span style={{ fontSize: 14, animation: "mg-emoji-bounce 2.4s ease-in-out 0.6s infinite", display: "inline-block", lineHeight: 1 }}>{mood.emoji}</span>
      </div>

      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 500, color: textMuted, lineHeight: 1.55, animation: "mg-sub-in 0.5s ease both", animationDelay: "0.6s" }}>{sub}</p>
    </div>
  );
}

// ── useCountUp ───────────────────────────────────────────────────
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

// ── computeWealthScore ───────────────────────────────────────────
function computeWealthScore(p: {
  healthScore: number; budgetUsedPct: number; savingsBalance: number;
  monthIncome: number; investments: number;
  activeGoals: number; completedGoals: number; streakMonths: number;
}) {
  // Saving consistency (0-250): streak months × 30, capped
  const saving = Math.min(250, p.streakMonths * 30 + (p.monthIncome > 0 ? 20 : 0));
  // Budget discipline (0-200): invert budget usage
  const budget = p.monthIncome > 0 ? Math.max(0, Math.round(200 - (p.budgetUsedPct / 100) * 200)) : 0;
  // Emergency fund (0-200): 3-month cushion
  const emergencyTarget = p.monthIncome * 3;
  const emergency = emergencyTarget > 0 ? Math.min(200, Math.round((p.savingsBalance / emergencyTarget) * 200)) : 0;
  // Investment habit (0-150): investments as ratio to income
  const invest = p.monthIncome > 0 ? Math.min(150, Math.round((p.investments / (p.monthIncome * 12)) * 150)) : 0;
  // Goal progress (0-100)
  const goalPts = Math.min(100, p.completedGoals * 30 + p.activeGoals * 15);
  // Income stability (0-100)
  const income = Math.min(100, p.streakMonths * 10);

  const score = saving + budget + emergency + invest + goalPts + income;
  const label =
    score >= 850 ? "Excellent" :
    score >= 650 ? "Good" :
    score >= 450 ? "Fair" :
    score >= 300 ? "Needs Work" : "Critical";
  const color =
    score >= 850 ? "#22C55E" :
    score >= 650 ? "#84CC16" :
    score >= 450 ? "#F59E0B" :
    score >= 300 ? "#F97316" : "#EF4444";

  return {
    score,
    label,
    color,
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

// ── detectMilestone ──────────────────────────────────────────────
function detectMilestone(p: {
  savings: number; completedGoals: number; streakMonths: number;
  transactions: any[]; monthIncome: number; monthExpenses: number;
}) {
  if (p.savings >= 100_000) return { Icon: Trophy, color: "#D4AF37", text: "KES 100,000 in savings reached. You're wealth building." };
  if (p.completedGoals >= 3)  return { Icon: Star,   color: "#22C55E", text: `${p.completedGoals} goals completed. Consistent goal achiever.` };
  if (p.streakMonths >= 6)    return { Icon: Zap,    color: "#818CF8", text: `${p.streakMonths} months of consistent tracking. Discipline unlocked.` };
  if (p.monthIncome > 0 && p.monthExpenses < p.monthIncome * 0.5)
    return { Icon: Shield, color: "#22C55E", text: "Spending under 50% of income. Elite financial discipline." };
  return null;
}

// ── TrendChart ───────────────────────────────────────────────────
function TrendChart({ transactions, isDay, textMuted, textPrimary, surface }: {
  transactions: any[]; isDay: boolean;
  textMuted: string; textPrimary: string;
  surface: { background: string; border: string };
}) {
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

// ── UpcomingBillsStrip ───────────────────────────────────────────
function UpcomingBillsStrip({ recurring, isDay, textMuted, textPrimary, surface }: {
  recurring: any[]; isDay: boolean; textMuted: string; textPrimary: string;
  surface: { background: string; border: string };
}) {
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

// ── CashFlowForecast ─────────────────────────────────────────────
function CashFlowForecast({ monthIncome, monthExpenses, isDay, textMuted, textPrimary, surface }: {
  monthIncome: number; monthExpenses: number; isDay: boolean;
  textMuted: string; textPrimary: string; surface: { background: string; border: string };
}) {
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

// ── NEW: TrialCountdownBanner ────────────────────────────────────
function TrialCountdownBanner({
  daysLeft, insightValue, isDay, onUpgrade,
}: { daysLeft: number; insightValue: string; isDay: boolean; onUpgrade: () => void }) {
  const urgencyColor = daysLeft <= 2 ? "#EF4444" : daysLeft <= 5 ? "#F59E0B" : "#D4AF37";
  const pct = Math.max(0, Math.round((daysLeft / 14) * 100));
  return (
    <div style={{
      background: isDay
        ? "linear-gradient(135deg, #FFFDE0, #FFF3CC)"
        : "linear-gradient(135deg, #1A1600, #100E00)",
      border: `1.5px solid ${urgencyColor}55`,
      borderRadius: 18, padding: "14px 16px",
      boxShadow: `0 4px 20px ${urgencyColor}18`,
      position: "relative", overflow: "hidden",
    }}>
      <style>{`@keyframes trial-pulse{0%,100%{opacity:0.6}50%{opacity:1}}`}</style>
      {/* shimmer strip */}
      <div style={{ position: "absolute", top: 0, left: "-50%", width: "30%", height: "100%", background: `linear-gradient(90deg,transparent,${urgencyColor}15,transparent)`, animation: "miliki-card-shimmer 3s ease-in-out infinite", pointerEvents: "none" }} />

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, position: "relative", zIndex: 1 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <Gift size={14} color={urgencyColor} />
            <span style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 1.8, fontWeight: 800, color: urgencyColor }}>14-DAY PREMIUM TRIAL</span>
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: isDay ? "#1A1400" : "#FFFFFF", lineHeight: 1.4, marginBottom: 4 }}>
            You've already unlocked{" "}
            <span style={{ color: "#22C55E" }}>{insightValue}</span>{" "}
            worth of financial insights.
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#6B5A2A" : "#A0A0A0" }}>
            {daysLeft === 0
              ? "Your trial has ended."
              : daysLeft === 1
              ? "Last day to keep your momentum."
              : `${daysLeft} days left to continue building your wealth.`}
          </p>
          {/* Progress bar — depleting */}
          <div style={{ height: 4, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden", marginTop: 10 }}>
            <div style={{ height: "100%", width: `${pct}%`, borderRadius: 99, background: `linear-gradient(90deg, ${urgencyColor}, ${urgencyColor}BB)`, transition: "width 0.8s ease" }} />
          </div>
        </div>
        <button
          onClick={onUpgrade}
          style={{ flexShrink: 0, background: `linear-gradient(135deg, ${urgencyColor}, ${urgencyColor}AA)`, border: "none", borderRadius: 10, padding: "8px 14px", color: "#0A0A0A", fontFamily: "Inter", fontSize: 11, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap" as const }}
        >
          Keep It →
        </button>
      </div>
    </div>
  );
}

// ── NEW: LoomingLossModal ────────────────────────────────────────
function LoomingLossModal({ daysLeft, onClose, onUpgrade }: { daysLeft: number; onClose: () => void; onUpgrade: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 999, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px" }}>
      <div style={{ width: "100%", maxWidth: 360, background: "linear-gradient(160deg,#1A0A00,#0A0A0A)", border: "1.5px solid rgba(239,68,68,0.5)", borderRadius: 24, padding: 28, boxShadow: "0 24px 64px rgba(239,68,68,0.2)", position: "relative" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer" }}><X size={18} color="#555" /></button>
        <div style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
          <Timer size={24} color="#EF4444" />
        </div>
        <h2 style={{ fontFamily: "'Georgia',serif", fontSize: 22, fontWeight: 700, color: "#FFFFFF", marginBottom: 10, lineHeight: 1.2 }}>
          Your MILIKI AI advisor and Unlimited Goals disappear in {daysLeft === 1 ? "1 day" : `${daysLeft} days`}.
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", lineHeight: 1.7, marginBottom: 20 }}>
          You've built real momentum. When your trial ends, you'll lose access to MILIKI AI, unlimited goals, full portfolio tracking, and 5-year projections. Everything you've logged stays safe — but these tools lock.
        </p>
        <button
          onClick={onUpgrade}
          style={{ width: "100%", height: 48, borderRadius: 12, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontSize: 14, fontWeight: 800, cursor: "pointer", marginBottom: 10 }}
        >
          Keep My Momentum — Upgrade
        </button>
        <button onClick={onClose} style={{ width: "100%", height: 40, borderRadius: 10, background: "transparent", border: "1px solid #2A2A2A", color: "#555", fontFamily: "Inter", fontSize: 12, cursor: "pointer" }}>
          Remind me later
        </button>
      </div>
    </div>
  );
}

// ── NEW: PlanUsageBanner ─────────────────────────────────────────
function PlanUsageBanner({
  goalCount, goalLimit, txCount, txLimit, isDay, textMuted, onUpgrade,
}: {
  goalCount: number; goalLimit: number; txCount: number; txLimit: number;
  isDay: boolean; textMuted: string; onUpgrade: () => void;
}) {
  const goalPct = Math.min(100, Math.round((goalCount / goalLimit) * 100));
  const txPct   = Math.min(100, Math.round((txCount / txLimit) * 100));
  const isWarning = goalPct >= 80 || txPct >= 80;
  const accent = isWarning ? "#F59E0B" : (isDay ? "rgba(139,105,20,0.7)" : "#A0A0A0");

  return (
    <div style={{
      background: isDay ? (isWarning ? "#FFFBF0" : "#FAFAF5") : (isWarning ? "#1A1400" : "#111111"),
      border: `1px solid ${isWarning ? "#F59E0B44" : isDay ? "rgba(139,105,20,0.15)" : "rgba(255,255,255,0.06)"}`,
      borderRadius: 14, padding: "12px 14px",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 1.5, color: accent, fontWeight: 700 }}>
          {isWarning ? "⚠ PLAN LIMIT APPROACHING" : "STARTER PLAN USAGE"}
        </span>
        <button onClick={onUpgrade} style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "Inter", fontSize: 10, color: "#D4AF37", fontWeight: 700 }}>Upgrade →</button>
      </div>
      {[
        { label: "Goals",        used: goalCount, limit: goalLimit, pct: goalPct },
        { label: "Transactions", used: txCount,   limit: txLimit,   pct: txPct  },
      ].map((item) => (
        <div key={item.label} style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted }}>{item.label}</span>
            <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: item.pct >= 80 ? "#F59E0B" : textMuted }}>
              {item.used}/{item.limit}
            </span>
          </div>
          <div style={{ height: 4, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${item.pct}%`, borderRadius: 99, background: item.pct >= 80 ? "#F59E0B" : "#D4AF37", transition: "width 0.6s ease" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── ProGatedButton (Quick Action) ────────────────────────────────
// Locked cards show the feature fully (no blur/dim) with a gold
// outlined PRO badge in the top-right and an "Unlock" CTA at the
// bottom.  Clicking anywhere on the card triggers onClick, which
// the parent routes to /subscription when locked.
function ProGatedButton({
  icon: Icon, label, onClick, locked, isDay, gold, textPrimary,
}: {
  icon: LucideIcon; label: string; onClick: () => void;
  locked: boolean; isDay: boolean; gold: string; textPrimary: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        position: "relative",
        background: isDay ? "#FFFFFF" : "#141414",
        border: `1px solid ${locked
          ? (isDay ? "rgba(212,175,55,0.45)" : "rgba(212,175,55,0.35)")
          : (isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)")}`,
        borderRadius: 16,
        padding: "14px 8px 10px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        boxShadow: locked
          ? `0 2px 10px rgba(212,175,55,${isDay ? "0.12" : "0.08"})`
          : (isDay ? "0 1px 4px rgba(139,105,20,0.08)" : "none"),
        overflow: "hidden",
      }}
    >
      {/* ── Gold-outlined PRO badge — top-right, no overlay ── */}
      {locked && (
        <span style={{
          position: "absolute", top: 6, right: 6,
          background: "transparent",
          border: "1px solid #D4AF37",
          color: "#D4AF37",
          fontFamily: "Inter", fontSize: 7, fontWeight: 800,
          borderRadius: 999, padding: "2px 5px", letterSpacing: 0.5,
          lineHeight: 1,
        }}>
          PRO
        </span>
      )}

      {/* ── Icon circle ── */}
      <div style={{
        width: 36, height: 36, borderRadius: "50%",
        background: isDay
          ? "linear-gradient(135deg, rgba(139,105,20,0.12), rgba(139,105,20,0.05))"
          : "linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05))",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={18} color={gold} strokeWidth={1.75} />
      </div>

      {/* ── Label ── */}
      <span style={{
        fontFamily: "Inter", fontSize: 10, color: textPrimary,
        textAlign: "center", lineHeight: 1.4,
        whiteSpace: "pre-line" as const,
      }}>
        {label}
      </span>

      {/* ── Unlock CTA — only on locked cards ── */}
      {locked && (
        <span style={{
          fontFamily: "Inter", fontSize: 9, fontWeight: 700,
          color: "#D4AF37",
          background: "rgba(212,175,55,0.10)",
          border: "1px solid rgba(212,175,55,0.40)",
          borderRadius: 999, padding: "3px 8px",
          marginTop: 2, letterSpacing: 0.3,
          display: "inline-block",
        }}>
          Unlock
        </span>
      )}
    </button>
  );
}

// ── generateMilikiPDF (preserved from original) ──────────────────
async function generateMilikiPDF(data: {
  profile: any; monthName: string; year: number;
  monthIncome: number; monthExpenses: number; monthRemaining: number;
  budgetUsedPct: number; healthScore: number; healthLabel: string;
  categoryTotals: Record<string, number>; goals: any[];
  totalWealth: number; savings: number; investments: number; recentTxs: any[];
  wealthScore: number; wealthLabel: string; wealthColor: string;
  prevMonthIncome?: number; prevMonthExpenses?: number; prevMonthSavings?: number;
}) {
  const fmtP = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");
  const pct = (n: number, t: number) => t > 0 ? Math.round((n / t) * 100) : 0;
  const fullName = data.profile?.full_name || "MILIKI User";
  // Use the real miliki_id (e.g. MLK-XV0Y-FM3U) if available, else fall back to UUID slice
  const rawId = data.profile?.miliki_id || data.profile?.account_id || data.profile?.id || "";
  const accountId = rawId.includes("-") && rawId.length > 10
    ? rawId.toUpperCase()
    : rawId.slice(0, 8).toUpperCase();
  const now = new Date();
  const generatedStr = now.toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric" });
  const healthColor = data.healthScore >= 60 ? "#22C55E" : data.healthScore >= 30 ? "#F59E0B" : "#EF4444";
  const remainColor = data.monthRemaining >= 0 ? "#22C55E" : "#EF4444";
  const barColor = data.budgetUsedPct >= 80 ? "#EF4444" : data.budgetUsedPct >= 60 ? "#F59E0B" : "#22C55E";
  const savingsRate = data.monthIncome > 0 ? Math.round((data.monthRemaining / data.monthIncome) * 100) : 0;
  const topCat = Object.entries(data.categoryTotals).sort((a, b) => b[1] - a[1])[0];
  const excPoints: string[] = [];
  if (data.monthIncome > 0) excPoints.push(`Income this month: <strong>${fmtP(data.monthIncome)}</strong>`);
  if (data.budgetUsedPct <= 100) excPoints.push(`Spent within budget (${data.budgetUsedPct}% used)`);
  else excPoints.push(`<span style="color:#EF4444">Budget exceeded by ${data.budgetUsedPct - 100}%</span>`);
  excPoints.push(`Wealth Score: <strong style="color:${data.wealthColor}">${data.wealthScore} — ${data.wealthLabel}</strong>`);
  if (data.monthRemaining > 0) excPoints.push(`You saved <strong>${fmtP(data.monthRemaining)}</strong> this month`);
  if (topCat) excPoints.push(`Highest spend category: <strong>${topCat[0]}</strong> (${fmtP(topCat[1])})`);

  const recs: string[] = [];
  if (data.budgetUsedPct > 90) recs.push("🔴 Your budget is over 90% used. Identify and cut non-essential spend immediately.");
  if (savingsRate < 10 && data.monthIncome > 0) recs.push("🟡 Target saving at least 10% of your monthly income to build wealth consistently.");
  if (data.goals.length === 0) recs.push("📌 Create your first savings goal. Goal-based saving increases wealth 3x faster.");
  if (data.investments === 0) recs.push("📈 Start investing. Even KES 1,000/month in a money market fund compounds meaningfully.");
  recs.push("💡 Review your MILIKI Wealth Score breakdown to identify your highest-impact improvement area.");
  if (recs.length < 3) recs.push("✅ Keep logging every transaction. Visibility is the foundation of financial control.");

  const catEntries = Object.entries(data.categoryTotals).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const totalCat = catEntries.reduce((s, [, v]) => s + v, 0);
  const pieColors = ["#D4AF37","#22C55E","#3B82F6","#F59E0B","#EF4444","#A855F7"];
  let startAngle = -Math.PI / 2;
  const pieSlices = catEntries.map(([, amt], i) => {
    const angle = totalCat > 0 ? (amt / totalCat) * Math.PI * 2 : 0;
    const x1 = 80 + 70 * Math.cos(startAngle);
    const y1 = 80 + 70 * Math.sin(startAngle);
    startAngle += angle;
    const x2 = 80 + 70 * Math.cos(startAngle);
    const y2 = 80 + 70 * Math.sin(startAngle);
    const large = angle > Math.PI ? 1 : 0;
    const path = angle > 0 ? `M80,80 L${x1.toFixed(1)},${y1.toFixed(1)} A70,70 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z` : "";
    return `<path d="${path}" fill="${pieColors[i % pieColors.length]}" opacity="0.9"/>`;
  }).join("");
  const pieLegend = catEntries.map(([cat, amt], i) => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><div style="width:10px;height:10px;border-radius:50%;background:${pieColors[i % pieColors.length]};flex-shrink:0"></div><span style="font-size:11px;color:#444;flex:1">${cat}</span><span style="font-size:11px;font-weight:700;color:#1A1A1A">${fmtP(amt)}</span><span style="font-size:10px;color:#888;width:36px;text-align:right">${pct(amt, totalCat)}%</span></div>`).join("");
  const maxBar = Math.max(data.monthIncome, data.monthExpenses, 1);
  const incBar = Math.round((data.monthIncome / maxBar) * 120);
  const expBar = Math.round((data.monthExpenses / maxBar) * 120);
  const barChart = `<div style="display:flex;gap:16px;align-items:flex-end;margin-bottom:12px"><div style="display:flex;gap:12px;align-items:flex-end;flex:1"><div style="flex:1;text-align:center"><div style="font-size:9px;color:#22C55E;font-weight:700;margin-bottom:3px">${fmtP(data.monthIncome)}</div><div style="height:${incBar}px;background:#22C55E;border-radius:4px 4px 0 0;min-height:4px"></div><div style="font-size:9px;color:#666;margin-top:3px">Income</div></div><div style="flex:1;text-align:center"><div style="font-size:9px;color:#EF4444;font-weight:700;margin-bottom:3px">${fmtP(data.monthExpenses)}</div><div style="height:${expBar}px;background:#EF4444;border-radius:4px 4px 0 0;min-height:4px"></div><div style="font-size:9px;color:#666;margin-top:3px">Expenses</div></div></div></div>`;
  const prevInc = data.prevMonthIncome ?? 0;
  const prevExp = data.prevMonthExpenses ?? 0;
  const prevSav = data.prevMonthSavings ?? 0;
  const delta = (cur: number, prev: number) => {
    if (prev === 0) return cur > 0 ? '<span style="color:#22C55E">NEW</span>' : "—";
    const d = Math.round(((cur - prev) / prev) * 100);
    const color = d >= 0 ? "#22C55E" : "#EF4444";
    return `<span style="color:${color}">${d >= 0 ? "+" : ""}${d}%</span>`;
  };
  const goalRows = data.goals.map((g) => {
    const saved = Number(g.saved_amount); const target = Number(g.target_amount);
    const p = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
    const done = g.status === "completed";
    return `<tr><td style="font-weight:600">${g.name || "Goal"}</td><td>${fmtP(saved)}</td><td>${fmtP(target)}</td><td><div style="background:#eee;border-radius:4px;height:8px;min-width:80px"><div style="background:${done ? "#22C55E" : "#D4AF37"};width:${p}%;height:8px;border-radius:4px"></div></div><span style="font-size:10px;color:#888;margin-left:6px">${p}%</span></td><td style="color:${done ? "#22C55E" : "#D4AF37"};font-weight:700">${done ? "&#10003; DONE" : "IN PROGRESS"}</td></tr>`;
  }).join("");
  const catRows = Object.entries(data.categoryTotals).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => {
    const total = Object.values(data.categoryTotals).reduce((s, v) => s + v, 0);
    const p = total > 0 ? Math.round((amt / total) * 100) : 0;
    return `<tr><td style="font-weight:600">${cat}</td><td>${p}%</td><td style="text-align:right;font-weight:700">${fmtP(amt)}</td><td><div style="background:#eee;border-radius:3px;height:6px;min-width:60px"><div style="background:#D4AF37;width:${p}%;height:6px;border-radius:3px"></div></div></td></tr>`;
  }).join("");
  const txRows = data.recentTxs.map((t) => {
    const isInc = t.type === "income";
    return `<tr><td>${t.date || ""}</td><td>${t.description || t.category || "—"}</td><td>${t.category || "—"}</td><td style="text-align:right;font-weight:700;color:${isInc ? "#22C55E" : "#EF4444"}">${isInc ? "+" : "-"}${fmtP(Number(t.amount))}</td></tr>`;
  }).join("");

  // Fetch the MILIKI logo and convert to base64 so it embeds cleanly in the PDF
  let logoSrc = "";
  try {
    const logoRes = await fetch("/miliki-icon-512.png");
    if (logoRes.ok) {
      const blob = await logoRes.blob();
      logoSrc = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    }
  } catch { /* logo will be omitted gracefully */ }

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>MILIKI Financial Report — ${data.monthName} ${data.year}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Inter,Arial,sans-serif;font-size:13px;color:#1A1A1A;background:#f5f5f5}
    .page{width:100%;max-width:760px;margin:0 auto 24px;padding:28px 20px;position:relative;background:#fff;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,0.08)}
    @media(min-width:600px){.page{padding:40px 44px}}
    @media print{body{background:#fff}.page{box-shadow:none;border-radius:0;margin:0;max-width:100%;page-break-after:always}}
    .page-header{display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:2px solid #D4AF37;margin-bottom:20px;flex-wrap:wrap;gap:8px}
    .page-header-left{font-weight:800;font-size:12px;letter-spacing:1.2px;color:#1A1A1A}
    .page-header-right{font-size:10px;color:#888}
    .page-footer{margin-top:24px;display:flex;justify-content:space-between;font-size:9px;color:#888;border-top:1px solid #eee;padding-top:10px;flex-wrap:wrap;gap:4px}
    .section-label{font-size:9px;font-weight:800;letter-spacing:2px;color:#888;margin:18px 0 8px;text-transform:uppercase}
    .stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
    @media(max-width:400px){.stat-grid{grid-template-columns:1fr 1fr}}
    .stat-box{background:#F9F7F0;border-radius:8px;padding:10px 12px;border-left:3px solid #D4AF37}
    .stat-label{font-size:9px;color:#888;letter-spacing:1.2px;margin-bottom:5px}
    .stat-value{font-size:16px;font-weight:800;word-break:break-all}
    .bar-wrap{height:8px;background:#eee;border-radius:4px;overflow:hidden;margin-bottom:4px}
    .bar-fill{height:100%;border-radius:4px}
    table{width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px}
    th{background:#1A1A1A;color:#D4AF37;font-size:9px;padding:7px 8px;text-align:left;letter-spacing:0.5px}
    td{padding:7px 8px;border-bottom:1px solid #f0f0f0;word-break:break-word}
    tr:nth-child(even)td{background:#FAFAF8}
    .exec-box{background:#F9F7F0;border-radius:10px;padding:14px;border-left:3px solid #D4AF37;margin-bottom:14px}
    .exec-point{font-size:12px;color:#333;padding:3px 0;line-height:1.6}
    .ws-card{background:linear-gradient(135deg,#1A1600,#0A0A0A);border-radius:10px;padding:16px;color:#fff;margin-bottom:14px}
    .ws-number{font-size:40px;font-weight:900;line-height:1}
    .ws-label{font-size:10px;color:#888;margin-top:3px}
    .rec-item{padding:9px 12px;margin-bottom:7px;background:#F9F9F9;border-radius:7px;font-size:12px;color:#333;line-height:1.6;border-left:3px solid #D4AF37}
    .cover-footer-text{font-size:9px;color:rgba(212,175,55,0.6);letter-spacing:1.2px}
    .no-print{}
    @media print{.no-print{display:none}}
    .two-col{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    @media(max-width:420px){.two-col{grid-template-columns:1fr}}
  </style></head><body>
  <div class="page" style="background:linear-gradient(160deg,#1A1600,#0A0A0A,#050500);display:flex;flex-direction:column;justify-content:space-between;min-height:520px">
    <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:16px;border-bottom:1px solid rgba(212,175,55,0.3);flex-wrap:wrap;gap:8px">
      <div style="display:flex;align-items:center;gap:10px">${logoSrc ? `<img src="${logoSrc}" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(212,175,55,0.4);object-fit:contain;background:#000" alt="MILIKI"/>` : `<div style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(212,175,55,0.4);background:linear-gradient(135deg,#1A1600,#0A0A0A);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:900;color:#D4AF37">M</div>`}<div><div style="font-size:10px;font-weight:900;letter-spacing:2.5px;color:#D4AF37">MILIKI</div><div style="font-size:8px;color:rgba(212,175,55,0.5);letter-spacing:1px">WEALTH GUARD</div></div></div>
      <div style="text-align:right"><div style="font-size:8px;color:rgba(212,175,55,0.5);letter-spacing:1px">REPORT GENERATED</div><div style="font-size:10px;color:#D4AF37;margin-top:2px">${generatedStr}</div></div>
    </div>
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 0">
      <div style="font-size:9px;color:rgba(212,175,55,0.5);letter-spacing:2.5px;margin-bottom:14px">PERSONAL FINANCIAL REPORT</div>
      <div style="font-size:44px;font-weight:900;color:#FFFFFF;line-height:1.1;margin-bottom:6px">${data.monthName}</div>
      <div style="font-size:26px;font-weight:700;color:#D4AF37;margin-bottom:20px">${data.year}</div>
      <div style="font-size:11px;color:rgba(255,255,255,0.5);letter-spacing:2px;margin-bottom:6px">PREPARED FOR</div>
      <div style="font-size:20px;font-weight:700;color:#FFFFFF;margin-bottom:5px">${fullName}</div>
      <div style="font-size:9px;color:rgba(212,175,55,0.4);letter-spacing:1px">Account #${accountId}</div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:16px;border-top:1px solid rgba(212,175,55,0.3);flex-wrap:wrap;gap:4px">
      <div class="cover-footer-text">PRIVATE &amp; CONFIDENTIAL — PREPARED FOR ${fullName.toUpperCase()}</div>
      <div class="cover-footer-text">PAGE 1 OF 4</div>
    </div>
  </div>
  <div class="page">
    <div class="page-header"><div class="page-header-left">EXECUTIVE SUMMARY &amp; KEY METRICS</div><div class="page-header-right">${data.monthName} ${data.year} · MILIKI Financial Report</div></div>
    <div class="no-print" style="margin-bottom:20px;text-align:right"><button onclick="window.parent.postMessage({type:'MILIKI_SAVE_PDF'},'*')" style="background:linear-gradient(135deg,#D4AF37,#A8860C);color:#000;border:none;padding:11px 26px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;font-family:Inter,Arial,sans-serif">&#8595; Save as PDF</button><p style="font-size:10px;color:#888;margin-top:5px;font-family:Inter,Arial,sans-serif">Saves the report to your phone</p></div>
    <div class="section-label">AI EXECUTIVE SUMMARY</div><div class="exec-box">${excPoints.map((p) => `<div class="exec-point">${p}</div>`).join("")}</div>
    <div class="section-label">MONTHLY BUDGET OVERVIEW</div>
    <div class="stat-grid"><div class="stat-box"><div class="stat-label">INCOME</div><div class="stat-value" style="color:#22C55E">${fmtP(data.monthIncome)}</div></div><div class="stat-box"><div class="stat-label">SPENT</div><div class="stat-value" style="color:#EF4444">${fmtP(data.monthExpenses)}</div></div><div class="stat-box"><div class="stat-label">REMAINING</div><div class="stat-value" style="color:${remainColor}">${fmtP(Math.max(0, data.monthRemaining))}</div></div></div>
    <div style="font-size:11px;color:#666;margin-bottom:5px">Budget used: <strong>${data.budgetUsedPct}%</strong> &nbsp;|&nbsp; Savings rate: <strong style="color:${savingsRate >= 10 ? "#22C55E" : "#EF4444"}">${savingsRate}%</strong></div>
    <div class="bar-wrap"><div class="bar-fill" style="width:${data.budgetUsedPct}%;background:${barColor}"></div></div>
    <div class="section-label">MILIKI WEALTH SCORE</div>
    <div class="ws-card"><div style="display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:center"><div><div class="ws-number" style="color:${data.wealthColor}">${data.wealthScore}</div><div class="ws-label">out of 1000</div><div style="margin-top:8px;font-size:11px;font-weight:700;color:${data.wealthColor};background:${data.wealthColor}22;border:1px solid ${data.wealthColor}44;border-radius:999px;padding:3px 12px;display:inline-block">${data.wealthLabel}</div></div><div><div class="bar-wrap" style="height:12px"><div class="bar-fill" style="width:${(data.wealthScore / 1000) * 100}%;background:${data.wealthColor}"></div></div><div style="font-size:10px;color:#888;margin-top:6px">${data.wealthScore} / 1000 — ${data.wealthLabel}</div></div></div></div>
    <div class="section-label">FINANCIAL HEALTH SCORE</div>
    <div class="health-row"><div><div class="health-score" style="color:${healthColor}">${data.healthScore}%</div><div class="health-label">${data.healthLabel}</div></div><div style="flex:1"><div class="bar-wrap" style="height:12px"><div class="bar-fill" style="width:${data.healthScore}%;background:${healthColor}"></div></div></div></div>
    <div class="page-footer"><div class="page-footer-conf">Private &amp; Confidential — ${fullName}</div><div>MILIKI by VTEC Business Group · vtecgroup.co.ke &nbsp;|&nbsp; Page 1 of 4</div></div>
  </div>
  <div class="page">
    <div class="page-header"><div class="page-header-left">SPENDING ANALYSIS</div><div class="page-header-right">${data.monthName} ${data.year} · MILIKI Financial Report</div></div>
    <div class="section-label">MONTH-OVER-MONTH COMPARISON</div>
    <table><tr><th>Metric</th><th>This Month</th><th>Last Month</th><th>Change</th></tr><tr><td style="font-weight:600">Income</td><td style="color:#22C55E">${fmtP(data.monthIncome)}</td><td>${fmtP(prevInc)}</td><td>${delta(data.monthIncome, prevInc)}</td></tr><tr><td style="font-weight:600">Expenses</td><td style="color:#EF4444">${fmtP(data.monthExpenses)}</td><td>${fmtP(prevExp)}</td><td>${delta(data.monthExpenses, prevExp)}</td></tr><tr><td style="font-weight:600">Savings</td><td style="color:${data.monthRemaining >= 0 ? "#22C55E" : "#EF4444"}">${fmtP(Math.max(0, data.monthRemaining))}</td><td>${fmtP(prevSav)}</td><td>${delta(Math.max(0, data.monthRemaining), prevSav)}</td></tr></table>
    <div class="section-label">INCOME VS EXPENSES</div>${barChart}
    <div class="section-label">EXPENSE BREAKDOWN BY CATEGORY</div>
    ${catRows ? `<table><tr><th>Category</th><th>%</th><th style="text-align:right">Amount</th></tr>${catRows}</table>` : `<p style="color:#888;font-size:12px">No expense data for this month.</p>`}
    <div style="overflow-x:auto"><svg width="100%" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" style="max-width:160px;display:block;margin:0 auto 8px">${pieSlices}<circle cx="80" cy="80" r="30" fill="#fff"/><text x="80" y="84" text-anchor="middle" font-size="10" fill="#888">Spend</text></svg></div>
    <div style="margin-bottom:12px">${pieLegend}</div>
    <div class="page-footer"><div>Private &amp; Confidential — ${fullName}</div><div>MILIKI by VTEC Business Group · vtecgroup.co.ke &nbsp;|&nbsp; Page 2 of 4</div></div>
  </div>
  <div class="page">
    <div class="page-header"><div class="page-header-left">GOALS &amp; RECOMMENDATIONS</div><div class="page-header-right">${data.monthName} ${data.year} · MILIKI Financial Report</div></div>
    ${goalRows ? `<div class="section-label">SAVINGS GOALS PROGRESS</div><table><tr><th>Goal</th><th>Saved</th><th>Target</th><th>Progress</th><th>Status</th></tr>${goalRows}</table>` : ""}
    <div class="section-label">RECOMMENDED NEXT STEPS</div>${recs.map((r) => `<div class="rec-item">${r}</div>`).join("")}
    <div class="section-label">WEALTH OUTLOOK</div>
    <div class="ws-card" style="margin-bottom:16px"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;text-align:center"><div><div style="font-size:10px;color:#888;letter-spacing:1.5px;margin-bottom:8px">6-MONTH PROJECTION</div><div style="font-size:20px;font-weight:800;color:#D4AF37">${fmtP(data.totalWealth + Math.max(0, data.monthRemaining) * 6)}</div><div style="font-size:10px;color:#666;margin-top:4px">If current pace holds</div></div><div><div style="font-size:10px;color:#888;letter-spacing:1.5px;margin-bottom:8px">12-MONTH PROJECTION</div><div style="font-size:20px;font-weight:800;color:#D4AF37">${fmtP(data.totalWealth + Math.max(0, data.monthRemaining) * 12)}</div><div style="font-size:10px;color:#666;margin-top:4px">If current pace holds</div></div><div><div style="font-size:10px;color:#888;letter-spacing:1.5px;margin-bottom:8px">EMERGENCY FUND</div><div style="font-size:20px;font-weight:800;color:${data.savings >= data.monthIncome * 3 ? "#22C55E" : "#F59E0B"}">${data.savings >= data.monthIncome * 3 ? "&#10003; FUNDED" : Math.round((data.savings / Math.max(1, data.monthIncome * 3)) * 100) + "%"}</div><div style="font-size:10px;color:#666;margin-top:4px">Target: ${fmtP(data.monthIncome * 3)}</div></div></div></div>
    <div style="background:#F9F7F0;border-radius:10px;padding:14px 18px;border-left:3px solid #D4AF37"><p style="font-size:10px;color:#888;line-height:1.7"><strong style="color:#D4AF37">MILIKI</strong> by VTEC Business Group · vtecgroup.co.ke<br/>This report is generated from your personal financial data for informational purposes only. MILIKI does not provide regulated financial advice. Past trends are not guaranteed to continue. Data is processed locally on your device.<br/><strong>Private &amp; Confidential</strong> — Prepared exclusively for ${fullName} · Report ID: #MK-${accountId}-${data.monthName.slice(0,3).toUpperCase()}${data.year}</p></div>
    <div class="page-footer"><div>Private &amp; Confidential — ${fullName}</div><div>MILIKI by VTEC Business Group · vtecgroup.co.ke &nbsp;|&nbsp; Page 3 of 4</div></div>
  </div>
  <div class="page">
    <div class="page-header"><div class="page-header-left">PORTFOLIO &amp; TRANSACTIONS</div><div class="page-header-right">${data.monthName} ${data.year} · MILIKI Financial Report</div></div>
    <div class="section-label">PORTFOLIO &amp; NET WORTH</div>
    <div class="stat-grid"><div class="stat-box"><div class="stat-label">NET WORTH</div><div class="stat-value" style="color:#D4AF37">${fmtP(data.totalWealth)}</div></div><div class="stat-box"><div class="stat-label">SAVINGS</div><div class="stat-value" style="color:#22C55E">${fmtP(data.savings)}</div></div><div class="stat-box"><div class="stat-label">INVESTMENTS</div><div class="stat-value" style="color:#3B82F6">${fmtP(data.investments)}</div></div></div>
    ${txRows ? `<div class="section-label">RECENT TRANSACTIONS</div><table><tr><th>Date</th><th>Description</th><th>Category</th><th style="text-align:right">Amount</th></tr>${txRows}</table>` : ""}
    <div style="margin-top:32px;padding:14px 18px;background:#f9f9f9;border-radius:10px;border-left:3px solid #D4AF37"><p style="font-size:10px;color:#888;line-height:1.7"><strong style="color:#D4AF37">MILIKI</strong> by VTEC Business Group · vtecgroup.co.ke<br/>This report is generated from your personal financial data for informational purposes only.</p></div>
    <div class="page-footer"><div>Private &amp; Confidential — ${fullName}</div><div>MILIKI by VTEC Business Group · vtecgroup.co.ke &nbsp;|&nbsp; Page 4 of 4</div></div>
  </div>
  </body></html>`;

  // Return the HTML string — the caller renders it in an inline overlay.
  // This works on both native Capacitor WebView and browser without any extra plugins.
  return html;
}

// ═══════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════
export function HomePlaceholder(_props: { title?: string }) {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const { data: profile } = useProfile();
  const { data: assets = [] } = useAssets();
  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(200);

  // ── Subscription state ──────────────────────────────────────────
  const sub = useSubscription();
  const [loomingDismissed, setLoomingDismissed] = useState(false);
  const showLoomingModal = sub.showLoomingLoss && !loomingDismissed;

  // ── Recurring bills ─────────────────────────────────────────────
  const recurringBills = useMemo(() => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const todayDay = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const pastExpenses = transactions.filter((t) => t.type === "expense" && t.date && !t.date.startsWith(currentMonth));
    const grouped: Record<string, { count: number; days: number[]; amount: number; label: string }> = {};
    for (const t of pastExpenses) {
      const key = (t.description || t.category || "Bill").toLowerCase().trim();
      if (!grouped[key]) grouped[key] = { count: 0, days: [], amount: Number(t.amount), label: t.description || t.category || "Bill" };
      grouped[key].count++;
      grouped[key].days.push(new Date(t.date).getDate());
      grouped[key].amount = Number(t.amount);
    }
    return Object.values(grouped)
      .filter((g) => g.count >= 2)
      .map((g) => {
        const avgDay = Math.round(g.days.reduce((s, d) => s + d, 0) / g.days.length);
        const dueDay = Math.min(avgDay, daysInMonth);
        const daysLeft = dueDay - todayDay;
        return { id: g.label, description: g.label, amount: g.amount, daysLeft, nextDate: new Date(now.getFullYear(), now.getMonth(), dueDay), type: "expense" };
      })
      .filter((b) => b.daysLeft >= 0 && b.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 4);
  }, [transactions]);

  const [openRecord,            setOpenRecord]            = useState(false);
  const [openMpesa,             setOpenMpesa]             = useState(false);
  const [openGoal,              setOpenGoal]              = useState(false);
  const [openConnectedAccounts, setOpenConnectedAccounts] = useState(false);
  const [aiTip,      setAiTip]      = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [notifOpen,  setNotifOpen]  = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfReady,   setPdfReady]   = useState(false);
  const [pdfHtml,    setPdfHtml]    = useState<string>("");


  const [figuresHidden, setFiguresHidden] = useState(false);
  const [showScoreAxes, setShowScoreAxes] = useState(false);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  // ── Derived metrics ─────────────────────────────────────────────
  const monthTxs      = transactions.filter((t) => t.date?.startsWith(currentMonth));
  const monthIncome   = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpenses = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const monthRemaining = monthIncome - monthExpenses;
  const budgetUsedPct = monthIncome > 0
    ? Math.min(100, Math.round((monthExpenses / monthIncome) * 100))
    : monthExpenses > 0 ? 100 : 0;
  const healthScore = monthIncome > 0
    ? Math.max(0, Math.min(100, Math.round(((monthIncome - monthExpenses) / monthIncome) * 100)))
    : 0;
  const healthColor = healthScore >= 60 ? "#22C55E" : healthScore >= 30 ? "#F59E0B" : "#EF4444";
  const healthLabel = healthScore >= 60
    ? "Saving well this month"
    : healthScore >= 30 ? "Watch your spending"
    : monthExpenses > 0 ? "Expenses exceed income"
    : "Add transactions to generate score";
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
  const firstName    = (profile?.full_name || "Friend").split(" ")[0];
  const initial      = firstName[0]?.toUpperCase() ?? "M";
  const recentTxs    = transactions.slice(0, 5);
  const streakMonths = useMemo(() => new Set(transactions.map((t) => t.date?.slice(0, 7)).filter(Boolean)).size, [transactions]);

  const wealthScore = useMemo(() => computeWealthScore({
    healthScore, budgetUsedPct, savingsBalance: savings, monthIncome, investments,
    activeGoals: goals.filter((g) => g.status === "active").length,
    completedGoals: goalsMet, streakMonths,
  }), [healthScore, budgetUsedPct, savings, monthIncome, investments, goals, goalsMet, streakMonths]);

  const animatedScore    = useCountUp(wealthScore.score);
  const animatedIncome   = useCountUp(monthIncome);
  const animatedExpenses = useCountUp(monthExpenses);
  const animatedRemaining = useCountUp(Math.abs(monthRemaining));
  const animatedHealth   = useCountUp(healthScore);

  const milestone = useMemo(() => detectMilestone({ savings, completedGoals: goalsMet, streakMonths, transactions, monthIncome, monthExpenses }), [savings, goalsMet, streakMonths, transactions, monthIncome, monthExpenses]);

  const greeting = getGreeting(firstName, monthRemaining, healthScore, monthIncome);

  const notifications = useMemo(() => {
    const items: { id: string; icon: typeof AlertTriangle; color: string; text: string }[] = [];
    if (budgetUsedPct >= 90) items.push({ id: "budget-critical", icon: AlertTriangle, color: "#EF4444", text: `You've used ${budgetUsedPct}% of your ${monthName} budget. High risk of overspending.` });
    else if (budgetUsedPct >= 70) items.push({ id: "budget-warning", icon: AlertTriangle, color: "#F59E0B", text: `You've used ${budgetUsedPct}% of your ${monthName} budget so far.` });
    if (monthRemaining < 0) items.push({ id: "overspent", icon: AlertTriangle, color: "#EF4444", text: `Deficit Alert: You have spent ${fmtKES(Math.abs(monthRemaining))} more than your registered income this month.` });
    const dueSoonGoals = goals.filter((g) => { if (g.status === "completed" || !g.target_date) return false; const daysLeft = (new Date(g.target_date).getTime() - Date.now()) / 86400000; return daysLeft >= 0 && daysLeft <= 7; });
    dueSoonGoals.forEach((g) => items.push({ id: `goal-${g.id}`, icon: Target, color: "#D4AF37", text: `Goal Target: "${g.title}" is scheduled for completion in less than 7 days.` }));
    if (items.length === 0 && monthIncome > 0) items.push({ id: "on-track", icon: CheckCircle2, color: "#22C55E", text: `Excellent discipline. Your ${monthName} cashflow is completely healthy.` });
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

  // postMessage listener — receives "Save as PDF" signal from the iframe report viewer.
  // Uses a ref so the handler always sees the latest pdfHtml without stale closures.
  const pdfHtmlRef = useRef<string>("");
  useEffect(() => { pdfHtmlRef.current = pdfHtml; }, [pdfHtml]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type !== "MILIKI_SAVE_PDF") return;
      const html = pdfHtmlRef.current;
      if (!html) return;
      try {
        const blob = new Blob([html], { type: "text/html;charset=utf-8" });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement("a");
        a.href     = url;
        a.download = `MILIKI_Report.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } catch {
        const url = "data:text/html;charset=utf-8," + encodeURIComponent(html);
        window.open(url, "_blank");
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []); // empty deps — ref keeps it fresh, no TDZ risk

    const handleDownloadPDF = async () => {
    setPdfLoading(true);
    try {
      const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMonthStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
      const prevTxs = transactions.filter((t) => t.date?.startsWith(prevMonthStr));
      const prevMonthIncome   = prevTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
      const prevMonthExpenses = prevTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
      const prevMonthSavings  = Math.max(0, prevMonthIncome - prevMonthExpenses);
      const reportHtml = await generateMilikiPDF({
        profile, monthName, year: now.getFullYear(),
        monthIncome, monthExpenses, monthRemaining,
        budgetUsedPct, healthScore, healthLabel,
        categoryTotals, goals, totalWealth, savings, investments,
        recentTxs: transactions.slice(0, 20),
        wealthScore: wealthScore.score, wealthLabel: wealthScore.label, wealthColor: wealthScore.color,
        prevMonthIncome, prevMonthExpenses, prevMonthSavings,
      });
      setPdfHtml(reportHtml);
      setPdfReady(true);
    } catch (e: any) {
      notify.warning("Could not generate report. Please try again.");
    } finally { setPdfLoading(false); }
  };

  const surface     = { background: isDay ? "#FFFFFF" : "#111111", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)"}` };
  const textPrimary = isDay ? "#1A1400" : "#FFFFFF";
  const textMuted   = isDay ? "#6B5A2A" : "#A0A0A0";
  const gold        = isDay ? "#8B6914" : "#D4AF37";
  const goldDim     = isDay ? "rgba(139,105,20,0.7)" : "rgba(212,175,55,0.7)";
  const fig = (val: string) => figuresHidden ? "••••••" : val;

  // ── Dynamic goal limit label for hero card ──────────────────────
  const goalLimitLabel = sub.goalLimit === null ? "∞" : String(sub.goalLimit);
  const handleGoalLimitCTA = () => {
    if (sub.goalLimitHit) navigate({ to: "/subscription" });
    else navigate({ to: "/goals" });
  };

  // ── Quick action gating ─────────────────────────────────────────
  const handleProjectorClick = () => {
    if (!sub.canAccessProjector5yr && sub.effectivePlan === "starter") navigate({ to: "/subscription" });
    else navigate({ to: "/projector" });
  };
  const handleAiClick = () => {
    if (!sub.canAccessAI) navigate({ to: "/subscription" });
    else navigate({ to: "/mali" });
  };

  // ── Report items based on plan ──────────────────────────────────
  const reportItems = sub.showFullReport
    ? ["Budget overview & health score", "Expense breakdown by category", "Savings goals progress", "Net worth & portfolio snapshot", "Recent transactions log"]
    : ["Budget overview & health score", "Recent transactions log"];
  const lockedReportItems = sub.showFullReport
    ? []
    : ["Expense breakdown by category", "Savings goals progress", "Net worth & portfolio snapshot"];

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in relative"
      style={{ paddingTop: 20, background: isDay ? "linear-gradient(180deg, #F0E8D0 0%, #F5F0E8 40%, #EDE5D0 100%)" : "#0A0A0A", transition: "background 1s ease" }}
    >
      {/* ── Looming-loss modal (2 days remaining) ──────────────── */}
      {showLoomingModal && (
        <LoomingLossModal
          daysLeft={sub.trialDaysLeft}
          onClose={() => setLoomingDismissed(true)}
          onUpgrade={() => { setLoomingDismissed(true); navigate({ to: "/subscription" }); }}
        />
      )}

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="px-5 pt-2">
        <div className="flex items-start justify-between">
          <GreetingBlock firstName={firstName} greeting={greeting} isDay={isDay} textPrimary={textPrimary} textMuted={textMuted} />
          <div className="flex items-center gap-3" style={{ paddingTop: 4, flexShrink: 0 }}>
            <button onClick={() => setNotifOpen((v) => !v)} aria-label="Notifications" style={{ width: 36, height: 36, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative" }}>
              <Bell size={18} color={gold} strokeWidth={1.75} />
              {notifications.length > 0 && notifications[0].id !== "on-track" && (
                <div style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", background: "#EF4444", border: `1.5px solid ${isDay ? "#F5F0E8" : "#0A0A0A"}` }} />
              )}
            </button>
            <button onClick={() => navigate({ to: "/profile" })} style={{ position: "relative", width: 40, height: 40, borderRadius: "50%", background: "none", border: "none", cursor: "pointer", padding: 0, userSelect: "none", flexShrink: 0 }}>
                <style>{`
                  @keyframes av-ring-pulse{0%,100%{box-shadow:0 0 0 0px rgba(212,175,55,0.45),0 0 0 2px rgba(212,175,55,0.12),0 0 10px rgba(212,175,55,0.18)}50%{box-shadow:0 0 0 4px rgba(212,175,55,0.22),0 0 0 7px rgba(212,175,55,0.07),0 0 18px rgba(212,175,55,0.32)}}
                  @keyframes av-shimmer{0%{transform:translateX(-110%) skewX(-15deg)}100%{transform:translateX(210%) skewX(-15deg)}}
                  @keyframes av-fade-in{from{opacity:0;transform:scale(0.8)}to{opacity:1;transform:scale(1)}}
                  @keyframes av-glow{0%,100%{filter:drop-shadow(0 0 0px rgba(212,175,55,0))}50%{filter:drop-shadow(0 0 6px rgba(212,175,55,0.6))}}
                `}</style>
                {/* Pulsing ring wrapper */}
                <div style={{ position: "absolute", inset: 0, borderRadius: "50%", animation: "av-ring-pulse 2.6s ease-in-out infinite", pointerEvents: "none" }} />
                {/* Gold circle with shimmer sweep and glow */}
                <div style={{
                  width: 40, height: 40, borderRadius: "50%", overflow: "hidden", position: "relative",
                  background: "linear-gradient(135deg, #D4AF37, #F0C040, #A8860C)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  border: "1.5px solid rgba(212,175,55,0.55)",
                  animation: "av-fade-in 0.5s cubic-bezier(0.34,1.56,0.64,1) both, av-glow 3s ease-in-out 1s infinite",
                }}>
                  {/* Shimmer sweep */}
                  <div style={{ position: "absolute", top: 0, bottom: 0, width: "45%", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent)", animation: "av-shimmer 2.6s ease-in-out 0.6s infinite", pointerEvents: "none" }} />
                  {/* Initial letter — always visible, no photo */}
                  <span style={{ fontFamily: "Inter", fontWeight: 800, fontSize: 16, color: "#0A0A0A", lineHeight: 1, position: "relative", zIndex: 1, letterSpacing: -0.5 }}>{initial}</span>
                </div>
              </button>
          </div>
        </div>

        {notifOpen && (
          <div className="fixed top-[88px] right-4 w-[calc(100vw-32px)] max-w-[340px] z-50" style={{ background: isDay ? "#FFFFFF" : "#141414", border: `1px solid ${isDay ? "rgba(139,105,20,0.25)" : "rgba(212,175,55,0.25)"}`, borderRadius: 20, padding: 16, boxShadow: isDay ? "0 12px 40px -8px rgba(139,105,20,0.3)" : "0 16px 40px -8px rgba(0,0,0,0.8)" }}>
            <div className="flex items-center justify-between pb-3 mb-3" style={{ borderBottom: `1px solid ${isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}` }}>
              <div className="flex items-center gap-1.5"><Bell size={14} color={gold} /><span style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.2, color: textMuted, fontWeight: 700 }}>BUDGET &amp; GOALS</span></div>
              <button onClick={() => setNotifOpen(false)} style={{ border: "none", background: "none", cursor: "pointer" }}><X size={15} color={textMuted} /></button>
            </div>
            <div className="flex flex-col gap-2.5 max-h-[280px] overflow-y-auto">
              {notifications.map((n) => {
                const NIcon = n.icon;
                return (
                  <div key={n.id} className="flex gap-3 items-start p-2.5 rounded-xl" style={{ background: "transparent" }}>
                    <div className="p-1.5 rounded-lg mt-0.5 flex-shrink-0" style={{ background: `${n.color}18` }}><NIcon size={16} color={n.color} /></div>
                    <p style={{ fontFamily: "Inter", fontSize: 12, color: textPrimary, lineHeight: 1.4 }}>{n.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Trial Countdown Banner (TOP — only for trial users) ─ */}
      {sub.isTrialActive && (
        <div className="px-5" style={{ marginTop: 12 }}>
          <TrialCountdownBanner
            daysLeft={sub.trialDaysLeft}
            insightValue={sub.trialInsightValue}
            isDay={isDay}
            onUpgrade={() => navigate({ to: "/subscription" })}
          />
        </div>
      )}

      {/* ── Milestone ──────────────────────────────────────────── */}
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

      {/* ── THIS MONTH hero card ────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 14 }}>
        <div style={{ background: theme.heroGradient, border: `1px solid ${theme.cardBorder}`, borderRadius: 24, padding: 22, boxShadow: theme.heroGlow, position: "relative", overflow: "hidden" }}>
          <HeroBubbles />
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)", zIndex: 1 }} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
              <div>
                <style>{`
                  @keyframes ws-month-shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
                  @keyframes ws-month-fade{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}
                  @keyframes ws-underline-pulse{0%,100%{opacity:0.45;transform:scaleX(0.7)}50%{opacity:1;transform:scaleX(1)}}
                `}</style>
                {/* Real month name replaces "THIS MONTH" — same position, animated */}
                <p style={{
                  fontFamily: "Inter", fontSize: 10, letterSpacing: 3, fontWeight: 700,
                  background: "linear-gradient(90deg, rgba(212,175,55,0.5), rgba(240,192,64,0.9), rgba(212,175,55,0.5))",
                  backgroundSize: "200% auto",
                  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                  animation: "ws-month-shimmer 2.8s linear infinite, ws-month-fade 0.4s ease both",
                  display: "inline-block",
                }}>{monthName.toUpperCase()}</p>
                <div style={{
                  height: 1, borderRadius: 1, maxWidth: 40, marginBottom: 3,
                  background: "linear-gradient(90deg, rgba(212,175,55,0.3), rgba(212,175,55,0.7), rgba(212,175,55,0.3))",
                  animation: "ws-underline-pulse 2.8s ease-in-out infinite",
                  transformOrigin: "left",
                }} />
                {/* Wealth Snapshot — exactly as original */}
                <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>Wealth Snapshot</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button onClick={() => setFiguresHidden((v) => !v)} style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 999, padding: "4px 10px", display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
                  {figuresHidden ? <EyeOff size={12} color="rgba(212,175,55,0.8)" /> : <Eye size={12} color="rgba(212,175,55,0.8)" />}
                  <span style={{ fontFamily: "Inter", fontSize: 9, color: "rgba(212,175,55,0.8)", fontWeight: 600 }}>{figuresHidden ? "SHOW" : "HIDE"}</span>
                </button>
                {/* Trial pill OR Live/Awaiting badge */}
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

            {/* Income / Spent / Remaining */}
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
                  <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: item.color, lineHeight: 1.2, filter: figuresHidden ? "blur(6px)" : "none", transition: "filter 0.2s ease", userSelect: figuresHidden ? "none" : "auto" }}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Budget progress bar */}
            <div style={{ marginBottom: 16 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>Budget used</span>
                <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: budgetUsedPct >= 80 ? "#EF4444" : "#D4AF37", filter: figuresHidden ? "blur(4px)" : "none" }}>{budgetUsedPct}%</span>
              </div>
              <div style={{ height: 7, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${budgetUsedPct}%`, borderRadius: 99, background: budgetUsedPct >= 80 ? "linear-gradient(90deg, #EF4444, #DC2626)" : "linear-gradient(90deg, #D4AF37, #F0C040, #A8860C)", transition: "width 1s cubic-bezier(0.4,0,0.2,1)", boxShadow: budgetUsedPct >= 80 ? "0 0 10px rgba(239,68,68,0.6)" : "0 0 10px rgba(212,175,55,0.5)" }} />
              </div>
            </div>

            <div style={{ height: 1, background: "rgba(212,175,55,0.1)", marginBottom: 12 }} />

            {/* Goals met row — dynamic limit */}
            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.45)" }}>
                Goals met: <span style={{ color: "#FFFFFF", fontWeight: 700 }}>{goalsMet}/{goalLimitLabel}</span>
              </span>
              {sub.goalLimitHit ? (
                <button
                  onClick={() => navigate({ to: "/subscription" })}
                  className="flex items-center"
                  style={{ gap: 3, background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)", borderRadius: 999, padding: "3px 10px", cursor: "pointer" }}
                >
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
          </div>{/* end z-index wrapper */}
        </div>
      </div>

      {/* ── Plan Usage Banner (Starter post-trial only) ─────────── */}
      {sub.effectivePlan === "starter" && sub.txLimit !== null && (
        <div className="px-5" style={{ marginTop: 10 }}>
          <PlanUsageBanner
            goalCount={sub.activeGoalCount}
            goalLimit={sub.goalLimit!}
            txCount={sub.monthlyTxCount}
            txLimit={sub.txLimit}
            isDay={isDay}
            textMuted={textMuted}
            onUpgrade={() => navigate({ to: "/subscription" })}
          />
        </div>
      )}

      {/* ── Net Worth strip ─────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 12 }}>
        <div style={{ ...surface, borderRadius: 14, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Wallet size={15} color={gold} strokeWidth={1.5} />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>NET WORTH</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: gold, filter: figuresHidden ? "blur(5px)" : "none", transition: "filter 0.2s ease" }}>{fmtKES(totalWealth)}</span>
            <div style={{ width: 1, height: 14, background: isDay ? "#D4C89A" : "#2A2A2A" }} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>S: <span style={{ color: textPrimary, filter: figuresHidden ? "blur(4px)" : "none" }}>{fmtKES(savings)}</span></span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>I: <span style={{ color: textPrimary, filter: figuresHidden ? "blur(4px)" : "none" }}>{fmtKES(investments)}</span></span>
          </div>
        </div>
      </div>

      {/* ── MILIKI Wealth Score ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 12 }}>
        <div
          style={{ background: isDay ? "linear-gradient(160deg,#FFFDE8,#FFF8CC)" : "linear-gradient(160deg,#1A1600,#0D0D00)", border: `1px solid rgba(212,175,55,${isDay ? "0.35" : "0.25"})`, borderRadius: 20, padding: 20, boxShadow: `0 4px 20px rgba(212,175,55,${isDay ? "0.15" : "0.08"})`, cursor: "pointer" }}
          onClick={() => { if (sub.showScoreBreakdown) setShowScoreAxes((v) => !v); else navigate({ to: "/subscription" }); }}
        >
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
              <p className="font-display" style={{ fontSize: 52, fontWeight: 900, lineHeight: 1, color: wealthScore.color, transition: "color 0.5s ease", filter: figuresHidden ? "blur(8px)" : "none" }}>
                {figuresHidden ? "---" : animatedScore}
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#6B5A20" : "#A0A0A0", marginTop: 2 }}>out of 1000</p>
            </div>
            <div style={{ paddingBottom: 8 }}>
              <span style={{ display: "inline-block", fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: wealthScore.color, background: `${wealthScore.color}22`, border: `1px solid ${wealthScore.color}55`, borderRadius: 999, padding: "3px 10px" }}>
                {wealthScore.label}
              </span>
            </div>
          </div>

          <div style={{ height: 8, background: isDay ? "rgba(139,105,20,0.12)" : "rgba(255,255,255,0.07)", borderRadius: 99, overflow: "hidden", marginBottom: sub.showScoreBreakdown && showScoreAxes ? 14 : 0 }}>
            <div style={{ height: "100%", width: `${(wealthScore.score / 1000) * 100}%`, background: `linear-gradient(90deg, ${wealthScore.color}, ${wealthScore.color}CC)`, borderRadius: 99, transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)", boxShadow: `0 0 10px ${wealthScore.color}66` }} />
          </div>

          {/* Axes: only for premium/trial; locked state for starter */}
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

      {/* ── Quick Actions ────────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>QUICK ACTIONS</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
          {/* Add Transaction — always unlocked for all plans */}
          {/* M-Pesa Sync — always unlocked; limit enforced inside modal */}
          {/* New Goal — always unlocked; limit enforced inside modal */}
          {/* Projector — locked only for post-trial starter (not trial, not paid) */}
          {[
            { icon: Plus,       label: "Add\nTransaction", onClick: () => setOpenRecord(true),  locked: false },
            { icon: Smartphone, label: "M-Pesa\nSync",     onClick: () => setOpenMpesa(true),   locked: false },
            { icon: Target,     label: "New\nGoal",         onClick: () => setOpenGoal(true),    locked: false },
            {
              icon: TrendingUp, label: "Projector",
              onClick: handleProjectorClick,
              // Lock Projector only when: not on trial AND not paid AND on starter
              locked: !sub.canAccessProjector5yr && sub.effectivePlan === "starter",
            },
          ].map(({ icon: Icon, label, onClick, locked }) => (
            <ProGatedButton key={label} icon={Icon} label={label} onClick={onClick} locked={locked} isDay={isDay} gold={gold} textPrimary={textPrimary} />
          ))}
        </div>
      </div>

      {/* ── Financial Health ─────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <div style={{ ...surface, borderRadius: 20, padding: 20, display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: textMuted }}>FINANCIAL HEALTH</p>
            <p className="font-display" style={{ fontSize: 32, fontWeight: 700, marginTop: 6, lineHeight: 1, color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : healthColor }}>{animatedHealth}%</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 6, lineHeight: 1.5 }}>{healthLabel}</p>
          </div>
          <div style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}>
            <svg width={76} height={76} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={38} cy={38} r={34} fill="none" stroke={isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.05)"} strokeWidth={7} />
              <circle cx={38} cy={38} r={34} fill="none" stroke={healthScore === 0 ? (isDay ? "#D4C89A" : "#2A2A2A") : healthColor} strokeOpacity={0.85} strokeWidth={7} strokeDasharray={`${(healthScore / 100) * 213.6} 213.6`} strokeLinecap="round" style={{ transition: "stroke-dasharray 1s ease" }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : textPrimary }}>{animatedHealth}%</div>
          </div>
        </div>
      </div>

      {/* ── 7-Day Cash Flow ──────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <TrendChart transactions={transactions} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      {/* ── Upcoming Bills ───────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <UpcomingBillsStrip recurring={recurringBills} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      {/* ── Cash Flow Forecast ───────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <CashFlowForecast monthIncome={monthIncome} monthExpenses={monthExpenses} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      {/* ── Top Spending ─────────────────────────────────────────── */}
      {topCategories.length > 0 && (
        <div className="px-5" style={{ marginTop: 18 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted }}>TOP SPENDING</p>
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
                <div key={cat} style={{ padding: "14px 16px", borderBottom: i < topCategories.length - 1 ? `1px solid ${isDay ? "rgba(139,105,20,0.08)" : "#1A1A1A"}` : "none" }}>
                  <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
                      <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 600 }}>{cat}</span>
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

      {/* ── MILIKI AI Wealth Tip ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div style={{ background: isDay ? "linear-gradient(145deg, #F0FFF0, #E8F5E8)" : "linear-gradient(145deg, #081A08, #0A1A0A)", border: `1px solid ${isDay ? "rgba(34,197,94,0.3)" : "rgba(34,197,94,0.2)"}`, borderRadius: 20, padding: 20, boxShadow: isDay ? "0 2px 16px rgba(34,197,94,0.08)" : "0 4px 24px rgba(34,197,94,0.05)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(34,197,94,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {tipLoading ? <Sparkles size={14} color="#22C55E" /> : <Lightbulb size={14} color="#22C55E" />}
            </div>
            <span style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#22C55E", fontWeight: 700 }}>{tipLoading ? "MILIKI AI THINKING..." : "MILIKI AI WEALTH TIP"}</span>
          </div>
          {tipLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{[100, 85, 60].map((w) => (<div key={w} style={{ height: 10, width: `${w}%`, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)", borderRadius: 6 }} />))}</div>
          ) : (
            <p style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#1A3A1A" : "#FFFFFF", lineHeight: 1.7 }}>{displayTip}</p>
          )}
          <button
            onClick={handleAiClick}
            style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 14, background: "none", border: "none", cursor: "pointer", padding: 0 }}
          >
            {!sub.canAccessAI && (
              <Lock size={10} color={goldDim} />
            )}
            <span style={{ fontFamily: "Inter", fontSize: 11, color: goldDim, fontWeight: 600 }}>
              {sub.canAccessAI ? "Chat with MILIKI AI" : "Upgrade to Chat with MILIKI AI"}
            </span>
            <ChevronRight size={12} color={goldDim} />
          </button>
        </div>
      </div>

      {/* ── Recent Activity ──────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>RECENT ACTIVITY</p>
        {recentTxs.length === 0 ? (
          <div style={{ ...surface, borderRadius: 18, padding: 28, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", borderStyle: "dashed" }}>
            <Activity size={32} color={gold} style={{ opacity: 0.3 }} strokeWidth={1.5} />
            <p style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, marginTop: 10 }}>No transactions yet</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, marginTop: 4 }}>Tap Add Transaction or M-Pesa Sync to get started</p>
          </div>
        ) : (
          <div style={{ ...surface, borderRadius: 18, overflow: "hidden" }}>
            {recentTxs.map((t, i) => {
              const isIncome = t.type === "income";
              const Icon = isIncome ? ArrowDownLeft : ArrowUpRight;
              const color = isIncome ? "#22C55E" : "#EF4444";
              return (
                <div key={t.id} className="flex items-center justify-between" style={{ padding: "14px 16px", borderBottom: i < recentTxs.length - 1 ? `1px solid ${isDay ? "rgba(139,105,20,0.08)" : "#1A1A1A"}` : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    <div style={{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0, background: isIncome ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Icon size={16} color={color} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.description || t.category}</p>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 2 }}>{t.category} · {t.date}</p>
                    </div>
                  </div>
                  <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color, flexShrink: 0, marginLeft: 8, filter: figuresHidden ? "blur(4px)" : "none", transition: "filter 0.2s ease" }}>
                    {isIncome ? "+" : "-"}{fmtKES(Number(t.amount))}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Monthly Report PDF ───────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div style={{ background: isDay ? "linear-gradient(145deg, #FFFDF0, #FFF8E0)" : "linear-gradient(145deg, #1A1800, #141200)", border: `1px solid ${isDay ? "rgba(212,175,55,0.35)" : "rgba(212,175,55,0.25)"}`, borderRadius: 20, padding: 20, boxShadow: isDay ? "0 2px 16px rgba(212,175,55,0.08)" : "0 4px 24px rgba(212,175,55,0.05)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <FileText size={15} color="#D4AF37" />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: isDay ? "#8B6914" : "#D4AF37", fontWeight: 700 }}>MONTHLY REPORT</p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 1 }}>{monthName} {now.getFullYear()} · MILIKI Branded PDF</p>
            </div>
          </div>

          {/* Report items — gated */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            {reportItems.map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#D4AF37", flexShrink: 0 }} />
                <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>{item}</span>
              </div>
            ))}
            {lockedReportItems.map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 8, opacity: 0.45 }}>
                <Lock size={10} color={textMuted} style={{ flexShrink: 0 }} />
                <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, textDecoration: "line-through" }}>{item}</span>
              </div>
            ))}
          </div>

          {!sub.showFullReport && (
            <button
              onClick={() => navigate({ to: "/subscription" })}
              style={{ width: "100%", height: 36, borderRadius: 10, background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", color: "#D4AF37", fontFamily: "Inter", fontSize: 11, fontWeight: 700, cursor: "pointer", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Crown size={13} color="#D4AF37" /> Upgrade for Full Report
            </button>
          )}

          {/* Download button — always visible */}
          <button
            onClick={handleDownloadPDF}
            disabled={pdfLoading}
            style={{ width: "100%", height: 46, borderRadius: 12, background: pdfLoading ? "rgba(212,175,55,0.3)" : "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontSize: 13, fontWeight: 700, cursor: pdfLoading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "opacity 0.2s ease" }}
          >
            {pdfLoading ? <><Sparkles size={16} color="#0A0A0A" />Generating Report...</> : <><Download size={16} color="#0A0A0A" />View {monthName} Report</>}
          </button>

          {/* Back to Home — only appears after user taps the button */}
          {pdfReady && (
            <button
              onClick={() => { if (pdfHtml) setPdfHtml((h) => h.trimEnd() + " "); }}
              style={{ width: "100%", height: 40, borderRadius: 12, background: "none", border: `1px solid ${isDay ? "rgba(139,105,20,0.28)" : "rgba(212,175,55,0.22)"}`, color: gold, fontFamily: "Inter", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 10 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              View Report Again
            </button>
          )}

          <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, marginTop: 10, textAlign: "center", lineHeight: 1.5 }}>Report is generated locally from your live data. Nothing is uploaded externally.</p>
        </div>
      </div>

      {/* ── Inline Report Viewer Overlay ──────────────────────────
           Renders the report HTML inside the app via iframe srcDoc.
           Works on native Capacitor WebView + browser. No extra plugins. */}
      {pdfHtml && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#f5f5f5", display: "flex", flexDirection: "column" }}>
          {/* Top bar — sits above the iframe, outside the PDF */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "#0A0A0A", borderBottom: "1px solid rgba(212,175,55,0.2)", flexShrink: 0 }}>
            <button
              onClick={() => { setPdfHtml(""); setPdfReady(true); }}
              style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 20, padding: "7px 16px 7px 10px", cursor: "pointer", color: "#D4AF37", fontFamily: "Inter", fontSize: 13, fontWeight: 600 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Back to Home
            </button>
            <span style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 1.5, color: "rgba(212,175,55,0.6)", fontWeight: 700 }}>MILIKI REPORT</span>
            <div style={{ width: 80 }} />
          </div>
          {/* The report renders inside the iframe — fully isolated, no CSS bleed */}
          <iframe
            srcDoc={pdfHtml}
            style={{ flex: 1, border: "none", width: "100%", height: "100%" }}
            title="MILIKI Financial Report"
          />
        </div>
      )}

      <RecordTransactionModal open={openRecord} onClose={() => setOpenRecord(false)} />
      <MpesaSyncModal
        open={openMpesa}
        onClose={() => setOpenMpesa(false)}
        autoSyncEnabled={!!(profile as any)?.mpesa_sync_enabled}
        onOpenConnectedAccounts={() => {
          setOpenMpesa(false);
          // Small delay so the bottom sheet close animation finishes first
          setTimeout(() => setOpenConnectedAccounts(true), 300);
        }}
      />
      <GoalModal open={openGoal} onClose={() => setOpenGoal(false)} />
      <ConnectedAccountsModal
        open={openConnectedAccounts}
        onClose={() => setOpenConnectedAccounts(false)}
      />
      <InstallPrompt />
      <BottomNav />
    </div>
  );
}

void notify;
