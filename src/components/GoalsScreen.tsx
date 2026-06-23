import { useState } from "react";
import {
  Plus, Target, CalendarDays,
  ShoppingBag, Car, Home, Zap, Film,
  Heart, BookOpen, Package, AlertTriangle,
  CheckCircle, TrendingUp, PieChart,
  PlusCircle, Edit3, ChevronDown, ChevronUp,
  Trash2,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import {
  useGoals, useTransactions, useBudgets,
  useUpsertBudget, useUpdateGoal,
} from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { GoalModal } from "./modals/GoalModal";
import { notify } from "@/lib/notify";

const fmt = (n: number) => `KES ${Math.round(n).toLocaleString("en-US")}`;

const BUDGET_CATEGORIES = [
  { key: "Food", icon: ShoppingBag, color: "#EF4444", default: 8000 },
  { key: "Transport", icon: Car, color: "#F97316", default: 5000 },
  { key: "Rent", icon: Home, color: "#8B5CF6", default: 15000 },
  { key: "Utilities", icon: Zap, color: "#3B82F6", default: 3000 },
  { key: "Entertainment", icon: Film, color: "#EC4899", default: 2000 },
  { key: "Health", icon: Heart, color: "#10B981", default: 3000 },
  { key: "Education", icon: BookOpen, color: "#F59E0B", default: 2000 },
  { key: "Shopping", icon: ShoppingBag, color: "#06B6D4", default: 3000 },
  { key: "Other", icon: Package, color: "#6B7280", default: 2000 },
];

const GOAL_CATEGORIES = ["All", "Savings", "Emergency", "Investment", "Travel", "Custom"];

type Tab = "budgets" | "goals";

export function GoalsScreen() {
  useRequireAuth();
  const [tab, setTab] = useState<Tab>("budgets");
  const [goalCategory, setGoalCategory] = useState("All");
  const [modal, setModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Goal interaction state
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);
  const [addFundsId, setAddFundsId] = useState<string | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState("");
  const [editGoalId, setEditGoalId] = useState<string | null>(null);
  const [editSavedAmount, setEditSavedAmount] = useState("");

  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(200);
  const { data: budgetRows = [] } = useBudgets();
  const upsertBudget = useUpsertBudget();
  const updateGoal = useUpdateGoal();

  const budgetLimits: Record<string, number> = Object.fromEntries(
    BUDGET_CATEGORIES.map((c) => {
      const row = budgetRows.find((r) => r.category === c.key);
      return [c.key, row ? Number(row.monthly_limit) : c.default];
    })
  );

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthExpenses = transactions.filter(
    (t) => t.type === "expense" && t.date?.startsWith(currentMonth)
  );
  const spendByCategory = monthExpenses.reduce((acc: Record<string, number>, t) => {
    const cat = t.category || "Other";
    acc[cat] = (acc[cat] || 0) + Number(t.amount);
    return acc;
  }, {});

  const totalBudgeted = Object.values(budgetLimits).reduce((s, v) => s + v, 0);
  const totalSpent = Object.values(spendByCategory).reduce((s, v) => s + v, 0);
  const totalRemaining = totalBudgeted - totalSpent;
  const budgetUsedPct = totalBudgeted > 0
    ? Math.min(100, Math.round((totalSpent / totalBudgeted) * 100)) : 0;

  const activeCount = goals.filter((g) => g.status === "active").length;
  const completedCount = goals.filter((g) => g.status === "completed").length;
  const totalSaved = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
  const overallPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const filtered = goalCategory === "All"
    ? goals : goals.filter((g) => g.category === goalCategory);
  const monthName = now.toLocaleString("en-US", { month: "long" });

  const startEditBudget = (key: string) => {
    setEditingBudget(key);
    setEditValue(String(budgetLimits[key] || ""));
  };

  const saveEditBudget = async (key: string) => {
    const val = parseFloat(editValue);
    if (!isNaN(val) && val >= 0) {
      await upsertBudget.mutateAsync({ category: key, monthly_limit: val });
    }
    setEditingBudget(null);
  };

  // Add funds to a goal
  const handleAddFunds = async (goal: any) => {
    const amount = parseFloat(addFundsAmount);
    if (!amount || amount <= 0) return notify.warning("Enter a valid amount");
    const newSaved = Number(goal.saved_amount) + amount;
    const newStatus = newSaved >= Number(goal.target_amount) ? "completed" : "active";
    await updateGoal.mutateAsync({
      id: goal.id,
      saved_amount: newSaved,
      status: newStatus,
    });
    if (newStatus === "completed") {
      notify.success(`Goal "${goal.name}" completed!`);
    } else {
      notify.success(`KES ${amount.toLocaleString()} added to ${goal.name}`);
    }
    setAddFundsId(null);
    setAddFundsAmount("");
  };

  // Directly edit saved amount
  const handleEditSaved = async (goal: any) => {
    const amount = parseFloat(editSavedAmount);
    if (isNaN(amount) || amount < 0) return notify.warning("Enter a valid amount");
    const newStatus = amount >= Number(goal.target_amount) ? "completed" : "active";
    await updateGoal.mutateAsync({
      id: goal.id,
      saved_amount: amount,
      status: newStatus,
    });
    notify.success("Goal updated");
    setEditGoalId(null);
    setEditSavedAmount("");
  };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>
            KARIBU,
          </p>
          <h1 className="font-display text-white" style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>
            {tab === "budgets" ? "My Budgets" : "My Goals"}
          </h1>
        </div>
        <button
          onClick={() => setModal(true)}
          style={{
            width: 40, height: 40, borderRadius: "50%",
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "none", cursor: "pointer",
          }}
        >
          <Plus size={20} color="#000000" strokeWidth={2.25} />
        </button>
      </div>

      {/* ── Tab switcher ────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{
          display: "flex", background: "#1A1A1A",
          border: "1px solid #2A2A2A", borderRadius: 14, padding: 4,
        }}>
          {(["budgets", "goals"] as Tab[]).map((t) => {
            const isActive = tab === t;
            const Icon = t === "budgets" ? PieChart : Target;
            return (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, height: 40, borderRadius: 10,
                background: isActive
                  ? "linear-gradient(135deg, rgba(212,175,55,0.2), rgba(212,175,55,0.08))"
                  : "transparent",
                border: isActive ? "1px solid rgba(212,175,55,0.3)" : "1px solid transparent",
                color: isActive ? "#D4AF37" : "#666",
                fontFamily: "Inter", fontSize: 13, fontWeight: isActive ? 700 : 500,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                cursor: "pointer",
              }}>
                <Icon size={14} />
                {t === "budgets" ? "Monthly Budgets" : "Savings Goals"}
              </button>
            );
          })}
        </div>
      </div>

      {/* ════════════ BUDGETS TAB ════════════ */}
      {tab === "budgets" && (
        <>
          <div className="px-5" style={{ marginTop: 16 }}>
            <div style={{
              background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)",
              border: "1px solid rgba(212,175,55,0.35)",
              borderRadius: 22, padding: 22,
              boxShadow: "0 4px 24px rgba(212,175,55,0.08)",
            }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                <div>
                  <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.6)" }}>
                    MONTHLY BUDGET
                  </p>
                  <p style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>
                    {monthName} Overview
                  </p>
                </div>
                <div style={{
                  background: "rgba(212,175,55,0.1)",
                  border: "1px solid rgba(212,175,55,0.2)",
                  borderRadius: 10, padding: "6px 12px",
                }}>
                  <span style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600 }}>
                    {budgetUsedPct}% used
                  </span>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
                {[
                  { label: "BUDGETED", value: fmt(totalBudgeted), color: "#D4AF37" },
                  { label: "SPENT", value: fmt(totalSpent), color: "#EF4444" },
                  { label: "REMAINING", value: fmt(Math.max(0, totalRemaining)), color: totalRemaining >= 0 ? "#22C55E" : "#EF4444" },
                ].map((item) => (
                  <div key={item.label} style={{
                    background: "rgba(255,255,255,0.04)", borderRadius: 12,
                    padding: "10px 8px", border: "1px solid rgba(255,255,255,0.05)",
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
              <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                <div style={{
                  height: "100%", width: `${budgetUsedPct}%`, borderRadius: 99,
                  background: budgetUsedPct >= 90
                    ? "linear-gradient(90deg, #EF4444, #DC2626)"
                    : budgetUsedPct >= 70
                    ? "linear-gradient(90deg, #F59E0B, #D97706)"
                    : "linear-gradient(90deg, #D4AF37, #A8860C)",
                  transition: "width 0.8s ease",
                  boxShadow: "0 0 8px rgba(212,175,55,0.4)",
                }} />
              </div>
            </div>
          </div>

          <div className="px-5" style={{ marginTop: 16 }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: "#A0A0A0", marginBottom: 12 }}>
              CATEGORY BUDGETS
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {BUDGET_CATEGORIES.map(({ key, icon: Icon, color }) => {
                const limit = budgetLimits[key] || 0;
                const spent = spendByCategory[key] || 0;
                const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
                const remaining = limit - spent;
                const isOver = spent > limit;
                const isWarning = pct >= 80 && !isOver;
                const isEditing = editingBudget === key;
                return (
                  <div key={key} style={{
                    background: "#111111",
                    border: `1px solid ${isOver ? "rgba(239,68,68,0.3)" : isWarning ? "rgba(245,158,11,0.25)" : "rgba(212,175,55,0.12)"}`,
                    borderRadius: 16, padding: 16,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: "50%",
                          background: `${color}18`,
                          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                        }}>
                          <Icon size={16} color={color} strokeWidth={1.75} />
                        </div>
                        <div>
                          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", fontWeight: 600 }}>{key}</p>
                          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 1 }}>
                            {fmt(spent)} of {fmt(limit)}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {isOver && <AlertTriangle size={14} color="#EF4444" />}
                        {!isOver && pct === 0 && <CheckCircle size={14} color="#22C55E" />}
                        <div style={{ textAlign: "right" }}>
                          <p style={{
                            fontFamily: "Inter", fontSize: 13, fontWeight: 700,
                            color: isOver ? "#EF4444" : isWarning ? "#F59E0B" : "#D4AF37",
                          }}>{pct}%</p>
                          <p style={{ fontFamily: "Inter", fontSize: 10, color: isOver ? "#EF4444" : "#A0A0A0" }}>
                            {isOver ? `+${fmt(Math.abs(remaining))} over` : `${fmt(remaining)} left`}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginBottom: 10 }}>
                      <div style={{
                        height: "100%", width: `${pct}%`, borderRadius: 99,
                        background: isOver ? "#EF4444" : isWarning ? "#F59E0B" : color,
                        opacity: 0.8, transition: "width 0.6s ease",
                      }} />
                    </div>
                    {isEditing ? (
                      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                        <div style={{ position: "relative", flex: 1 }}>
                          <span style={{
                            position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
                            fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600,
                          }}>KES</span>
                          <input
                            type="number" value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            autoFocus
                            style={{
                              width: "100%", background: "#1A1A1A",
                              border: "1px solid rgba(212,175,55,0.4)",
                              borderRadius: 8, padding: "8px 12px 8px 42px",
                              fontFamily: "Inter", fontSize: 12, color: "#FFFFFF",
                              outline: "none", boxSizing: "border-box",
                            }}
                          />
                        </div>
<button onClick={() => saveEditBudget(key)} disabled={upsertBudget.isPending} style={{
                          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                          border: "none", borderRadius: 8, padding: "8px 16px",
                          fontFamily: "Inter", fontSize: 12, fontWeight: 700,
                          color: "#0A0A0A", cursor: "pointer",
                        }}>
                          {upsertBudget.isPending ? "..." : "Save"}
                        </button>
                        <button onClick={() => setEditingBudget(null)} style={{
                          background: "#2A2A2A", border: "none", borderRadius: 8,
                          padding: "8px 12px", fontFamily: "Inter", fontSize: 12,
                          color: "#A0A0A0", cursor: "pointer",
                        }}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => startEditBudget(key)} style={{
                        background: "transparent",
                        border: "1px solid rgba(212,175,55,0.15)",
                        borderRadius: 8, padding: "6px 12px",
                        fontFamily: "Inter", fontSize: 11, color: "#A0A0A0",
                        cursor: "pointer", width: "100%",
                      }}>
                        Edit limit — currently {fmt(limit)}/month
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="px-5" style={{ marginTop: 16 }}>
            <div style={{
              background: "#0A1A0A", border: "1px solid rgba(34,197,94,0.15)",
              borderRadius: 14, padding: 16,
              display: "flex", alignItems: "flex-start", gap: 12,
            }}>
              <TrendingUp size={16} color="#22C55E" style={{ flexShrink: 0, marginTop: 2 }} />
              <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6 }}>
                The <span style={{ color: "#FFFFFF" }}>50/30/20 rule</span> recommends: 50% of income on needs (Rent, Food, Utilities), 30% on wants, and 20% on savings and investments.
              </p>
            </div>
          </div>
        </>
      )}

      {/* ════════════ GOALS TAB ════════════ */}
      {tab === "goals" && (
        <>
          {/* How it works banner */}
          <div className="px-5" style={{ marginTop: 16 }}>
            <div style={{
              background: "rgba(212,175,55,0.06)",
              border: "1px solid rgba(212,175,55,0.15)",
              borderRadius: 14, padding: "12px 16px",
              display: "flex", alignItems: "flex-start", gap: 10,
            }}>
              <Target size={14} color="#D4AF37" style={{ flexShrink: 0, marginTop: 2 }} />
              <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6 }}>
                <span style={{ color: "#D4AF37", fontWeight: 600 }}>How it works:</span> Set a savings target, then manually record progress as you save money in your M-Pesa, bank or SACCO. MILIKI tracks your journey — you stay in control of your money.
              </p>
            </div>
          </div>

          {/* Overview card */}
          <div className="px-5" style={{ marginTop: 14 }}>
            <div style={{
              background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)",
              border: "1px solid rgba(212,175,55,0.35)",
              borderRadius: 22, padding: 22,
            }}>
              <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 3 }}>
                GOALS OVERVIEW
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 14 }}>
                {[
                  { label: "ACTIVE", value: String(activeCount), color: "#D4AF37" },
                  { label: "COMPLETED", value: String(completedCount), color: "#22C55E" },
                  { label: "TOTAL SAVED", value: fmt(totalSaved), color: "#FFFFFF" },
                ].map((p) => (
                  <div key={p.label} style={{
                    background: "rgba(255,255,255,0.04)", borderRadius: 12,
                    padding: "10px 8px", border: "1px solid rgba(255,255,255,0.05)",
                  }}>
                    <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>
                      {p.label}
                    </p>
                    <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: p.color }}>
                      {p.value}
                    </p>
                  </div>
                ))}
              </div>
              <div style={{ height: 1, background: "rgba(212,175,55,0.1)", margin: "14px 0" }} />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                  Overall progress
                </span>
                <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>
                  {overallPct}%
                </span>
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
                <div style={{
                  width: `${overallPct}%`, height: "100%",
                  background: "linear-gradient(90deg, #D4AF37, #A8860C)",
                  borderRadius: 999, transition: "width 0.8s ease",
                }} />
              </div>
            </div>
          </div>

          {/* Category filter */}
          <div className="flex overflow-x-auto px-5" style={{ gap: 8, margin: "14px 0", scrollbarWidth: "none" }}>
            {GOAL_CATEGORIES.map((c) => {
              const isActive = c === goalCategory;
              return (
                <button key={c} onClick={() => setGoalCategory(c)} style={{
                  flex: "0 0 auto",
                  background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#1A1A1A",
                  border: isActive ? "1px solid transparent" : "1px solid #2A2A2A",
                  color: isActive ? "#0A0A0A" : "#A0A0A0",
                  borderRadius: 999, padding: "6px 16px",
                  fontFamily: "Inter", fontSize: 12, fontWeight: isActive ? 700 : 500, cursor: "pointer",
                }}>
                  {c}
                </button>
              );
            })}
          </div>

          {/* Goal cards */}
          <div className="px-5" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {filtered.map((g) => {
              const pct = g.target_amount > 0
                ? Math.min(100, Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100))
                : 0;
              const remaining = Math.max(0, Number(g.target_amount) - Number(g.saved_amount));
              const isCompleted = g.status === "completed";
              const isOverdue = g.target_date && new Date(g.target_date) < now && !isCompleted;
              const isExpanded = expandedGoal === g.id;
              const isAddingFunds = addFundsId === g.id;
              const isEditingSaved = editGoalId === g.id;

              return (
                <div key={g.id} style={{
                  background: "#111111",
                  border: `1px solid ${isCompleted ? "rgba(34,197,94,0.25)" : isOverdue ? "rgba(239,68,68,0.2)" : "rgba(212,175,55,0.15)"}`,
                  borderRadius: 18,
                  overflow: "hidden",
                }}>
                  {/* Main card content */}
                  <div style={{ padding: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: "50%",
                          background: isCompleted ? "rgba(34,197,94,0.15)" : "rgba(212,175,55,0.1)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <Target size={18} color={isCompleted ? "#22C55E" : "#D4AF37"} strokeWidth={1.75} />
                        </div>
                        <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#FFFFFF" }}>
                          {g.name}
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{
                          fontFamily: "Inter", fontSize: 10, fontWeight: 700,
                          borderRadius: 999, padding: "3px 10px",
                          background: isCompleted ? "rgba(34,197,94,0.15)" : isOverdue ? "rgba(239,68,68,0.15)" : "rgba(212,175,55,0.1)",
                          color: isCompleted ? "#22C55E" : isOverdue ? "#EF4444" : "#D4AF37",
                        }}>
                          {isCompleted ? "COMPLETE" : isOverdue ? "OVERDUE" : "ACTIVE"}
                        </span>
                        <button
                          onClick={() => setExpandedGoal(isExpanded ? null : g.id)}
                          style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}
                        >
                          {isExpanded
                            ? <ChevronUp size={16} color="#A0A0A0" />
                            : <ChevronDown size={16} color="#A0A0A0" />}
                        </button>
                      </div>
                    </div>

                    <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>
                      Target · {fmt(Number(g.target_amount))}
                    </p>
                    <p className="font-display" style={{ fontSize: 24, fontWeight: 700, color: "#D4AF37", marginTop: 4 }}>
                      {fmt(Number(g.saved_amount))}
                    </p>

                    <div style={{ height: 7, background: "#1A1A1A", borderRadius: 999, marginTop: 12, overflow: "hidden" }}>
                      <div style={{
                        width: `${pct}%`, height: "100%",
                        background: isCompleted
                          ? "linear-gradient(90deg, #22C55E, #16A34A)"
                          : "linear-gradient(90deg, #D4AF37, #A8860C)",
                        borderRadius: 999, transition: "width 0.8s ease",
                      }} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
                      <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
                        {pct}% complete
                      </span>
                      <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
                        {fmt(remaining)} remaining
                      </span>
                    </div>

                    {g.target_date && (
                      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 10 }}>
                        <CalendarDays size={12} color={isOverdue ? "#EF4444" : "#555"} />
                        <span style={{ fontFamily: "Inter", fontSize: 11, color: isOverdue ? "#EF4444" : "#555" }}>
                          Target: {g.target_date}{isOverdue ? " — Past due" : ""}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action buttons — always visible */}
                  {!isCompleted && (
                    <div style={{
                      display: "flex", gap: 0,
                      borderTop: "1px solid #1A1A1A",
                    }}>
                      <button
                        onClick={() => {
                          setAddFundsId(isAddingFunds ? null : g.id);
                          setEditGoalId(null);
                          setAddFundsAmount("");
                        }}
                        style={{
                          flex: 1, padding: "12px 0",
                          background: isAddingFunds ? "rgba(212,175,55,0.1)" : "transparent",
                          border: "none",
                          borderRight: "1px solid #1A1A1A",
                          color: "#D4AF37",
                          fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}
                      >
                        <PlusCircle size={14} />
                        Add Funds
                      </button>
                      <button
                        onClick={() => {
                          setEditGoalId(isEditingSaved ? null : g.id);
                          setAddFundsId(null);
                          setEditSavedAmount(String(g.saved_amount));
                        }}
                        style={{
                          flex: 1, padding: "12px 0",
                          background: isEditingSaved ? "rgba(212,175,55,0.08)" : "transparent",
                          border: "none",
                          color: "#A0A0A0",
                          fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}
                      >
                        <Edit3 size={14} />
                        Edit Saved
                      </button>
                    </div>
                  )}

                  {/* Add funds input */}
                  {isAddingFunds && (
                    <div style={{
                      padding: "14px 16px",
                      background: "rgba(212,175,55,0.04)",
                      borderTop: "1px solid rgba(212,175,55,0.1)",
                    }}>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginBottom: 10 }}>
                        How much did you set aside toward this goal?
                      </p>
                      <div style={{ display: "flex", gap: 8 }}>
                        <div style={{ position: "relative", flex: 1 }}>
                          <span style={{
                            position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
                            fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600,
                          }}>KES</span>
                          <input
                            type="number"
                            value={addFundsAmount}
                            onChange={(e) => setAddFundsAmount(e.target.value)}
                            placeholder="0"
                            autoFocus
                            style={{
                              width: "100%", background: "#1A1A1A",
                              border: "1px solid rgba(212,175,55,0.3)",
                              borderRadius: 10, padding: "10px 12px 10px 42px",
                              fontFamily: "Inter", fontSize: 13, color: "#FFFFFF",
                              outline: "none", boxSizing: "border-box",
                            }}
                          />
                        </div>
                        <button
                          onClick={() => handleAddFunds(g)}
                          disabled={updateGoal.isPending}
                          style={{
                            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                            border: "none", borderRadius: 10, padding: "10px 18px",
                            fontFamily: "Inter", fontSize: 13, fontWeight: 700,
                            color: "#0A0A0A", cursor: "pointer",
                          }}
                        >
                          {updateGoal.isPending ? "..." : "Save"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Edit saved amount input */}
                  {isEditingSaved && (
                    <div style={{
                      padding: "14px 16px",
                      background: "rgba(255,255,255,0.02)",
                      borderTop: "1px solid #1A1A1A",
                    }}>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginBottom: 10 }}>
                        Update total saved amount (e.g. if you've been saving outside the app):
                      </p>
                      <div style={{ display: "flex", gap: 8 }}>
                        <div style={{ position: "relative", flex: 1 }}>
                          <span style={{
                            position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
                            fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600,
                          }}>KES</span>
                          <input
                            type="number"
                            value={editSavedAmount}
                            onChange={(e) => setEditSavedAmount(e.target.value)}
                            autoFocus
                            style={{
                              width: "100%", background: "#1A1A1A",
                              border: "1px solid #2A2A2A",
                              borderRadius: 10, padding: "10px 12px 10px 42px",
                              fontFamily: "Inter", fontSize: 13, color: "#FFFFFF",
                              outline: "none", boxSizing: "border-box",
                            }}
                          />
                        </div>
                        <button
                          onClick={() => handleEditSaved(g)}
                          disabled={updateGoal.isPending}
                          style={{
                            background: "#2A2A2A", border: "1px solid #3A3A3A",
                            borderRadius: 10, padding: "10px 18px",
                            fontFamily: "Inter", fontSize: 13, fontWeight: 700,
                            color: "#FFFFFF", cursor: "pointer",
                          }}
                        >
                          {updateGoal.isPending ? "..." : "Update"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Expanded insight */}
                  {isExpanded && !isCompleted && remaining > 0 && (
                    <div style={{
                      padding: "14px 16px",
                      background: "rgba(212,175,55,0.03)",
                      borderTop: "1px solid #1A1A1A",
                    }}>
                      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginBottom: 8 }}>
                        Savings plan to reach this goal:
                      </p>
                      {[1, 3, 6].map((months) => (
                        <div key={months} style={{
                          display: "flex", justifyContent: "space-between",
                          marginBottom: 6,
                        }}>
                          <span style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>
                            In {months} month{months > 1 ? "s" : ""}
                          </span>
                          <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>
                            {fmt(Math.ceil(remaining / months))}/month
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {goals.length === 0 && (
              <div style={{
                background: "#111111", border: "1px dashed rgba(212,175,55,0.2)",
                borderRadius: 16, padding: 28,
                display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
              }}>
                <Target size={32} color="#D4AF37" style={{ opacity: 0.3 }} strokeWidth={1.5} />
                <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 10 }}>
                  No goals yet
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555", marginTop: 4, lineHeight: 1.5 }}>
                  Create a savings target and record your progress as you save toward it.
                </p>
                <button onClick={() => setModal(true)} style={{
                  marginTop: 16, width: "100%",
                  background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                  color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 14,
                  borderRadius: 12, padding: "12px 0", border: "none", cursor: "pointer",
                }}>
                  Create First Goal
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <GoalModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}