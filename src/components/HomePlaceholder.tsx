import { useMemo, useState } from "react";
import {
  Bell,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Plus,
  Smartphone,
  Target,
  TrendingUp,
  Lightbulb,
  ChevronRight,
  Activity,
  Wallet,
  PieChart,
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
import { RecordTransactionModal } from "./modals/RecordTransactionModal";
import { MpesaSyncModal } from "./modals/MpesaSyncModal";
import { GoalModal } from "./modals/GoalModal";
import { useNavigate } from "@tanstack/react-router";

const WEALTH_TIPS = [
  "Saving 10% of every income — no matter the amount — is the first habit that separates wealth builders from everyone else.",
  "Compound interest rewards patience. KES 5,000 saved monthly at 12% annual return becomes over KES 1.2M in 10 years.",
  "Your net worth is not your salary. It is the gap between what you earn and what you keep. MILIKI helps you protect that gap.",
];

const fmtKES = (n: number) => "KES " + Math.round(n).toLocaleString("en-US");

const EXPENSE_CATEGORY_COLORS: Record<string, string> = {
  Food: "#EF4444",
  Transport: "#F97316",
  Rent: "#8B5CF6",
  Utilities: "#3B82F6",
  Entertainment: "#EC4899",
  Health: "#10B981",
  Education: "#F59E0B",
  Other: "#6B7280",
};

export function HomePlaceholder(_props: { title?: string }) {
  useRequireAuth();
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: assets = [] } = useAssets();
  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(50);

  const [openRecord, setOpenRecord] = useState(false);
  const [openMpesa, setOpenMpesa] = useState(false);
  const [openGoal, setOpenGoal] = useState(false);

  const tip = useMemo(() => {
    const d = new Date();
    const dayIndex = Math.floor(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000
    );
    return WEALTH_TIPS[dayIndex % WEALTH_TIPS.length];
  }, []);

  // Current month calculations
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  const monthTransactions = transactions.filter((t) =>
    t.date?.startsWith(currentMonth)
  );
  const monthIncome = monthTransactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const monthExpenses = monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);
  const monthRemaining = monthIncome - monthExpenses;
  const budgetUsedPct = monthIncome > 0
    ? Math.min(100, Math.round((monthExpenses / monthIncome) * 100))
    : 0;

  // Spending by category (top 3)
  const categoryTotals = monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((acc: Record<string, number>, t) => {
      const cat = t.category || "Other";
      acc[cat] = (acc[cat] || 0) + Number(t.amount);
      return acc;
    }, {});
  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
