import { useMemo, useState, useEffect } from "react";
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
  Sparkles,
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
  const [aiTip, setAiTip] = useState<string>("");
  const [tipLoading, setTipLoading] = useState(false);

  // ── Current month ─────────────────────────────────────────────
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthName = now.toLocaleString("en-US", { month: "long" });

  const monthTxs = transactions.filter((t) =>
    t.date?.startsWith(currentMonth)
  );
  const monthIncome = monthTxs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const monthExpenses = monthTxs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);
  const monthRemaining = monthIncome - monthExpenses;
  const budgetUsedPct =
    monthIncome > 0
      ? Math.min(100, Math.round((monthExpenses / monthIncome) * 100))
      : monthExpenses > 0
      ? 100
      : 0;

  // ── Health score — clamped 0–100 ──────────────────────────────
  const healthScore =
    monthIncome > 0
      ? Math.max(0, Math.min(100, Math.round(((monthIncome - monthExpenses) / monthIncome) * 100)))
      : 0;
  const healthColor =
    healthScore >= 60 ? "#22C55E" : healthScore >= 30 ? "#F59E0B" : "#EF4444";
  const healthLabel =
    healthScore >= 60
      ? "Saving well this month 💪"
      : healthScore >= 30
      ? "Watch your spending"
      : monthExpenses > 0
      ? "Expenses exceed income ⚠️"
      : "Add transactions to score";

  // ── Top 3 spending categories ─────────────────────────────────
  const categoryTotals = monthTxs
    .filter((t) => t.type === "expense")
    .reduce((acc: Record<string, number>, t) => {
      const cat = t.category || "Other";
      acc[cat] = (acc[cat] || 0) + Number(t.amount);
      return acc;
    }, {});
  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // ── Net worth ─────────────────────────────────────────────────
  const totalWealth = assets.reduce(
    (s, a) => s + Number(a.current_value),
    0
  );
  const savings = assets
    .filter((a) => a.asset_type === "Savings")
    .reduce((s, a) => s + Number(a.current_value), 0);
  const investments = assets
    .filter((a) => ["Stocks", "T-Bills", "Sacco"].includes(a.asset_type))
    .reduce((s, a) => s + Number(a.current_value), 0);

  const goalsMet = goals.filter((g) => g.status === "completed").length;
  const firstName = (profile?.full_name || "Friend").split(" ")[0];
  const initial = firstName[0]?.toUpperCase() ?? "M";
  const recentTxs = transactions.slice(0, 5);

  // ── Fallback tip (deterministic by day) ──────────────────────
  const fallbackTip = useMemo(() => {
    const d = new Date();
    const idx = Math.floor(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000
    );
    return FALLBACK_TIPS[idx % FALLBACK_TIPS.length];
  }, []);

  // ── Fetch MALI AI tip on mount ────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const fetchTip = async () => {
      setTipLoading(true);
      try {
        const context = {
          monthIncome,
          monthExpenses,
          monthRemaining,
          healthScore,
          topCategories: topCategories.map(([cat, amt]) => ({ cat, amt })),
          totalWealth,
          goalsMet,
          totalGoals: goals.length,
        };
        const res = await fetch("/api/mali/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `Based on this user's financial snapshot, give one short powerful wealth tip in 1-2 sentences. Be specific to their numbers. Context: ${JSON.stringify(context)}. Reply with just the tip text, no labels or formatting.`,
            context,
          }),
        });
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        const tip =
          data?.reply ||
          data?.insights?.[0]?.detail ||
          "";
        if (!cancelled && tip) setAiTip(tip);
      } catch {
        // silently fall back
      } finally {
        if (!cancelled) setTipLoading(false);
      }
    };
    // Only fetch if we have some data
    if (transactions.length > 0 || assets.length > 0) {
      fetchTip();
    }
    return () => { cancelled = true; };
  }, [transactions.length, assets.length]);

  const displayTip = aiTip || fallbackTip;

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 11,
              color: "#A0A0A0",
              letterSpacing: 2,
            }}
          >
            KARIBU,
          </p>
          <h1
            className="font-display text-white"
            style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}
          >
            {firstName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "#1A1A1A",
              border: "1px solid rgba(212,175,55,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Bell size={18} color="#D4AF37" strokeWidth={1.75} />
          </button>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "Inter",
              fontWeight: 700,
              fontSize: 16,
              color: "#0A0A0A",
            }}
          >
            {initial}
          </div>
        </div>
      </div>

      {/* ── THIS MONTH hero card ────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <div
          style={{
            background:
              "linear-gradient(145deg, #1C1A00 0%, #1A1200 40%, #0D0C00 100%)",
            border: "1px solid rgba(212,175,55,0.35)",
            borderRadius: 24,
            padding: 22,
            boxShadow:
              "0 4px 32px rgba(212,175,55,0.08), inset 0 1px 0 rgba(212,175,55,0.12)",
          }}
        >
          {/* Card header */}
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: 18 }}
          >
            <div>
              <p
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  letterSpacing: 3,
                  color: "#A0A0A0",
                }}
              >
                THIS MONTH
              </p>
              <p
                style={{
                  fontFamily: "Inter",
                  fontSize: 15,
                  fontWeight: 700,
                  color: "#D4AF37",
                  marginTop: 2,
                }}
              >
                {monthName} Budget
              </p>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                background: "rgba(34,197,94,0.1)",
                border: "1px solid rgba(34,197,94,0.2)",
                borderRadius: 20,
                padding: "4px 10px",
              }}
            >
              <div
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#22C55E",
                }}
              />
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  color: "#22C55E",
                  fontWeight: 600,
                }}
              >
                LIVE
              </span>
            </div>
          </div>

          {/* Income / Spent / Remaining */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 8,
              marginBottom: 18,
            }}
          >
            {[
              { label: "INCOME", value: fmtKES(monthIncome), color: "#22C55E" },
              { label: "SPENT", value: fmtKES(monthExpenses), color: "#EF4444" },
              {
                label: "REMAINING",
                value:
                  (monthRemaining < 0 ? "-" : "") +
                  fmtKES(Math.abs(monthRemaining)),
                color: monthRemaining >= 0 ? "#D4AF37" : "#EF4444",
              },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: 12,
                  padding: "10px 8px",
                  border: "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <p
                  style={{
                    fontFamily: "Inter",
                    fontSize: 8,
                    letterSpacing: 2,
                    color: "#666",
                    marginBottom: 5,
                  }}
                >
                  {item.label}
                </p>
                <p
                  style={{
                    fontFamily: "Inter",
                    fontSize: 12,
                    fontWeight: 700,
                    color: item.color,
                    lineHeight: 1.2,
                  }}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Budget progress bar */}
          <div style={{ marginBottom: 16 }}>
            <div
              className="flex items-center justify-between"
              style={{ marginBottom: 7 }}
            >
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  color: "#A0A0A0",
                }}
              >
                Budget used
              </span>
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 11,
                  fontWeight: 700,
                  color: budgetUsedPct >= 80 ? "#EF4444" : "#D4AF37",
                }}
              >
                {budgetUsedPct}%
              </span>
            </div>
            <div
              style={{
                height: 7,
                background: "rgba(255,255,255,0.06)",
                borderRadius: 99,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${budgetUsedPct}%`,
                  borderRadius: 99,
                  background:
                    budgetUsedPct >= 80
                      ? "linear-gradient(90deg, #EF4444, #DC2626)"
                      : "linear-gradient(90deg, #D4AF37, #A8860C)",
                  transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
                  boxShadow:
                    budgetUsedPct >= 80
                      ? "0 0 8px rgba(239,68,68,0.5)"
                      : "0 0 8px rgba(212,175,55,0.4)",
                }}
              />
            </div>
          </div>

          {/* Goals strip */}
          <div
            style={{
              height: 1,
              background: "rgba(212,175,55,0.1)",
              marginBottom: 12,
            }}
          />
          <div className="flex items-center justify-between">
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 11,
                color: "#A0A0A0",
              }}
            >
              Goals met:{" "}
              <span style={{ color: "#FFFFFF", fontWeight: 700 }}>
                {goalsMet}/{goals.length}
              </span>
            </span>
            <button
              onClick={() => navigate({ to: "/goals" })}
              className="flex items-center"
              style={{ gap: 3 }}
            >
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  color: "rgba(212,175,55,0.7)",
                }}
              >
                View goals
              </span>
              <ChevronRight size={11} color="rgba(212,175,55,0.7)" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Net Worth strip ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 10 }}>
        <div
          style={{
            background: "#111111",
            border: "1px solid rgba(212,175,55,0.12)",
            borderRadius: 14,
            padding: "13px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <Wallet size={15} color="#D4AF37" strokeWidth={1.5} />
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 10,
                color: "#A0A0A0",
                letterSpacing: 1.5,
              }}
            >
              NET WORTH
            </span>
          </div>
          <div
            style={{ display: "flex", alignItems: "center", gap: 10 }}
          >
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 15,
                fontWeight: 700,
                color: "#D4AF37",
              }}
            >
              {fmtKES(totalWealth)}
            </span>
            <div
              style={{
                width: 1,
                height: 14,
                background: "#2A2A2A",
              }}
            />
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 11,
                color: "#A0A0A0",
              }}
            >
              S:{" "}
              <span style={{ color: "#FFF" }}>{fmtKES(savings)}</span>
            </span>
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 11,
                color: "#A0A0A0",
              }}
            >
              I:{" "}
              <span style={{ color: "#FFF" }}>
                {fmtKES(investments)}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* ── Quick Actions ───────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 11,
            letterSpacing: 1.5,
            color: "#A0A0A0",
            marginBottom: 12,
          }}
        >
          QUICK ACTIONS
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr 1fr",
            gap: 10,
          }}
        >
          {[
            {
              icon: Plus,
              label: "Add\nTransaction",
              onClick: () => setOpenRecord(true),
            },
            {
              icon: Smartphone,
              label: "M-Pesa\nSync",
              onClick: () => setOpenMpesa(true),
            },
            {
              icon: Target,
              label: "New\nGoal",
              onClick: () => setOpenGoal(true),
            },
            {
              icon: TrendingUp,
              label: "Projector",
              onClick: () => navigate({ to: "/projector" }),
            },
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              style={{
                background: "#141414",
                border: "1px solid rgba(212,175,55,0.15)",
                borderRadius: 16,
                padding: "14px 8px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                cursor: "pointer",
                transition: "border-color 0.2s",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background:
                    "linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={18} color="#D4AF37" strokeWidth={1.75} />
              </div>
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  color: "#FFFFFF",
                  textAlign: "center",
                  lineHeight: 1.4,
                  whiteSpace: "pre-line",
                }}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Financial Health ────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div
          style={{
            background: "#111111",
            border: "1px solid rgba(212,175,55,0.15)",
            borderRadius: 20,
            padding: 20,
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div style={{ flex: 1 }}>
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 10,
                letterSpacing: 2,
                color: "#A0A0A0",
              }}
            >
              FINANCIAL HEALTH
            </p>
            <p
              className="font-display"
              style={{
                fontSize: 32,
                fontWeight: 700,
                color: healthScore === 0 ? "#555" : healthColor,
                marginTop: 6,
                lineHeight: 1,
              }}
            >
              {healthScore}%
            </p>
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 11,
                color: "#A0A0A0",
                marginTop: 6,
                lineHeight: 1.5,
              }}
            >
              {healthLabel}
            </p>
          </div>
          {/* Animated ring */}
          <div
            style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}
          >
            <svg width={76} height={76} style={{ transform: "rotate(-90deg)" }}>
              <circle
                cx={38}
                cy={38}
                r={34}
                fill="none"
                stroke="rgba(255,255,255,0.05)"
                strokeWidth={7}
              />
              <circle
                cx={38}
                cy={38}
                r={34}
                fill="none"
                stroke={healthScore === 0 ? "#2A2A2A" : healthColor}
                strokeOpacity={0.85}
                strokeWidth={7}
                strokeDasharray={`${(healthScore / 100) * 213.6} 213.6`}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 1s ease" }}
              />
            </svg>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "Inter",
                fontSize: 14,
                fontWeight: 700,
                color: healthScore === 0 ? "#555" : "#FFFFFF",
              }}
            >
              {healthScore}%
            </div>
          </div>
        </div>
      </div>

      {/* ── Top Spending ────────────────────────────────────── */}
      {topCategories.length > 0 && (
        <div className="px-5" style={{ marginTop: 18 }}>
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: 12 }}
          >
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 11,
                letterSpacing: 1.5,
                color: "#A0A0A0",
              }}
            >
              TOP SPENDING
            </p>
            <div
              style={{ display: "flex", alignItems: "center", gap: 4 }}
            >
              <PieChart size={11} color="#A0A0A0" />
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  color: "#A0A0A0",
                }}
              >
                {monthName}
              </span>
            </div>
          </div>
          <div
            style={{
              background: "#111111",
              border: "1px solid rgba(212,175,55,0.12)",
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {topCategories.map(([cat, amount], i) => {
              const pct =
                monthExpenses > 0
                  ? Math.round((amount / monthExpenses) * 100)
                  : 0;
              const color = CATEGORY_COLORS[cat] || "#6B7280";
              return (
                <div
                  key={cat}
                  style={{
                    padding: "14px 16px",
                    borderBottom:
                      i < topCategories.length - 1
                        ? "1px solid #1A1A1A"
                        : "none",
                  }}
                >
                  <div
                    className="flex items-center justify-between"
                    style={{ marginBottom: 7 }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: color,
                        }}
                      />
                      <span
                        style={{
                          fontFamily: "Inter",
                          fontSize: 13,
                          color: "#FFFFFF",
                          fontWeight: 600,
                        }}
                      >
                        {cat}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "Inter",
                          fontSize: 11,
                          color: "#A0A0A0",
                        }}
                      >
                        {pct}%
                      </span>
                      <span
                        style={{
                          fontFamily: "Inter",
                          fontSize: 13,
                          fontWeight: 700,
                          color,
                        }}
                      >
                        {fmtKES(amount)}
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      height: 5,
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: 99,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${pct}%`,
                        borderRadius: 99,
                        background: color,
                        opacity: 0.75,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
 {/* ── MALI AI Wealth Tip ──────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <div
          style={{
            background:
              "linear-gradient(145deg, #081A08, #0A1A0A)",
            border: "1px solid rgba(34,197,94,0.2)",
            borderRadius: 20,
            padding: 20,
            boxShadow: "0 4px 24px rgba(34,197,94,0.05)",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: "rgba(34,197,94,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {tipLoading ? (
                <Sparkles size={14} color="#22C55E" />
              ) : (
                <Lightbulb size={14} color="#22C55E" />
              )}
            </div>
            <div>
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 10,
                  letterSpacing: 2,
                  color: "#22C55E",
                  fontWeight: 700,
                }}
              >
                {tipLoading ? "MALI AI THINKING..." : "MALI AI WEALTH TIP"}
              </span>
            </div>
          </div>

          {tipLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[100, 85, 60].map((w) => (
                <div
                  key={w}
                  style={{
                    height: 10,
                    width: `${w}%`,
                    background: "rgba(255,255,255,0.06)",
                    borderRadius: 6,
                    animation: "pulse 1.5s ease-in-out infinite",
                  }}
                />
              ))}
            </div>
          ) : (
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 13,
                color: "#FFFFFF",
                lineHeight: 1.7,
              }}
            >
              {displayTip}
            </p>
          )}

          <button
            onClick={() => navigate({ to: "/mali" })}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              marginTop: 14,
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 11,
                color: "rgba(212,175,55,0.8)",
                fontWeight: 600,
              }}
            >
              Chat with MALI AI
            </span>
            <ChevronRight size={12} color="rgba(212,175,55,0.8)" />
          </button>
        </div>
      </div>

      {/* ── Recent Activity ─────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 18 }}>
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 11,
            letterSpacing: 1.5,
            color: "#A0A0A0",
            marginBottom: 12,
          }}
        >
          RECENT ACTIVITY
        </p>
        {recentTxs.length === 0 ? (
          <div
            style={{
              background: "#111111",
              border: "1px dashed rgba(212,175,55,0.15)",
              borderRadius: 18,
              padding: 28,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            <Activity
              size={32}
              color="#D4AF37"
              style={{ opacity: 0.3 }}
              strokeWidth={1.5}
            />
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 13,
                color: "#FFFFFF",
                marginTop: 10,
              }}
            >
              No transactions yet
            </p>
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 12,
                color: "#A0A0A0",
                marginTop: 4,
              }}
            >
              Tap Add Transaction or M-Pesa Sync to get started
            </p>
          </div>
        ) : (
          <div
            style={{
              background: "#111111",
              border: "1px solid rgba(212,175,55,0.12)",
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {recentTxs.map((t, i) => {
              const isIncome = t.type === "income";
              const Icon = isIncome ? ArrowUpRight : ArrowDownLeft;
              const color = isIncome ? "#22C55E" : "#EF4444";
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between"
                  style={{
                    padding: "14px 16px",
                    borderBottom:
                      i < recentTxs.length - 1
                        ? "1px solid #1A1A1A"
                        : "none",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        background: isIncome
                          ? "rgba(34,197,94,0.12)"
                          : "rgba(239,68,68,0.12)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} color={color} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p
                        style={{
                          fontFamily: "Inter",
                          fontSize: 13,
                          color: "#FFFFFF",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {t.description || t.category}
                      </p>
                      <p
                        style={{
                          fontFamily: "Inter",
                          fontSize: 11,
                          color: "#555",
                          marginTop: 2,
                        }}
                      >
                        {t.category} · {t.date}
                      </p>
                    </div>
                  </div>
                  <span
                    style={{
                      fontFamily: "Inter",
                      fontSize: 13,
                      fontWeight: 700,
                      color,
                      flexShrink: 0,
                      marginLeft: 8,
                    }}
                  >
                    {isIncome ? "+" : "-"}
                    {fmtKES(Number(t.amount))}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RecordTransactionModal
        open={openRecord}
        onClose={() => setOpenRecord(false)}
      />
      <MpesaSyncModal
        open={openMpesa}
        onClose={() => setOpenMpesa(false)}
      />
      <GoalModal open={openGoal} onClose={() => setOpenGoal(false)} />

      <BottomNav />
    </div>
  );
}

// Silence unused import warning
void notify;