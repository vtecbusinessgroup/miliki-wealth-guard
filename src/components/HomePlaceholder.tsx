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
  Download,
  BarChart2,
  FileText,
  Eye,
  EyeOff,
  Calendar,
  TrendingDown,
  Zap,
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
import { InstallPrompt } from "./InstallPrompt";
import { useNavigate } from "@tanstack/react-router";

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

// ── Animated rising bubbles for hero card ───────────────────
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

// ── Feature 1: Smart greeting by time of day ────────────────
function getGreeting(): { text: string; emoji: string } {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return { text: "Good morning",   emoji: "☀️" };
  if (h >= 12 && h < 17) return { text: "Good afternoon", emoji: "👋" };
  if (h >= 17 && h < 21) return { text: "Good evening",   emoji: "🌆" };
  return                         { text: "Good night",     emoji: "🌙" };
}

// ── Animated counter ─────────────────────────────────────────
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

// ── 7-Day Income vs Expense Trend Chart ──────────────────────
function TrendChart({ transactions, isDay, textMuted, textPrimary, surface }: {
  transactions: any[]; isDay: boolean;
  textMuted: string; textPrimary: string;
  surface: { background: string; border: string };
}) {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const label = d.toLocaleString("en-US", { weekday: "short" }).slice(0, 3);
    return { key, label, income: 0, expense: 0 };
  });
  for (const t of transactions) {
    const day = days.find((d) => d.key === t.date?.slice(0, 10));
    if (!day) continue;
    if (t.type === "income") day.income += Number(t.amount);
    else if (t.type === "expense") day.expense += Number(t.amount);
  }
  const maxVal = Math.max(...days.flatMap((d) => [d.income, d.expense]), 1);
  const chartH = 80; const barW = 16; const gap = 8;
  const groupW = barW * 2 + gap;
  const totalW = days.length * (groupW + 12);
  const hasData = days.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div style={{ ...surface, borderRadius: 20, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <BarChart2 size={14} color={isDay ? "#8B6914" : "#D4AF37"} />
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>7-DAY CASH FLOW</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: "#22C55E" }} />
            <span style={{ fontFamily: "Inter", fontSize: 9, color: textMuted }}>Income</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: "#EF4444" }} />
            <span style={{ fontFamily: "Inter", fontSize: 9, color: textMuted }}>Expense</span>
          </div>
        </div>
      </div>
      {!hasData ? (
        <div style={{ height: chartH + 24, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, textAlign: "center", lineHeight: 1.6 }}>Add transactions to see your 7-day cash flow trend</p>
        </div>
      ) : (
        <>
          <div style={{ overflowX: "auto", scrollbarWidth: "none" }}>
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
                  <div>
                    <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1, marginBottom: 3 }}>7-DAY IN</p>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#22C55E" }}>{fmtShort(totalIn)}</p>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1, marginBottom: 3 }}>7-DAY OUT</p>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#EF4444" }}>{fmtShort(totalEx)}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1, marginBottom: 3 }}>NET</p>
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: net >= 0 ? "#22C55E" : "#EF4444" }}>{net >= 0 ? "+" : "-"}{fmtShort(Math.abs(net))}</p>
                  </div>
                </>
              );
            })()}
          </div>
        </>
      )}
    </div>
  );
}