// Net worth
  const totalWealth = assets.reduce((s, a) => s + Number(a.current_value), 0);
  const savings = assets
    .filter((a) => a.asset_type === "Savings")
    .reduce((s, a) => s + Number(a.current_value), 0);
  const investments = assets
    .filter((a) => ["Stocks", "T-Bills", "Sacco"].includes(a.asset_type))
    .reduce((s, a) => s + Number(a.current_value), 0);

  // Financial health score (simple calc)
  const healthScore = monthIncome > 0
    ? Math.min(100, Math.round(((monthIncome - monthExpenses) / monthIncome) * 100))
    : 0;
  const healthColor = healthScore >= 60 ? "#22C55E" : healthScore >= 30 ? "#F59E0B" : "#EF4444";

  const goalsMet = goals.filter((g) => g.status === "completed").length;
  const firstName = (profile?.full_name || "Friend").split(" ")[0];
  const initial = firstName[0]?.toUpperCase() ?? "M";

  // Recent 5 transactions for activity feed
  const recentTransactions = transactions.slice(0, 5);

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>
            KARIBU,
          </p>
          <h1
            className="font-display text-white"
            style={{ fontSize: 24, fontWeight: 700, marginTop: 2 }}
          >
            {firstName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Bell size={20} color="#D4AF37" strokeWidth={1.75} />
          <div
            className="flex items-center justify-center text-white"
            style={{
              width: 40, height: 40, borderRadius: "50%",
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              fontFamily: "Inter", fontWeight: 700, fontSize: 16,
            }}
          >
            {initial}
          </div>
        </div>
      </div>

      {/* THIS MONTH — Budget Hero Card */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <div
          style={{
            background: "linear-gradient(135deg, #1A1A0A 0%, #1A1500 50%, #0A0A0A 100%)",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 20,
            padding: 24,
          }}
        >
          <div className="flex items-center justify-between">
            <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "#A0A0A0" }}>
              THIS MONTH — {monthName.toUpperCase()}
            </p>
            <div className="flex items-center" style={{ gap: 4 }}>
              <Clock size={11} color="#555555" />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#555555" }}>Live</span>
            </div>
          </div>

          {/* Income / Spent / Remaining */}
          <div className="grid grid-cols-3" style={{ gap: 8, marginTop: 16 }}>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 2, color: "#A0A0A0" }}>INCOME</p>
              <p style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: "#22C55E", marginTop: 4 }}>
                {fmtKES(monthIncome)}
              </p>
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 2, color: "#A0A0A0" }}>SPENT</p>
              <p style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: "#EF4444", marginTop: 4 }}>
                {fmtKES(monthExpenses)}
              </p>
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 9, letterSpacing: 2, color: "#A0A0A0" }}>REMAINING</p>
              <p
                style={{
                  fontFamily: "Inter", fontSize: 15, fontWeight: 700, marginTop: 4,
                  color: monthRemaining >= 0 ? "#D4AF37" : "#EF4444",
                }}
              >
                {monthRemaining < 0 ? "-" : ""}{fmtKES(Math.abs(monthRemaining))}
              </p>
            </div>
          </div>

          {/* Budget progress bar */}
          <div style={{ marginTop: 16 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0" }}>Budget used</span>
              <span style={{ fontFamily: "Inter", fontSize: 10, fontWeight: 700, color: budgetUsedPct >= 80 ? "#EF4444" : "#D4AF37" }}>
                {budgetUsedPct}%
              </span>
            </div>
            <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${budgetUsedPct}%`,
                  borderRadius: 99,
                  background: budgetUsedPct >= 80
                    ? "linear-gradient(90deg, #EF4444, #DC2626)"
                    : "linear-gradient(90deg, #D4AF37, #A8860C)",
                  transition: "width 0.6s ease",
                }}
              />
            </div>
          </div>

          {/* Goals met strip */}
          <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "14px 0" }} />
          <div className="flex items-center justify-between">
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
              Goals met: <span style={{ color: "#FFFFFF", fontWeight: 700 }}>{goalsMet}/{goals.length}</span>
            </span>
            <button
              onClick={() => navigate({ to: "/goals" })}
              className="flex items-center"
              style={{ gap: 2 }}
            >
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.7)" }}>View goals</span>
              <ChevronRight size={11} color="rgba(212,175,55,0.7)" />
            </button>
          </div>
        </div>
      </div>

      {/* Net Worth compact strip */}
      <div className="px-5" style={{ marginTop: 10 }}>
        <div
          className="flex items-center justify-between"
          style={{
            background: "#111111",
            border: "1px solid rgba(212,175,55,0.12)",
            borderRadius: 12,
            padding: "12px 16px",
          }}
        >
          <div className="flex items-center" style={{ gap: 8 }}>
            <Wallet size={16} color="#D4AF37" strokeWidth={1.5} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 1 }}>NET WORTH</span>
          </div>
          <div className="flex items-center" style={{ gap: 12 }}>
            <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#D4AF37" }}>
              {fmtKES(totalWealth)}
            </span>
            <div style={{ width: 1, height: 14, background: "#333" }} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
              S: <span style={{ color: "#FFF" }}>{fmtKES(savings)}</span>
            </span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
              I: <span style={{ color: "#FFF" }}>{fmtKES(investments)}</span>
            </span>
          </div>
        </div>
      </div>
 {/* Quick Actions */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <p style={{ fontFamily: "Inter", fontSize: 12, letterSpacing: 1, color: "#A0A0A0", marginBottom: 12 }}>
          Quick Actions
        </p>
        <div className="flex overflow-x-auto" style={{ gap: 10, scrollbarWidth: "none" }}>
          <ActionBtn icon={Plus} label="Add Transaction" onClick={() => setOpenRecord(true)} />
          <ActionBtn icon={Smartphone} label="M-Pesa Sync" onClick={() => setOpenMpesa(true)} />
          <ActionBtn icon={Target} label="New Goal" onClick={() => setOpenGoal(true)} />
          <ActionBtn icon={TrendingUp} label="Projector" onClick={() => navigate({ to: "/projector" })} />
        </div>
      </div>

      {/* Financial Health */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          className="flex items-center"
          style={{
            background: "#111111",
            border: "1px solid rgba(212,175,55,0.2)",
            borderRadius: 16,
            padding: 20,
          }}
        >
          <div style={{ flex: "0 0 60%" }}>
            <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#A0A0A0" }}>
              FINANCIAL HEALTH
            </p>
            {monthIncome === 0 ? (
              <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.5, maxWidth: 180, marginTop: 8 }}>
                Add your income and expenses to generate your score.
              </p>
            ) : (
              <>
                <p
                  className="font-display"
                  style={{ fontSize: 28, fontWeight: 700, color: healthColor, marginTop: 6, lineHeight: 1 }}
                >
                  {healthScore}%
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 6 }}>
                  {healthScore >= 60 ? "You're saving well this month 💪" : healthScore >= 30 ? "Watch your spending" : "Expenses exceed income ⚠️"}
                </p>
              </>
            )}
          </div>
          <div className="flex items-center justify-center" style={{ flex: "0 0 40%" }}>
            <div style={{ position: "relative", width: 72, height: 72 }}>
              <svg width={72} height={72}>
                <circle cx={36} cy={36} r={33} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={6} />
                <circle
                  cx={36} cy={36} r={33}
                  fill="none"
                  stroke={healthColor}
                  strokeOpacity={0.8}
                  strokeWidth={6}
                  strokeDasharray={`${(healthScore / 100) * 207} 207`}
                  strokeLinecap="round"
                  transform="rotate(-90 36 36)"
                />
              </svg>
              <div
                style={{
                  position: "absolute", inset: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#FFFFFF",
                }}
              >
                {monthIncome === 0 ? "0%" : `${healthScore}%`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Spending Breakdown — top 3 categories */}
      {topCategories.length > 0 && (
        <div className="px-5" style={{ marginTop: 16 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <p style={{ fontFamily: "Inter", fontSize: 12, letterSpacing: 1, color: "#A0A0A0" }}>
              Top Spending
            </p>
            <div className="flex items-center" style={{ gap: 4 }}>
              <PieChart size={12} color="#A0A0A0" />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0" }}>{monthName}</span>
            </div>
          </div>
          <div
            style={{
              background: "#111111",
              border: "1px solid rgba(212,175,55,0.15)",
              borderRadius: 16,
              overflow: "hidden",
            }}
          >
            {topCategories.map(([cat, amount], i) => {
              const pct = monthExpenses > 0 ? Math.round((amount / monthExpenses) * 100) : 0;
              const color = EXPENSE_CATEGORY_COLORS[cat] || "#6B7280";
              return (
                <div
                  key={cat}
                  style={{
                    padding: "14px 16px",
                    borderBottom: i < topCategories.length - 1 ? "1px solid #1A1A1A" : "none",
                  }}
                >
                  <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                    <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", fontWeight: 600 }}>{cat}</span>
                    <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color }}>
                      {fmtKES(amount)}
                    </span>
                  </div>
                  <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%", width: `${pct}%`,
                        borderRadius: 99, background: color, opacity: 0.8,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Wealth Tip */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          style={{
            background: "#0A1A0A",
            border: "1px solid rgba(34,197,94,0.2)",
            borderRadius: 16,
            padding: 20,
          }}
        >
          <div className="flex items-center" style={{ gap: 6 }}>
            <Lightbulb size={16} color="#22C55E" />
            <span style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 2, color: "#22C55E" }}>
              WEALTH TIP
            </span>
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", lineHeight: 1.6, marginTop: 10 }}>
            {tip}
          </p>
          <div className="flex items-center justify-end" style={{ gap: 2, marginTop: 8 }}>
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.7)" }}>Tap for more</span>
            <ChevronRight size={12} color="rgba(212,175,55,0.7)" />
          </div>
        </div>
      </div>
 {/* Recent Activity */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <p style={{ fontFamily: "Inter", fontSize: 12, letterSpacing: 1, color: "#A0A0A0", marginBottom: 12 }}>
          Recent Activity
        </p>
        {recentTransactions.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center text-center"
            style={{
              background: "#111111",
              border: "1px dashed rgba(212,175,55,0.2)",
              borderRadius: 16,
              padding: 24,
            }}
          >
            <Activity size={32} color="#D4AF37" style={{ opacity: 0.4 }} strokeWidth={1.5} className="miliki-icon-pulse" />
            <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 8 }}>No transactions yet.</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>
              Start by adding your income or logging an expense.
            </p>
          </div>
        ) : (
          <div
            style={{
              background: "#111111",
              border: "1px solid rgba(212,175,55,0.15)",
              borderRadius: 16,
              overflow: "hidden",
            }}
          >
            {recentTransactions.map((t, i) => {
              const isIncome = t.type === "income";
              const Icon = isIncome ? ArrowUpRight : ArrowDownLeft;
              const color = isIncome ? "#22C55E" : "#EF4444";
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between"
                  style={{
                    padding: "14px 16px",
                    borderBottom: i < recentTransactions.length - 1 ? "1px solid #1A1A1A" : "none",
                  }}
                >
                  <div className="flex items-center" style={{ gap: 12, minWidth: 0 }}>
                    <div
                      style={{
                        width: 32, height: 32, borderRadius: "50%",
                        background: isIncome ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}
                    >
                      <Icon size={16} color={color} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p
                        style={{
                          fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", fontWeight: 600,
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        }}
                      >
                        {t.description || t.category}
                      </p>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>{t.date}</p>
                    </div>
                  </div>
                  <span style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color }}>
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

function ActionBtn({
  icon: Icon,
  label,
  onClick,
}: {
  icon: any;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center flex-1"
      style={{
        minWidth: 72,
        background: "#1A1A1A",
        border: "1px solid rgba(212,175,55,0.15)",
        borderRadius: 14,
        padding: 14,
        gap: 8,
      }}
    >
      <Icon size={22} color="#D4AF37" strokeWidth={1.75} />
      <span style={{ fontFamily: "Inter", fontSize: 11, color: "#FFFFFF", textAlign: "center" }}>{label}</span>
    </button>
  );
}

void notify;