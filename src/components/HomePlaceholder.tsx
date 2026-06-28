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
function TrendChart({
  transactions,
  isDay,
  textMuted,
  textPrimary,
  surface,
}: {
  transactions: any[];
  isDay: boolean;
  textMuted: string;
  textPrimary: string;
  surface: { background: string; border: string };
}) {
  const now = new Date();

  // Build last 7 days labels + per-day income/expense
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
  const chartH = 80;
  const barW = 16;
  const gap = 8;
  const groupW = barW * 2 + gap;
  const totalW = days.length * (groupW + 12);

  const hasData = days.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div style={{ ...surface, borderRadius: 20, padding: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: "50%",
            background: isDay ? "rgba(139,105,20,0.1)" : "rgba(212,175,55,0.1)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <BarChart2 size={14} color={isDay ? "#8B6914" : "#D4AF37"} />
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>
              7-DAY CASH FLOW
            </p>
          </div>
        </div>
        {/* Legend */}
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
          <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, textAlign: "center", lineHeight: 1.6 }}>
            Add transactions to see your 7-day cash flow trend
          </p>
        </div>
      ) : (
        <>
          {/* SVG Bar Chart */}
          <div style={{ overflowX: "auto", scrollbarWidth: "none" }}>
            <svg width={totalW} height={chartH + 28} style={{ display: "block" }}>
              {days.map((day, i) => {
                const x = i * (groupW + 12) + 4;
                const incomeH = Math.max(day.income > 0 ? 4 : 0, Math.round((day.income / maxVal) * chartH));
                const expenseH = Math.max(day.expense > 0 ? 4 : 0, Math.round((day.expense / maxVal) * chartH));

                return (
                  <g key={day.key}>
                    {/* Income bar */}
                    <rect
                      x={x}
                      y={chartH - incomeH}
                      width={barW}
                      height={incomeH}
                      rx={4}
                      fill="#22C55E"
                      fillOpacity={0.85}
                    />
                    {/* Expense bar */}
                    <rect
                      x={x + barW + gap}
                      y={chartH - expenseH}
                      width={barW}
                      height={expenseH}
                      rx={4}
                      fill="#EF4444"
                      fillOpacity={0.8}
                    />
                    {/* Day label */}
                    <text
                      x={x + barW + gap / 2}
                      y={chartH + 18}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="Inter"
                      fill={textMuted}
                    >
                      {day.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Summary strip below chart */}
          <div style={{
            display: "flex", justifyContent: "space-between",
            marginTop: 10, paddingTop: 12,
            borderTop: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"}`,
          }}>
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
                    <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: net >= 0 ? "#22C55E" : "#EF4444" }}>
                      {net >= 0 ? "+" : "-"}{fmtShort(Math.abs(net))}
                    </p>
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

// ── Branded PDF Generator ─────────────────────────────────────
async function generateMilikiPDF(data: {
  profile: any;
  monthName: string;
  year: number;
  monthIncome: number;
  monthExpenses: number;
  monthRemaining: number;
  budgetUsedPct: number;
  healthScore: number;
  healthLabel: string;
  categoryTotals: Record<string, number>;
  goals: any[];
  totalWealth: number;
  savings: number;
  investments: number;
  recentTxs: any[];
}) {
  // Dynamically import jsPDF from CDN
  const { jsPDF } = await import("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" as any);
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const W = 210; // A4 width mm
  const gold = [212, 175, 55] as [number, number, number];
  const black = [10, 10, 10] as [number, number, number];
  const white = [255, 255, 255] as [number, number, number];
  const lightGray = [245, 245, 245] as [number, number, number];
  const darkGray = [80, 80, 80] as [number, number, number];
  const green = [34, 197, 94] as [number, number, number];
  const red = [239, 68, 68] as [number, number, number];

  const fullName = data.profile?.full_name || "MILIKI User";
  const now = new Date();
  const generatedStr = now.toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric" });

  // ── Page 1: Cover + Summary ──────────────────────────────

  // Black header bar
  doc.setFillColor(...black);
  doc.rect(0, 0, W, 55, "F");

  // Gold accent line
  doc.setFillColor(...gold);
  doc.rect(0, 55, W, 1.5, "F");

  // MILIKI wordmark
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...gold);
  doc.text("MILIKI", 15, 22);

  // Tagline
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(160, 160, 160);
  doc.text("Your Financial Co-Pilot", 15, 30);

  // Report title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...white);
  doc.text(`${data.monthName} ${data.year} Financial Report`, 15, 43);

  // User + date top right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.text(fullName, W - 15, 35, { align: "right" });
  doc.text(`Generated: ${generatedStr}`, W - 15, 42, { align: "right" });

  let y = 70;

  // ── Section: Monthly Budget Summary ──────────────────────
  const sectionLabel = (title: string, yPos: number) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...gold);
    doc.text(title.toUpperCase(), 15, yPos);
    doc.setFillColor(...gold);
    doc.rect(15, yPos + 2, 30, 0.5, "F");
  };

  sectionLabel("Monthly Budget Overview", y);
  y += 10;

  // 3-column stat boxes
  const statBox = (label: string, value: string, color: [number, number, number], xPos: number, yPos: number) => {
    doc.setFillColor(...lightGray);
    doc.roundedRect(xPos, yPos, 56, 22, 3, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...darkGray);
    doc.text(label, xPos + 5, yPos + 7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...color);
    doc.text(value, xPos + 5, yPos + 17);
  };

  const fmtPDF = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");

  statBox("INCOME", fmtPDF(data.monthIncome), green, 15, y);
  statBox("SPENT", fmtPDF(data.monthExpenses), red, 77, y);
  statBox("REMAINING", fmtPDF(Math.max(0, data.monthRemaining)), data.monthRemaining >= 0 ? green : red, 139, y);
  y += 30;

  // Budget used progress
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...darkGray);
  doc.text(`Budget used: ${data.budgetUsedPct}%`, 15, y);
  y += 4;
  doc.setFillColor(220, 220, 220);
  doc.roundedRect(15, y, 180, 5, 2, 2, "F");
  const barColor: [number, number, number] = data.budgetUsedPct >= 80 ? red : data.budgetUsedPct >= 60 ? [245, 158, 11] : green;
  doc.setFillColor(...barColor);
  doc.roundedRect(15, y, Math.min(180, (data.budgetUsedPct / 100) * 180), 5, 2, 2, "F");
  y += 12;

  // Financial Health
  sectionLabel("Financial Health Score", y);
  y += 10;
  doc.setFillColor(...lightGray);
  doc.roundedRect(15, y, 180, 18, 3, 3, "F");
  const hColor: [number, number, number] = data.healthScore >= 60 ? green : data.healthScore >= 30 ? [245, 158, 11] : red;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...hColor);
  doc.text(`${data.healthScore}%`, 20, y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...darkGray);
  doc.text(data.healthLabel, 40, y + 12);
  y += 26;

  // ── Section: Category Breakdown ──────────────────────────
  sectionLabel("Expense Breakdown by Category", y);
  y += 10;

  const catEntries = Object.entries(data.categoryTotals).sort((a, b) => b[1] - a[1]);
  const total = catEntries.reduce((s, [, v]) => s + v, 0);

  for (const [cat, amount] of catEntries) {
    const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...darkGray);
    doc.text(cat, 15, y + 4);
    doc.text(`${pct}%`, 90, y + 4);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...black);
    doc.text(fmtPDF(amount), W - 15, y + 4, { align: "right" });

    // Mini bar
    doc.setFillColor(220, 220, 220);
    doc.roundedRect(105, y, 70, 3.5, 1, 1, "F");
    doc.setFillColor(...gold);
    doc.roundedRect(105, y, Math.max(2, (pct / 100) * 70), 3.5, 1, 1, "F");
    y += 10;

    if (y > 260) {
      doc.addPage();
      y = 20;
    }
  }

  y += 6;

  // ── Section: Savings Goals ────────────────────────────────
  if (data.goals.length > 0) {
    sectionLabel("Savings Goals Progress", y);
    y += 10;

    for (const g of data.goals) {
      if (y > 255) { doc.addPage(); y = 20; }
      const pct = g.target_amount > 0
        ? Math.min(100, Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100))
        : 0;
      const isComplete = g.status === "completed";

      doc.setFillColor(...lightGray);
      doc.roundedRect(15, y, 180, 16, 2, 2, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...black);
      doc.text(g.name || "Goal", 20, y + 6);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...darkGray);
      doc.text(`${fmtPDF(Number(g.saved_amount))} of ${fmtPDF(Number(g.target_amount))}`, 20, y + 12);

      // Status badge
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      const badgeColor = isComplete ? green : gold;
      doc.setTextColor(badgeColor[0], badgeColor[1], badgeColor[2]);
      doc.text(isComplete ? "COMPLETE" : `${pct}%`, W - 20, y + 6, { align: "right" });

      // Progress bar
      doc.setFillColor(200, 200, 200);
      doc.roundedRect(110, y + 9, 70, 3, 1, 1, "F");
      const barFill = isComplete ? green : gold;
      doc.setFillColor(barFill[0], barFill[1], barFill[2]);
      doc.roundedRect(110, y + 9, Math.max(2, (pct / 100) * 70), 3, 1, 1, "F");

      y += 20;
    }
    y += 4;
  }

  // ── Section: Net Worth ────────────────────────────────────
  if (y > 240) { doc.addPage(); y = 20; }
  sectionLabel("Portfolio & Net Worth", y);
  y += 10;

  statBox("NET WORTH", fmtPDF(data.totalWealth), gold, 15, y);
  statBox("SAVINGS", fmtPDF(data.savings), green, 77, y);
  statBox("INVESTMENTS", fmtPDF(data.investments), [59, 130, 246] as [number, number, number], 139, y);
  y += 30;

  // ── Section: Recent Transactions ─────────────────────────
  if (data.recentTxs.length > 0) {
    if (y > 220) { doc.addPage(); y = 20; }
    sectionLabel("Recent Transactions", y);
    y += 10;

    // Table header
    doc.setFillColor(...black);
    doc.rect(15, y, 180, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...gold);
    doc.text("DATE", 18, y + 5.5);
    doc.text("DESCRIPTION", 45, y + 5.5);
    doc.text("CATEGORY", 110, y + 5.5);
    doc.text("AMOUNT", W - 18, y + 5.5, { align: "right" });
    y += 10;

    for (const t of data.recentTxs.slice(0, 10)) {
      if (y > 270) { doc.addPage(); y = 20; }
      const isIncome = t.type === "income";
      const rowBg: [number, number, number] = y % 20 < 10 ? [252, 252, 252] : [245, 245, 245];
      doc.setFillColor(...rowBg);
      doc.rect(15, y - 3, 180, 8, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...darkGray);
      doc.text(t.date || "", 18, y + 2.5);
      doc.text((t.description || t.category || "").slice(0, 30), 45, y + 2.5);
      doc.text((t.category || "").slice(0, 18), 110, y + 2.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...(isIncome ? green : red));
      doc.text(`${isIncome ? "+" : "-"}${fmtPDF(Number(t.amount))}`, W - 18, y + 2.5, { align: "right" });
      y += 8;
    }
    y += 6;
  }

  // ── Footer on every page ──────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFillColor(...black);
    doc.rect(0, 285, W, 12, "F");
    doc.setFillColor(...gold);
    doc.rect(0, 284.5, W, 0.8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...gold);
    doc.text("MILIKI", 15, 291);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(140, 140, 140);
    doc.text("by VTEC Business Group · vtecgroup.co.ke", 28, 291);
    doc.text(`Page ${p} of ${pageCount}`, W - 15, 291, { align: "right" });
  }

  // Download
  const filename = `MILIKI_Report_${data.monthName}_${data.year}.pdf`;
  doc.save(filename);
  return filename;
}