// ── Feature 3: Upcoming Bills strip ─────────────────────────
function UpcomingBillsStrip({ recurring, isDay, textMuted, textPrimary, surface }: {
  recurring: any[]; isDay: boolean;
  textMuted: string; textPrimary: string;
  surface: { background: string; border: string };
}) {
  if (!recurring || recurring.length === 0) return null;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const todayDate = now.getDate();

  // Build upcoming bills from recurring transactions (expenses only, due this month)
  const upcoming = recurring
    .filter((r) => r.type === "expense" && r.next_date)
    .map((r) => {
      const nextDate = new Date(r.next_date);
      const daysLeft = Math.round((nextDate.getTime() - now.getTime()) / 86400000);
      return { ...r, daysLeft, nextDate };
    })
    .filter((r) => r.daysLeft >= 0 && r.daysLeft <= 14)
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 4);

  if (upcoming.length === 0) return null;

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
        {upcoming.map((bill, i) => {
          const color = urgencyColor(bill.daysLeft);
          return (
            <div key={bill.id || i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "11px 0",
              borderBottom: i < upcoming.length - 1 ? `1px solid ${isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}` : "none",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {/* Color dot urgency indicator */}
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
                <div>
                  <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 600, color: textPrimary }}>{bill.description || bill.category || "Bill"}</p>
                  <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, marginTop: 1 }}>
                    {bill.nextDate.toLocaleDateString("en-KE", { day: "numeric", month: "short" })}
                  </p>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#EF4444" }}>
                  -{fmtKES(Number(bill.amount))}
                </p>
                <span style={{
                  fontFamily: "Inter", fontSize: 9, fontWeight: 700,
                  color, background: `${color}15`,
                  borderRadius: 999, padding: "2px 8px",
                  display: "inline-block", marginTop: 2,
                }}>
                  {urgencyLabel(bill.daysLeft)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Feature 4: Cash Flow Forecast ───────────────────────────
function CashFlowForecast({ monthIncome, monthExpenses, isDay, textMuted, textPrimary, surface }: {
  monthIncome: number; monthExpenses: number;
  isDay: boolean; textMuted: string; textPrimary: string;
  surface: { background: string; border: string };
}) {
  if (monthIncome === 0 && monthExpenses === 0) return null;

  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - dayOfMonth;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  // Daily burn rate from expenses so far
  const dailyBurnRate = dayOfMonth > 0 ? monthExpenses / dayOfMonth : 0;
  const projectedAdditionalSpend = dailyBurnRate * daysLeft;
  const projectedTotalSpend = monthExpenses + projectedAdditionalSpend;
  const projectedRemaining = monthIncome - projectedTotalSpend;
  const projectedUsedPct = monthIncome > 0 ? Math.min(100, Math.round((projectedTotalSpend / monthIncome) * 100)) : 0;

  const isOnTrack = projectedRemaining >= 0;
  const forecastColor = isOnTrack
    ? projectedUsedPct < 80 ? "#22C55E" : "#F59E0B"
    : "#EF4444";

  return (
    <div style={{
      background: isDay
        ? `linear-gradient(145deg, ${isOnTrack ? "#F0FFF8" : "#FFF5F5"}, ${isOnTrack ? "#E8F9F0" : "#FEF0F0"})`
        : `linear-gradient(145deg, ${isOnTrack ? "#071A0F" : "#1A0707"}, ${isOnTrack ? "#0A1A10" : "#1A0A0A"})`,
      border: `1px solid ${forecastColor}30`,
      borderRadius: 20, padding: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: `${forecastColor}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {isOnTrack ? <TrendingUp size={14} color={forecastColor} /> : <TrendingDown size={14} color={forecastColor} />}
        </div>
        <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 1.5, color: forecastColor, fontWeight: 700 }}>
          CASH FLOW FORECAST
        </p>
      </div>

      {/* Forecast headline */}
      <p style={{ fontFamily: "Inter", fontSize: 13, color: isDay ? "#1A1400" : "#FFFFFF", lineHeight: 1.6, marginBottom: 14 }}>
        At your current spending pace of{" "}
        <span style={{ fontWeight: 700, color: "#EF4444" }}>{fmtKES(Math.round(dailyBurnRate))}/day</span>,
        you'll{" "}
        {isOnTrack ? (
          <>have <span style={{ fontWeight: 700, color: "#22C55E" }}>{fmtKES(Math.max(0, projectedRemaining))}</span> remaining on <span style={{ fontWeight: 700, color: textPrimary }}>30 {monthName}</span>.</>
        ) : (
          <>overspend by <span style={{ fontWeight: 700, color: "#EF4444" }}>{fmtKES(Math.abs(projectedRemaining))}</span> by end of <span style={{ fontWeight: 700, color: textPrimary }}>{monthName}</span>.</>
        )}
      </p>

      {/* 3-stat row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[
          { label: "DAILY BURN", value: fmtKES(Math.round(dailyBurnRate)), color: "#EF4444" },
          { label: "PROJECTED SPEND", value: fmtShort(projectedTotalSpend), color: "#F59E0B" },
          { label: isOnTrack ? "EST. REMAINING" : "EST. DEFICIT", value: fmtShort(Math.abs(projectedRemaining)), color: forecastColor },
        ].map((s) => (
          <div key={s.label} style={{
            background: isDay ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.04)",
            borderRadius: 10, padding: "9px 8px",
            border: `1px solid ${isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}`,
          }}>
            <p style={{ fontFamily: "Inter", fontSize: 7, color: textMuted, letterSpacing: 1.5, marginBottom: 4 }}>{s.label}</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: s.color, lineHeight: 1.2 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Forecast progress bar */}
      <div style={{ marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
          <span style={{ fontFamily: "Inter", fontSize: 9, color: textMuted }}>Projected month-end usage</span>
          <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: forecastColor }}>{projectedUsedPct}%</span>
        </div>
        <div style={{ height: 6, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
          <div style={{
            height: "100%", width: `${Math.min(100, projectedUsedPct)}%`, borderRadius: 99,
            background: `linear-gradient(90deg, ${forecastColor}, ${forecastColor}CC)`,
            transition: "width 0.8s ease",
          }} />
        </div>
      </div>
    </div>
  );
}

// ── Branded PDF Generator ─────────────────────────────────────
async function generateMilikiPDF(data: {
  profile: any; monthName: string; year: number;
  monthIncome: number; monthExpenses: number; monthRemaining: number;
  budgetUsedPct: number; healthScore: number; healthLabel: string;
  categoryTotals: Record<string, number>; goals: any[];
  totalWealth: number; savings: number; investments: number; recentTxs: any[];
}) {
  const fmtP = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");
  const fullName = data.profile?.full_name || "MILIKI User";
  const now = new Date();
  const generatedStr = now.toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric" });
  const healthColor = data.healthScore >= 60 ? "#22C55E" : data.healthScore >= 30 ? "#F59E0B" : "#EF4444";
  const remainColor = data.monthRemaining >= 0 ? "#22C55E" : "#EF4444";
  const barColor = data.budgetUsedPct >= 80 ? "#EF4444" : data.budgetUsedPct >= 60 ? "#F59E0B" : "#22C55E";

  const catRows = Object.entries(data.categoryTotals).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => {
    const total = Object.values(data.categoryTotals).reduce((s, v) => s + v, 0);
    const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
    return `<tr><td>${cat}</td><td>${pct}%</td><td style="text-align:right;font-weight:700;color:#D4AF37">${fmtP(amt)}</td><td style="width:120px"><div style="background:#eee;border-radius:4px;height:6px"><div style="background:#D4AF37;width:${pct}%;height:6px;border-radius:4px"></div></div></td></tr>`;
  }).join("");

  const goalRows = data.goals.map((g) => {
    const pct = g.target_amount > 0 ? Math.min(100, Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100)) : 0;
    const isComplete = g.status === "completed";
    return `<tr><td style="font-weight:600">${g.name || "Goal"}</td><td>${fmtP(Number(g.saved_amount))}</td><td>${fmtP(Number(g.target_amount))}</td><td><div style="background:#eee;border-radius:4px;height:6px"><div style="background:${isComplete ? "#22C55E" : "#D4AF37"};width:${pct}%;height:6px;border-radius:4px"></div></div></td><td style="color:${isComplete ? "#22C55E" : "#D4AF37"};font-weight:700">${isComplete ? "COMPLETE" : pct + "%"}</td></tr>`;
  }).join("");

  const txRows = data.recentTxs.slice(0, 15).map((t, i) => {
    const isIncome = t.type === "income";
    return `<tr style="background:${i % 2 === 0 ? "#fafafa" : "#fff"}"><td>${t.date || ""}</td><td style="font-weight:600">${(t.description || t.category || "").slice(0, 32)}</td><td>${(t.category || "").slice(0, 16)}</td><td style="text-align:right;font-weight:700;color:${isIncome ? "#22C55E" : "#EF4444"}">${isIncome ? "+" : "-"}${fmtP(Number(t.amount))}</td></tr>`;
  }).join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>MILIKI Report — ${data.monthName} ${data.year}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;color:#1A1A1A;background:#fff}
.cover{background:#0A0A0A;padding:32px 40px 24px;position:relative}.cover-accent{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#D4AF37,#A8860C)}
.cover-wordmark{font-size:36px;font-weight:900;color:#D4AF37;letter-spacing:-1px}.cover-tagline{font-size:11px;color:#888;margin-top:4px;letter-spacing:2px}
.cover-title{font-size:18px;font-weight:700;color:#fff;margin-top:16px}.cover-meta{font-size:11px;color:#666;margin-top:6px}
.body{padding:32px 40px}.section-label{font-size:10px;letter-spacing:2px;color:#D4AF37;font-weight:700;margin-bottom:12px;margin-top:28px;padding-bottom:4px;border-bottom:1px solid #D4AF3730}
.stat-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px}.stat-box{background:#f7f7f7;border-radius:10px;padding:14px 16px}
.stat-label{font-size:9px;color:#888;letter-spacing:2px;margin-bottom:6px}.stat-value{font-size:16px;font-weight:800}
.bar-wrap{background:#eee;border-radius:6px;height:8px;overflow:hidden;margin:6px 0 4px}.bar-fill{height:100%;border-radius:6px}
.health-row{background:#f7f7f7;border-radius:10px;padding:14px 20px;display:flex;align-items:center;gap:20px}
.health-score{font-size:32px;font-weight:900}.health-label{font-size:12px;color:#555;margin-top:4px}
table{width:100%;border-collapse:collapse;font-size:12px}th{text-align:left;font-size:10px;padding:8px 10px;background:#0A0A0A;color:#D4AF37}
td{padding:9px 10px;vertical-align:middle;border-bottom:1px solid #f0f0f0}
@media print{.no-print{display:none}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
<div class="cover"><div class="cover-wordmark">MILIKI</div><div class="cover-tagline">YOUR FINANCIAL CO-PILOT · BY VTEC BUSINESS GROUP</div>
<div class="cover-title">${data.monthName} ${data.year} — Monthly Financial Report</div>
<div class="cover-meta">Prepared for: <strong style="color:#D4AF37">${fullName}</strong> &nbsp;|&nbsp; Generated: ${generatedStr}</div><div class="cover-accent"></div></div>
<div class="body">
<div class="no-print" style="margin-bottom:20px;text-align:right"><button onclick="window.print()" style="background:linear-gradient(135deg,#D4AF37,#A8860C);color:#0A0A0A;border:none;padding:12px 28px;border-radius:10px;font-size:14px;font-weight:700;cursor:pointer">⬇ Save as PDF</button><p style="font-size:11px;color:#888;margin-top:6px">Use browser "Save as PDF" in print dialog</p></div>
<div class="section-label">MONTHLY BUDGET OVERVIEW — ${data.monthName.toUpperCase()} ${data.year}</div>
<div class="stat-grid"><div class="stat-box"><div class="stat-label">INCOME</div><div class="stat-value" style="color:#22C55E">${fmtP(data.monthIncome)}</div></div>
<div class="stat-box"><div class="stat-label">SPENT</div><div class="stat-value" style="color:#EF4444">${fmtP(data.monthExpenses)}</div></div>
<div class="stat-box"><div class="stat-label">REMAINING</div><div class="stat-value" style="color:${remainColor}">${fmtP(Math.max(0, data.monthRemaining))}</div></div></div>
<div style="font-size:11px;color:#666;margin-bottom:6px">Budget used: <strong>${data.budgetUsedPct}%</strong></div>
<div class="bar-wrap"><div class="bar-fill" style="width:${data.budgetUsedPct}%;background:${barColor}"></div></div>
<div class="section-label">FINANCIAL HEALTH SCORE</div>
<div class="health-row"><div><div class="health-score" style="color:${healthColor}">${data.healthScore}%</div><div class="health-label">${data.healthLabel}</div></div>
<div style="flex:1"><div class="bar-wrap" style="height:12px"><div class="bar-fill" style="width:${data.healthScore}%;background:${healthColor}"></div></div></div></div>
${catRows ? `<div class="section-label">EXPENSE BREAKDOWN BY CATEGORY</div><table><tr><th>Category</th><th>% of Spend</th><th style="text-align:right">Amount</th><th>Visual</th></tr>${catRows}</table>` : ""}
${goalRows ? `<div class="section-label">SAVINGS GOALS PROGRESS</div><table><tr><th>Goal</th><th>Saved</th><th>Target</th><th>Progress</th><th>Status</th></tr>${goalRows}</table>` : ""}
<div class="section-label">PORTFOLIO & NET WORTH</div>
<div class="stat-grid"><div class="stat-box"><div class="stat-label">NET WORTH</div><div class="stat-value" style="color:#D4AF37">${fmtP(data.totalWealth)}</div></div>
<div class="stat-box"><div class="stat-label">SAVINGS</div><div class="stat-value" style="color:#22C55E">${fmtP(data.savings)}</div></div>
<div class="stat-box"><div class="stat-label">INVESTMENTS</div><div class="stat-value" style="color:#3B82F6">${fmtP(data.investments)}</div></div></div>
${txRows ? `<div class="section-label">RECENT TRANSACTIONS</div><table><tr><th>Date</th><th>Description</th><th>Category</th><th style="text-align:right">Amount</th></tr>${txRows}</table>` : ""}
<div style="margin-top:32px;padding:14px 18px;background:#f9f9f9;border-radius:10px;border-left:3px solid #D4AF37">
<p style="font-size:10px;color:#888;line-height:1.7"><strong style="color:#D4AF37">MILIKI</strong> by VTEC Business Group · vtecgroup.co.ke<br/>
This report is generated from your personal financial data for informational purposes only. MILIKI does not provide regulated financial advice. Data is processed locally.</p></div>
</div></body></html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (!win) throw new Error("Popup blocked — please allow popups for this site");
  win.onload = () => { setTimeout(() => { win.print(); setTimeout(() => URL.revokeObjectURL(url), 5000); }, 600); };
  return `MILIKI_Report_${data.monthName}_${data.year}`;
}

export function HomePlaceholder(_props: { title?: string }) {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const { data: profile } = useProfile();
  const { data: assets = [] } = useAssets();
  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(200);

  // Derive "upcoming bills" from recurring-looking expenses in transactions.
  // We find expense categories/descriptions that appeared in previous months
  // and estimate when they're next due based on the day-of-month they usually land.
  const recurringBills = useMemo(() => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const todayDay = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    // Group past expenses by description+category
    const pastExpenses = transactions.filter(
      (t) => t.type === "expense" && t.date && !t.date.startsWith(currentMonth)
    );

    const grouped: Record<string, { count: number; days: number[]; amount: number; label: string }> = {};
    for (const t of pastExpenses) {
      const key = (t.description || t.category || "Bill").toLowerCase().trim();
      if (!grouped[key]) grouped[key] = { count: 0, days: [], amount: Number(t.amount), label: t.description || t.category || "Bill" };
      grouped[key].count++;
      const day = new Date(t.date).getDate();
      grouped[key].days.push(day);
      grouped[key].amount = Number(t.amount); // use latest amount
    }

    // Keep only those appearing in 2+ months (recurring signal)
    return Object.values(grouped)
      .filter((g) => g.count >= 2)
      .map((g) => {
        const avgDay = Math.round(g.days.reduce((s, d) => s + d, 0) / g.days.length);
        const dueDay = Math.min(avgDay, daysInMonth);
        const daysLeft = dueDay - todayDay;
        // Build a next_date for display
        const nextDate = new Date(now.getFullYear(), now.getMonth(), dueDay);
        return { id: g.label, description: g.label, amount: g.amount, daysLeft, nextDate, type: "expense" };
      })
      .filter((b) => b.daysLeft >= 0 && b.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 4);
  }, [transactions]);

  const [openRecord, setOpenRecord] = useState(false);
  const [openMpesa, setOpenMpesa]   = useState(false);
  const [openGoal, setOpenGoal]     = useState(false);
  const [aiTip, setAiTip]           = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [notifOpen, setNotifOpen]   = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  // Feature 2: hide/show figures
  const [figuresHidden, setFiguresHidden] = useState(false);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  // Feature 1: live greeting
  const greeting = getGreeting();

  const monthTxs    = transactions.filter((t) => t.date?.startsWith(currentMonth));
  const monthIncome = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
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
    : healthScore >= 30
      ? "Watch your spending"
      : monthExpenses > 0
        ? "Expenses exceed income"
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

  const notifications = useMemo(() => {
    const items: { id: string; icon: typeof AlertTriangle; color: string; text: string }[] = [];
    if (budgetUsedPct >= 90) items.push({ id: "budget-critical", icon: AlertTriangle, color: "#EF4444", text: `You've used ${budgetUsedPct}% of your ${monthName} budget. High risk of overspending.` });
    else if (budgetUsedPct >= 70) items.push({ id: "budget-warning", icon: AlertTriangle, color: "#F59E0B", text: `You've used ${budgetUsedPct}% of your ${monthName} budget so far.` });
    if (monthRemaining < 0) items.push({ id: "overspent", icon: AlertTriangle, color: "#EF4444", text: `Deficit Alert: You have spent ${fmtKES(Math.abs(monthRemaining))} more than your registered income this month.` });
    const dueSoonGoals = goals.filter((g) => {
      if (g.status === "completed" || !g.target_date) return false;
      const daysLeft = (new Date(g.target_date).getTime() - Date.now()) / 86400000;
      return daysLeft >= 0 && daysLeft <= 7;
    });
    dueSoonGoals.forEach((g) => items.push({ id: `goal-${g.id}`, icon: Target, color: "#D4AF37", text: `Goal Target: "${g.title}" is scheduled for completion in less than 7 days.` }));
    if (items.length === 0 && monthIncome > 0) items.push({ id: "on-track", icon: CheckCircle2, color: "#22C55E", text: `Excellent discipline. Your ${monthName} cashflow is completely healthy.` });
    return items;
  }, [budgetUsedPct, monthRemaining, monthIncome, monthName, goals]);

  const animatedIncome    = useCountUp(monthIncome);
  const animatedExpenses  = useCountUp(monthExpenses);
  const animatedRemaining = useCountUp(Math.abs(monthRemaining));
  const animatedHealth    = useCountUp(healthScore);

  const fallbackTip = useMemo(() => {
    const d = new Date();
    const idx = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000);
    return FALLBACK_TIPS[idx % FALLBACK_TIPS.length];
  }, []);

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

  const handleDownloadPDF = async () => {
    setPdfLoading(true);
    try {
      const filename = await generateMilikiPDF({ profile, monthName, year: now.getFullYear(), monthIncome, monthExpenses, monthRemaining, budgetUsedPct, healthScore, healthLabel, categoryTotals, goals, totalWealth, savings, investments, recentTxs: transactions.slice(0, 15) });
      notify.success(`Report ready: ${filename}`);
    } catch (e: any) {
      notify.warning(e.message?.includes("Popup") ? "Allow popups for this site to download the report." : "Could not generate report. Please try again.");
      console.error(e);
    } finally { setPdfLoading(false); }
  };

  const surface = {
    background: isDay ? "#FFFFFF" : "#111111",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)"}`,
  };
  const textPrimary = isDay ? "#1A1400" : "#FFFFFF";
  const textMuted   = isDay ? "#6B5A2A" : "#A0A0A0";
  const gold        = isDay ? "#8B6914" : "#D4AF37";
  const goldDim     = isDay ? "rgba(139,105,20,0.7)" : "rgba(212,175,55,0.7)";

  // Helper: mask figures when hidden
  const fig = (val: string) => figuresHidden ? "••••••" : val;

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in relative"
      style={{ paddingTop: 20, background: isDay ? "linear-gradient(180deg, #F0E8D0 0%, #F5F0E8 40%, #EDE5D0 100%)" : "#0A0A0A", transition: "background 1s ease" }}
    >
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, letterSpacing: 2 }}>KARIBU,</p>
          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: textPrimary }}>{firstName}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setNotifOpen((v) => !v)} aria-label="Notifications" className="transition-transform active:scale-90 hover:scale-105" style={{ width: 36, height: 36, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative" }}>
            <Bell size={18} color={gold} strokeWidth={1.75} />
            {notifications.length > 0 && notifications[0].id !== "on-track" && (
              <div style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", background: "#EF4444", border: `1.5px solid ${isDay ? "#F5F0E8" : "#0A0A0A"}` }} />
            )}
          </button>
          <button onClick={() => navigate({ to: "/profile" })} aria-label="Go to profile" className="transition-all duration-150 active:scale-90 hover:scale-105 shadow-sm" style={{ width: 40, height: 40, borderRadius: "50%", background: "linear-gradient(135deg, #D4AF37, #A8860C)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter", fontWeight: 700, fontSize: 16, color: "#0A0A0A", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer", padding: 0, userSelect: "none" }}>
            {initial}
          </button>
        </div>

        {notifOpen && (
          <div className="fixed top-16 right-4 w-[calc(100vw-32px)] max-w-[340px] z-50 animate-in fade-in slide-in-from-top-2 duration-150" style={{ background: isDay ? "#FFFFFF" : "#141414", border: `1px solid ${isDay ? "rgba(139,105,20,0.25)" : "rgba(212,175,55,0.25)"}`, borderRadius: 20, padding: 16, boxShadow: isDay ? "0 12px 40px -8px rgba(139,105,20,0.3)" : "0 16px 40px -8px rgba(0,0,0,0.8)" }}>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/5 dark:border-white/10">
              <div className="flex items-center gap-1.5">
                <Bell size={14} color={gold} />
                <span style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.2, color: textMuted, fontWeight: 700 }}>BUDGET & GOALS</span>
              </div>
              <button onClick={() => setNotifOpen(false)} className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors" style={{ border: "none", background: "none", cursor: "pointer" }}>
                <X size={15} color={textMuted} />
              </button>
            </div>
            <div className="flex flex-col gap-2.5 max-h-[280px] overflow-y-auto pr-1">
              {notifications.map((n) => {
                const NIcon = n.icon;
                return (
                  <div key={n.id} className="flex gap-3 items-start p-2.5 rounded-xl transition-colors hover:bg-black/5 dark:hover:bg-white/5">
                    <div className="p-1.5 rounded-lg mt-0.5 flex-shrink-0" style={{ background: `${n.color}18` }}><NIcon size={16} color={n.color} /></div>
                    <p style={{ fontFamily: "Inter", fontSize: 12, color: textPrimary, lineHeight: 1.4 }}>{n.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Feature 1: Smart dynamic greeting ──────────────── */}
      {isDay && (
        <div className="px-5" style={{ marginTop: 8 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#8B6914", fontWeight: 500 }}>
            {greeting.text} {greeting.emoji} — here is your financial overview.
          </p>
        </div>
      )}

      {/* ── THIS MONTH hero card ─────────────────────────── */}
      <div className="px-5" style={{ marginTop: isDay ? 12 : 20 }}>
        <div style={{ background: theme.heroGradient, border: `1px solid ${theme.cardBorder}`, borderRadius: 24, padding: 22, boxShadow: theme.heroGlow, position: "relative", overflow: "hidden" }}>
          {/* ── Animated MILIKI bubbles ── */}
          <HeroBubbles />

          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)", zIndex: 1 }} />
          <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />

          {/* All card content lifted above bubbles */}
          <div style={{ position: "relative", zIndex: 1 }}>

          {/* Card header + Feature 2: hide/show toggle */}
          <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.6)" }}>THIS MONTH</p>
              <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>{monthName} Budget</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {/* Privacy toggle */}
              <button
                onClick={() => setFiguresHidden((v) => !v)}
                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 999, padding: "4px 10px", display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}
                aria-label={figuresHidden ? "Show figures" : "Hide figures"}
              >
                {figuresHidden
                  ? <EyeOff size={12} color="rgba(212,175,55,0.8)" />
                  : <Eye size={12} color="rgba(212,175,55,0.8)" />}
                <span style={{ fontFamily: "Inter", fontSize: 9, color: "rgba(212,175,55,0.8)", fontWeight: 600 }}>
                  {figuresHidden ? "SHOW" : "HIDE"}
                </span>
              </button>
              {/* Live badge */}
              <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 20, padding: "4px 10px" }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E", animation: "pulse 2s ease-in-out infinite" }} />
                <span style={{ fontFamily: "Inter", fontSize: 10, color: "#22C55E", fontWeight: 600 }}>LIVE</span>
              </div>
            </div>
          </div>

          {/* Income / Spent / Remaining — with blur/mask when hidden */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
            {[
              { label: "INCOME",    value: "KES " + animatedIncome.toLocaleString("en-US"),    color: "#22C55E" },
              { label: "SPENT",     value: "KES " + animatedExpenses.toLocaleString("en-US"),  color: "#EF4444" },
              { label: "REMAINING", value: (monthRemaining < 0 ? "-" : "") + "KES " + animatedRemaining.toLocaleString("en-US"), color: monthRemaining >= 0 ? "#D4AF37" : "#EF4444" },
            ].map((item) => (
              <div key={item.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>{item.label}</p>
                <p style={{
                  fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: item.color, lineHeight: 1.2,
                  filter: figuresHidden ? "blur(6px)" : "none",
                  transition: "filter 0.2s ease",
                  userSelect: figuresHidden ? "none" : "auto",
                }}>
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
          <div className="flex items-center justify-between">
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.45)" }}>
              Goals met: <span style={{ color: "#FFFFFF", fontWeight: 700 }}>{goalsMet}/{goals.length}</span>
            </span>
            <button onClick={() => navigate({ to: "/goals" })} className="flex items-center" style={{ gap: 3 }}>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: goldDim }}>View goals</span>
              <ChevronRight size={11} color={goldDim} />
            </button>
          </div>
          </div>{/* end content z-index wrapper */}
        </div>
      </div>

      {/* ── Net Worth strip ───────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 10 }}>
        <div style={{ ...surface, borderRadius: 14, padding: "13px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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

      {/* ── Quick Actions ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>QUICK ACTIONS</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
          {[
            { icon: Plus,       label: "Add\nTransaction", onClick: () => setOpenRecord(true) },
            { icon: Smartphone, label: "M-Pesa\nSync",     onClick: () => setOpenMpesa(true) },
            { icon: Target,     label: "New\nGoal",         onClick: () => setOpenGoal(true) },
            { icon: TrendingUp, label: "Projector",         onClick: () => navigate({ to: "/projector" }) },
          ].map(({ icon: Icon, label, onClick }) => (
            <button key={label} onClick={onClick} style={{ background: isDay ? "#FFFFFF" : "#141414", border: `1px solid ${isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)"}`, borderRadius: 16, padding: "14px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, cursor: "pointer", boxShadow: isDay ? "0 1px 4px rgba(139,105,20,0.08)" : "none" }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: isDay ? "linear-gradient(135deg, rgba(139,105,20,0.12), rgba(139,105,20,0.05))" : "linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={18} color={gold} strokeWidth={1.75} />
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: textPrimary, textAlign: "center", lineHeight: 1.4, whiteSpace: "pre-line" }}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Financial Health ──────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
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

      {/* ── 7-Day Cash Flow Chart ─────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <TrendChart transactions={transactions} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      {/* ── Feature 3: Upcoming Bills / Recurring Reminders ── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <UpcomingBillsStrip recurring={recurringBills} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      {/* ── Feature 4: Cash Flow Forecast ────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <CashFlowForecast monthIncome={monthIncome} monthExpenses={monthExpenses} isDay={isDay} textMuted={textMuted} textPrimary={textPrimary} surface={surface} />
      </div>

      {/* ── Top Spending ──────────────────────────────────── */}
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

      {/* ── MILIKI AI Wealth Tip ──────────────────────────── */}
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
          <button onClick={() => navigate({ to: "/mali" })} style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 14, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: goldDim, fontWeight: 600 }}>Chat with MILIKI AI</span>
            <ChevronRight size={12} color={goldDim} />
          </button>
        </div>
      </div>

      {/* ── Recent Activity ───────────────────────────────── */}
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
              const Icon = isIncome ? ArrowUpRight : ArrowDownLeft;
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

      {/* ── Monthly Report PDF ────────────────────────────── */}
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
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            {["Budget overview & health score", "Expense breakdown by category", "Savings goals progress", "Net worth & portfolio snapshot", "Recent transactions log"].map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#D4AF37", flexShrink: 0 }} />
                <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>{item}</span>
              </div>
            ))}
          </div>
          <button onClick={handleDownloadPDF} disabled={pdfLoading} style={{ width: "100%", height: 46, borderRadius: 12, background: pdfLoading ? "rgba(212,175,55,0.3)" : "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontSize: 13, fontWeight: 700, cursor: pdfLoading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "opacity 0.2s ease" }}>
            {pdfLoading ? <><Sparkles size={16} color="#0A0A0A" />Generating Report...</> : <><Download size={16} color="#0A0A0A" />Download {monthName} Report</>}
          </button>
          <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, marginTop: 10, textAlign: "center", lineHeight: 1.5 }}>PDF is generated locally from your live data. Nothing is uploaded externally.</p>
        </div>
      </div>

      <RecordTransactionModal open={openRecord} onClose={() => setOpenRecord(false)} />
      <MpesaSyncModal open={openMpesa} onClose={() => setOpenMpesa(false)} />
      <GoalModal open={openGoal} onClose={() => setOpenGoal(false)} />
      <InstallPrompt />
      <BottomNav />
    </div>
  );
}

void notify;