export function HomePlaceholder(_props: { title?: string }) {
  useRequireAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  // Supabase Live Data Hooks
  const { data: profile } = useProfile();
  const { data: assets = [] } = useAssets();
  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(200); // fetch more for 7-day chart

  const [openRecord, setOpenRecord] = useState(false);
  const [openMpesa, setOpenMpesa] = useState(false);
  const [openGoal, setOpenGoal] = useState(false);
  const [aiTip, setAiTip] = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  // Current month calculations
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

  const totalWealth = assets.reduce((s, a) => s + Number(a.current_value), 0);
  const savings = assets.filter((a) => a.asset_type === "Savings").reduce((s, a) => s + Number(a.current_value), 0);
  const investments = assets.filter((a) => ["Stocks", "T-Bills", "Sacco"].includes(a.asset_type)).reduce((s, a) => s + Number(a.current_value), 0);

  const goalsMet = goals.filter((g) => g.status === "completed").length;
  const firstName = (profile?.full_name || "Friend").split(" ")[0];
  const initial = firstName[0]?.toUpperCase() ?? "M";
  const recentTxs = transactions.slice(0, 5);

  const notifications = useMemo(() => {
    const items: { id: string; icon: typeof AlertTriangle; color: string; text: string }[] = [];
    if (budgetUsedPct >= 90) {
      items.push({ id: "budget-critical", icon: AlertTriangle, color: "#EF4444", text: `You've used ${budgetUsedPct}% of your ${monthName} budget. High risk of overspending.` });
    } else if (budgetUsedPct >= 70) {
      items.push({ id: "budget-warning", icon: AlertTriangle, color: "#F59E0B", text: `You've used ${budgetUsedPct}% of your ${monthName} budget so far.` });
    }
    if (monthRemaining < 0) {
      items.push({ id: "overspent", icon: AlertTriangle, color: "#EF4444", text: `Deficit Alert: You have spent ${fmtKES(Math.abs(monthRemaining))} more than your registered income this month.` });
    }
    const dueSoonGoals = goals.filter((g) => {
      if (g.status === "completed" || !g.target_date) return false;
      const daysLeft = (new Date(g.target_date).getTime() - Date.now()) / 86400000;
      return daysLeft >= 0 && daysLeft <= 7;
    });
    dueSoonGoals.forEach((g) => {
      items.push({ id: `goal-${g.id}`, icon: Target, color: "#D4AF37", text: `Goal Target: "${g.title}" is scheduled for completion in less than 7 days.` });
    });
    if (items.length === 0 && monthIncome > 0) {
      items.push({ id: "on-track", icon: CheckCircle2, color: "#22C55E", text: `Excellent discipline. Your ${monthName} cashflow is completely healthy.` });
    }
    return items;
  }, [budgetUsedPct, monthRemaining, monthIncome, monthName, goals]);

  const animatedIncome = useCountUp(monthIncome);
  const animatedExpenses = useCountUp(monthExpenses);
  const animatedRemaining = useCountUp(Math.abs(monthRemaining));
  const animatedHealth = useCountUp(healthScore);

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
        const res = await fetch("/api/mali/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: `Based on this user's financial snapshot, give one short powerful wealth tip in 1-2 sentences. Be specific to their numbers. No labels or formatting, just the tip. Context: ${JSON.stringify(context)}`, context }),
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

  // PDF download handler
  const handleDownloadPDF = async () => {
    setPdfLoading(true);
    try {
      const filename = await generateMilikiPDF({
        profile,
        monthName,
        year: now.getFullYear(),
        monthIncome,
        monthExpenses,
        monthRemaining,
        budgetUsedPct,
        healthScore,
        healthLabel,
        categoryTotals,
        goals,
        totalWealth,
        savings,
        investments,
        recentTxs: transactions.slice(0, 15),
      });
      notify.success(`Report downloaded: ${filename}`);
    } catch (e: any) {
      notify.warning("Could not generate PDF. Please try again.");
      console.error(e);
    } finally {
      setPdfLoading(false);
    }
  };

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
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in relative"
      style={{
        paddingTop: 20,
        background: isDay ? "linear-gradient(180deg, #F0E8D0 0%, #F5F0E8 40%, #EDE5D0 100%)" : "#0A0A0A",
        transition: "background 1s ease",
      }}
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, letterSpacing: 2 }}>KARIBU,</p>
          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: textPrimary }}>{firstName}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="transition-transform active:scale-90 hover:scale-105"
            style={{ width: 36, height: 36, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.1)" : "#1A1A1A", border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative" }}
          >
            <Bell size={18} color={gold} strokeWidth={1.75} />
            {notifications.length > 0 && notifications[0].id !== "on-track" && (
              <div style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", background: "#EF4444", border: `1.5px solid ${isDay ? "#F5F0E8" : "#0A0A0A"}` }} />
            )}
          </button>
          <button
            onClick={() => navigate({ to: "/profile" })}
            aria-label="Go to profile tab"
            className="transition-all duration-150 active:scale-90 hover:scale-105 shadow-sm"
            style={{ width: 40, height: 40, borderRadius: "50%", background: "linear-gradient(135deg, #D4AF37, #A8860C)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter", fontWeight: 700, fontSize: 16, color: "#0A0A0A", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer", padding: 0, userSelect: "none" }}
          >
            {initial}
          </button>
        </div>

        {notifOpen && (
          <div
            className="fixed top-16 right-4 w-[calc(100vw-32px)] max-w-[340px] z-50 animate-in fade-in slide-in-from-top-2 duration-150"
            style={{ background: isDay ? "#FFFFFF" : "#141414", border: `1px solid ${isDay ? "rgba(139,105,20,0.25)" : "rgba(212,175,55,0.25)"}`, borderRadius: 20, padding: 16, boxShadow: isDay ? "0 12px 40px -8px rgba(139,105,20,0.3)" : "0 16px 40px -8px rgba(0,0,0,0.8)" }}
          >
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
                    <div className="p-1.5 rounded-lg mt-0.5 flex-shrink-0" style={{ background: `${n.color}18` }}>
                      <NIcon size={16} color={n.color} />
                    </div>
                    <p style={{ fontFamily: "Inter", fontSize: 12, color: textPrimary, lineHeight: 1.4 }}>{n.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Day mode greeting ────────────────────────────── */}
      {isDay && (
        <div className="px-5" style={{ marginTop: 8 }}>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#8B6914", fontWeight: 500 }}>
            Good {new Date().getHours() < 12 ? "morning" : "afternoon"} — here is your financial overview.
          </p>
        </div>
      )}

      {/* ── THIS MONTH hero card ─────────────────────────── */}
      <div className="px-5" style={{ marginTop: isDay ? 12 : 20 }}>
        <div style={{ background: theme.heroGradient, border: `1px solid ${theme.cardBorder}`, borderRadius: 24, padding: 22, boxShadow: theme.heroGlow, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)" }} />
          <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />

          <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.6)" }}>THIS MONTH</p>
              <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>{monthName} Budget</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 20, padding: "4px 10px" }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E", animation: "pulse 2s ease-in-out infinite" }} />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#22C55E", fontWeight: 600 }}>LIVE</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
            {[
              { label: "INCOME",    value: "KES " + animatedIncome.toLocaleString("en-US"),    color: "#22C55E" },
              { label: "SPENT",     value: "KES " + animatedExpenses.toLocaleString("en-US"),  color: "#EF4444" },
              { label: "REMAINING", value: (monthRemaining < 0 ? "-" : "") + "KES " + animatedRemaining.toLocaleString("en-US"), color: monthRemaining >= 0 ? "#D4AF37" : "#EF4444" },
            ].map((item) => (
              <div key={item.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>{item.label}</p>
                <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: item.color, lineHeight: 1.2 }}>{item.value}</p>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: 16 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>Budget used</span>
              <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: budgetUsedPct >= 80 ? "#EF4444" : "#D4AF37" }}>{budgetUsedPct}%</span>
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
        </div>
      </div>

      {/* ── Net Worth strip ──────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 10 }}>
        <div style={{ ...surface, borderRadius: 14, padding: "13px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Wallet size={15} color={gold} strokeWidth={1.5} />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1.5 }}>NET WORTH</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: gold }}>{fmtKES(totalWealth)}</span>
            <div style={{ width: 1, height: 14, background: isDay ? "#D4C89A" : "#2A2A2A" }} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>S: <span style={{ color: textPrimary }}>{fmtKES(savings)}</span></span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>I: <span style={{ color: textPrimary }}>{fmtKES(investments)}</span></span>
          </div>
        </div>
      </div>

      {/* ── Quick Actions ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: textMuted, marginBottom: 12 }}>QUICK ACTIONS</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
          {[
            { icon: Plus,        label: "Add\nTransaction", onClick: () => setOpenRecord(true) },
            { icon: Smartphone,  label: "M-Pesa\nSync",     onClick: () => setOpenMpesa(true) },
            { icon: Target,      label: "New\nGoal",         onClick: () => setOpenGoal(true) },
            { icon: TrendingUp,  label: "Projector",         onClick: () => navigate({ to: "/projector" }) },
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
            <p className="font-display" style={{ fontSize: 32, fontWeight: 700, marginTop: 6, lineHeight: 1, color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : healthColor }}>
              {animatedHealth}%
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 6, lineHeight: 1.5 }}>{healthLabel}</p>
          </div>
          <div style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}>
            <svg width={76} height={76} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={38} cy={38} r={34} fill="none" stroke={isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.05)"} strokeWidth={7} />
              <circle cx={38} cy={38} r={34} fill="none" stroke={healthScore === 0 ? (isDay ? "#D4C89A" : "#2A2A2A") : healthColor} strokeOpacity={0.85} strokeWidth={7} strokeDasharray={`${(healthScore / 100) * 213.6} 213.6`} strokeLinecap="round" style={{ transition: "stroke-dasharray 1s ease" }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: healthScore === 0 ? (isDay ? "#C0B090" : "#555") : textPrimary }}>
              {animatedHealth}%
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          NEW: 7-DAY INCOME vs EXPENSE TREND CHART
      ══════════════════════════════════════════════ */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <TrendChart
          transactions={transactions}
          isDay={isDay}
          textMuted={textMuted}
          textPrimary={textPrimary}
          surface={surface}
        />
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
            <span style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#22C55E", fontWeight: 700 }}>
              {tipLoading ? "MILIKI AI THINKING..." : "MILIKI AI WEALTH TIP"}
            </span>
          </div>
          {tipLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[100, 85, 60].map((w) => (
                <div key={w} style={{ height: 10, width: `${w}%`, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)", borderRadius: 6 }} />
              ))}
            </div>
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
                  <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color, flexShrink: 0, marginLeft: 8 }}>
                    {isIncome ? "+" : "-"}{fmtKES(Number(t.amount))}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════
          NEW: MILIKI MONTHLY REPORT — PDF DOWNLOAD
      ══════════════════════════════════════════════ */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div style={{
          background: isDay
            ? "linear-gradient(145deg, #FFFDF0, #FFF8E0)"
            : "linear-gradient(145deg, #1A1800, #141200)",
          border: `1px solid ${isDay ? "rgba(212,175,55,0.35)" : "rgba(212,175,55,0.25)"}`,
          borderRadius: 20, padding: 20,
          boxShadow: isDay ? "0 2px 16px rgba(212,175,55,0.08)" : "0 4px 24px rgba(212,175,55,0.05)",
        }}>
          {/* Header row */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <FileText size={15} color="#D4AF37" />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: isDay ? "#8B6914" : "#D4AF37", fontWeight: 700 }}>
                MONTHLY REPORT
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: textMuted, marginTop: 1 }}>
                {monthName} {now.getFullYear()} · MILIKI Branded PDF
              </p>
            </div>
          </div>

          {/* What's inside */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            {[
              "Budget overview & health score",
              "Expense breakdown by category",
              "Savings goals progress",
              "Net worth & portfolio snapshot",
              "Recent transactions log",
            ].map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#D4AF37", flexShrink: 0 }} />
                <span style={{ fontFamily: "Inter", fontSize: 11, color: textMuted }}>{item}</span>
              </div>
            ))}
          </div>

          {/* Download button */}
          <button
            onClick={handleDownloadPDF}
            disabled={pdfLoading}
            style={{
              width: "100%", height: 46, borderRadius: 12,
              background: pdfLoading
                ? "rgba(212,175,55,0.3)"
                : "linear-gradient(135deg, #D4AF37, #A8860C)",
              border: "none",
              color: "#0A0A0A",
              fontFamily: "Inter", fontSize: 13, fontWeight: 700,
              cursor: pdfLoading ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              transition: "opacity 0.2s ease",
            }}
          >
            {pdfLoading ? (
              <>
                <Sparkles size={16} color="#0A0A0A" />
                Generating Report...
              </>
            ) : (
              <>
                <Download size={16} color="#0A0A0A" />
                Download {monthName} Report
              </>
            )}
          </button>

          <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, marginTop: 10, textAlign: "center", lineHeight: 1.5 }}>
            PDF is generated locally from your live data. Nothing is uploaded externally.
          </p>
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
