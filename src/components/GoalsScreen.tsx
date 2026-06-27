import { useState, useEffect } from "react";
import {
  Plus, Target, CalendarDays,
  ShoppingBag, Car, Home, Zap, Film,
  Heart, BookOpen, Package, AlertTriangle,
  CheckCircle, TrendingUp, PieChart,
  PlusCircle, Edit3, ChevronDown, ChevronUp,
  Trash2, Flame, RefreshCw, Star, Receipt,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import {
  useGoals, useTransactions, useBudgets,
  useUpsertBudget, useUpdateGoal, useAddTransaction,
} from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { GoalModal } from "./modals/GoalModal";
import { notify } from "@/lib/notify";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";

const fmt = (n: number) => `KES ${Math.round(n).toLocaleString("en-US")}`;

const BUDGET_CATEGORIES = [
  { key: "Food",          icon: ShoppingBag, color: "#EF4444", default: 8000 },
  { key: "Transport",     icon: Car,         color: "#F97316", default: 5000 },
  { key: "Rent",          icon: Home,        color: "#8B5CF6", default: 15000 },
  { key: "Utilities",     icon: Zap,         color: "#3B82F6", default: 3000 },
  { key: "Entertainment", icon: Film,        color: "#EC4899", default: 2000 },
  { key: "Health",        icon: Heart,       color: "#10B981", default: 3000 },
  { key: "Education",     icon: BookOpen,    color: "#F59E0B", default: 2000 },
  { key: "Shopping",      icon: ShoppingBag, color: "#06B6D4", default: 3000 },
  { key: "Other",         icon: Package,     color: "#6B7280", default: 2000 },
];

const GOAL_CATEGORIES = ["All", "Savings", "Emergency", "Investment", "Travel", "Custom"];

type Tab = "budgets" | "goals";

// ── Velocity helper ──────────────────────────────────────────
function getVelocityTag(pct: number, dayOfMonth: number, daysInMonth: number) {
  const expectedPct = Math.round((dayOfMonth / daysInMonth) * 100);
  const diff = pct - expectedPct;
  if (pct >= 100)  return { label: "Limit reached",      color: "#EF4444", bg: "rgba(239,68,68,0.12)",   icon: "flame"   };
  if (diff >= 30)  return { label: "Burning fast",        color: "#EF4444", bg: "rgba(239,68,68,0.10)",   icon: "flame"   };
  if (diff >= 15)  return { label: "Slightly over pace",  color: "#F59E0B", bg: "rgba(245,158,11,0.10)",  icon: "warning" };
  if (pct === 0)   return { label: "Not started",         color: "#555555", bg: "rgba(255,255,255,0.04)", icon: null      };
  if (diff <= -20) return { label: "Well under pace",     color: "#22C55E", bg: "rgba(34,197,94,0.10)",   icon: "check"   };
  return             { label: "On track",               color: "#22C55E", bg: "rgba(34,197,94,0.10)",   icon: "check"   };
}

// ── Grade helper ─────────────────────────────────────────────
function getBudgetGrade(pct: number, dayOfMonth: number, daysInMonth: number) {
  const expectedPct = Math.round((dayOfMonth / daysInMonth) * 100);
  const diff = pct - expectedPct;
  if (pct >= 100) return { grade: "D", color: "#EF4444" };
  if (diff >= 25) return { grade: "C", color: "#F59E0B" };
  if (diff >= 0)  return { grade: "B", color: "#D4AF37" };
  return            { grade: "A", color: "#22C55E" };
}

// ── Mini sparkline ───────────────────────────────────────────
function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 24 }}>
      {data.map((v, i) => (
        <div key={i} style={{
          flex: 1,
          height: `${Math.round((v / max) * 100)}%`,
          minHeight: 3, borderRadius: 3,
          background: i === data.length - 1 ? color : `${color}55`,
          transition: "height 0.4s ease",
        }} />
      ))}
    </div>
  );
}

// ── RolloverToggle — self-contained, optimistic UI ───────────
function RolloverToggle({
  categoryKey,
  initialValue,
  userId,
  monthlyLimit,
}: {
  categoryKey: string;
  initialValue: boolean;
  userId: string | undefined;
  monthlyLimit: number;
}) {
  const [enabled, setEnabled] = useState(initialValue);
  const [saving, setSaving] = useState(false);

  // Sync if DB value changes (e.g. on first load)
  useEffect(() => { setEnabled(initialValue); }, [initialValue]);

  const toggle = async () => {
    if (!userId || saving) return;
    const next = !enabled;
    setEnabled(next); // ← optimistic: flip immediately so UI reacts
    setSaving(true);
    try {
      const { error } = await supabase
        .from("budgets")
        .upsert(
          {
            user_id: userId,
            category: categoryKey,
            monthly_limit: monthlyLimit,
            rollover: next,
          },
          { onConflict: "user_id,category" }
        );
      if (error) throw error;
      notify.success(`Rollover ${next ? "enabled" : "disabled"} for ${categoryKey}`);
    } catch (e: any) {
      setEnabled(!next); // revert if DB failed
      notify.warning(e.message ?? "Could not update rollover");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: enabled ? "rgba(212,175,55,0.06)" : "rgba(255,255,255,0.02)",
      border: `1px solid ${enabled ? "rgba(212,175,55,0.25)" : "rgba(255,255,255,0.05)"}`,
      borderRadius: 8, padding: "8px 12px", marginBottom: 10,
      transition: "background 0.2s ease, border 0.2s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <RefreshCw size={11} color={enabled ? "#D4AF37" : "#555"} style={{ transition: "color 0.2s ease" }} />
        <span style={{
          fontFamily: "Inter", fontSize: 11,
          color: enabled ? "#D4AF37" : "#555",
          fontWeight: enabled ? 600 : 400,
          transition: "color 0.2s ease",
        }}>
          {enabled ? "Rollover ON — unspent carries forward" : "Rollover unspent budget"}
        </span>
      </div>

      {/* The toggle pill */}
      <div
        onClick={toggle}
        style={{
          width: 38, height: 22, borderRadius: 999,
          background: enabled ? "#D4AF37" : "#2A2A2A",
          border: `1px solid ${enabled ? "#A8860C" : "#3A3A3A"}`,
          position: "relative",
          cursor: saving ? "not-allowed" : "pointer",
          opacity: saving ? 0.7 : 1,
          transition: "background 0.25s ease, border 0.25s ease",
          flexShrink: 0,
        }}
      >
        <div style={{
          position: "absolute",
          top: 2,
          left: enabled ? 18 : 2,
          width: 16, height: 16, borderRadius: "50%",
          background: enabled ? "#0A0A0A" : "#666",
          transition: "left 0.25s ease, background 0.25s ease",
          boxShadow: enabled ? "0 1px 4px rgba(0,0,0,0.4)" : "none",
        }} />
      </div>
    </div>
  );
}

export function GoalsScreen() {
  useRequireAuth();
  const { user } = useAuth();
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>("budgets");
  const [goalCategory, setGoalCategory] = useState("All");
  const [modal, setModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const [quickAddKey, setQuickAddKey] = useState<string | null>(null);
  const [quickAddAmount, setQuickAddAmount] = useState("");
  const [quickAddNote, setQuickAddNote] = useState("");
  const [quickAddSaving, setQuickAddSaving] = useState(false);

  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);
  const [addFundsId, setAddFundsId] = useState<string | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState("");
  const [editGoalId, setEditGoalId] = useState<string | null>(null);
  const [editSavedAmount, setEditSavedAmount] = useState("");

  const { data: goals = [] } = useGoals();
  const { data: transactions = [] } = useTransactions(500);
  const { data: budgetRows = [] } = useBudgets();
  const upsertBudget = useUpsertBudget();
  const updateGoal = useUpdateGoal();
  const addTransaction = useAddTransaction?.();

  const budgetLimits: Record<string, number> = Object.fromEntries(
    BUDGET_CATEGORIES.map((c) => {
      const row = budgetRows.find((r) => r.category === c.key);
      return [c.key, row ? Number(row.monthly_limit) : c.default];
    })
  );

  const rolloverInitial: Record<string, boolean> = Object.fromEntries(
    BUDGET_CATEGORIES.map((c) => {
      const row = budgetRows.find((r) => r.category === c.key);
      return [c.key, row ? Boolean((row as any).rollover) : false];
    })
  );

  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const last4Months = Array.from({ length: 4 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (3 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const spendByCategoryByMonth: Record<string, Record<string, number>> = {};
  for (const month of last4Months) spendByCategoryByMonth[month] = {};
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const month = t.date?.slice(0, 7);
    if (!month || !spendByCategoryByMonth[month]) continue;
    const cat = t.category || "Other";
    spendByCategoryByMonth[month][cat] = (spendByCategoryByMonth[month][cat] || 0) + Number(t.amount);
  }

  const monthExpenses = transactions.filter(
    (t) => t.type === "expense" && t.date?.startsWith(currentMonth)
  );
  const spendByCategory = monthExpenses.reduce((acc: Record<string, number>, t) => {
    const cat = t.category || "Other";
    acc[cat] = (acc[cat] || 0) + Number(t.amount);
    return acc;
  }, {});

  const suggestedBudget = (key: string): number | null => {
    const last3 = last4Months.slice(0, 3);
    const vals = last3.map((m) => spendByCategoryByMonth[m][key] || 0);
    if (!vals.some((v) => v > 0)) return null;
    return Math.ceil(vals.reduce((s, v) => s + v, 0) / 3);
  };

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
    setQuickAddKey(null);
  };

  const saveEditBudget = async (key: string) => {
    const val = parseFloat(editValue);
    if (!isNaN(val) && val >= 0) {
      await upsertBudget.mutateAsync({ category: key, monthly_limit: val });
    }
    setEditingBudget(null);
  };

  const handleQuickAdd = async (categoryKey: string) => {
    const val = parseFloat(quickAddAmount);
    if (!val || val <= 0) return notify.warning("Enter a valid amount");
    setQuickAddSaving(true);
    try {
      await addTransaction?.mutateAsync?.({
        type: "expense",
        amount: val,
        category: categoryKey,
        description: quickAddNote.trim() || categoryKey,
        date: now.toISOString().slice(0, 10),
      });
      notify.success(`KES ${val.toLocaleString()} logged to ${categoryKey}`);
      setQuickAddKey(null);
      setQuickAddAmount("");
      setQuickAddNote("");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not log transaction");
    } finally {
      setQuickAddSaving(false);
    }
  };

  const handleAddFunds = async (goal: any) => {
    const amount = parseFloat(addFundsAmount);
    if (!amount || amount <= 0) return notify.warning("Enter a valid amount");
    const newSaved = Number(goal.saved_amount) + amount;
    const newStatus = newSaved >= Number(goal.target_amount) ? "completed" : "active";
    await updateGoal.mutateAsync({ id: goal.id, saved_amount: newSaved, status: newStatus });
    if (newStatus === "completed") notify.success(`Goal "${goal.name}" completed!`);
    else notify.success(`KES ${amount.toLocaleString()} added to ${goal.name}`);
    setAddFundsId(null);
    setAddFundsAmount("");
  };

  const handleEditSaved = async (goal: any) => {
    const amount = parseFloat(editSavedAmount);
    if (isNaN(amount) || amount < 0) return notify.warning("Enter a valid amount");
    const newStatus = amount >= Number(goal.target_amount) ? "completed" : "active";
    await updateGoal.mutateAsync({ id: goal.id, saved_amount: amount, status: newStatus });
    notify.success("Goal updated");
    setEditGoalId(null);
    setEditSavedAmount("");
  };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, letterSpacing: 2 }}>KARIBU,</p>
          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: theme.textPrimary }}>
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

      {/* ── Tab switcher ──────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", background: theme.mode === "day" ? "#E8E0D0" : "#1A1A1A", border: `1px solid ${theme.mode === "day" ? "rgba(139,105,20,0.2)" : "#2A2A2A"}`, borderRadius: 14, padding: 4 }}>
          {(["budgets", "goals"] as Tab[]).map((t) => {
            const isActive = tab === t;
            const Icon = t === "budgets" ? PieChart : Target;
            return (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, height: 40, borderRadius: 10,
                background: isActive ? "linear-gradient(135deg, rgba(212,175,55,0.2), rgba(212,175,55,0.08))" : "transparent",
                border: isActive ? "1px solid rgba(212,175,55,0.3)" : "1px solid transparent",
                color: isActive ? theme.gold : theme.textMuted,
                fontFamily: "Inter", fontSize: 13, fontWeight: isActive ? 700 : 500,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer",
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
              border: "1px solid rgba(212,175,55,0.35)", borderRadius: 22, padding: 22,
              boxShadow: "0 4px 24px rgba(212,175,55,0.08)",
            }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                <div>
                  <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.6)" }}>MONTHLY BUDGET</p>
                  <p style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: "#D4AF37", marginTop: 2 }}>{monthName} Overview</p>
                </div>
                <div style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 10, padding: "6px 12px" }}>
                  <span style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600 }}>{budgetUsedPct}% used</span>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
                {[
                  { label: "BUDGETED",  value: fmt(totalBudgeted),                  color: "#D4AF37" },
                  { label: "SPENT",     value: fmt(totalSpent),                     color: "#EF4444" },
                  { label: "REMAINING", value: fmt(Math.max(0, totalRemaining)),     color: totalRemaining >= 0 ? "#22C55E" : "#EF4444" },
                ].map((item) => (
                  <div key={item.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>{item.label}</p>
                    <p style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: item.color, lineHeight: 1.2 }}>{item.value}</p>
                  </div>
                ))}
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                <div style={{
                  height: "100%", width: `${budgetUsedPct}%`, borderRadius: 99,
                  background: budgetUsedPct >= 90 ? "linear-gradient(90deg, #EF4444, #DC2626)" : budgetUsedPct >= 70 ? "linear-gradient(90deg, #F59E0B, #D97706)" : "linear-gradient(90deg, #D4AF37, #A8860C)",
                  transition: "width 0.8s ease", boxShadow: "0 0 8px rgba(212,175,55,0.4)",
                }} />
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, marginTop: 10 }}>
                Day {dayOfMonth} of {daysInMonth} — {Math.round((dayOfMonth / daysInMonth) * 100)}% through {monthName}
              </p>
            </div>
          </div>

          <div className="px-5" style={{ marginTop: 16 }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: theme.textMuted, marginBottom: 12 }}>CATEGORY BUDGETS</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {BUDGET_CATEGORIES.map(({ key, icon: Icon, color }) => {
                const limit         = budgetLimits[key] || 0;
                const spent         = spendByCategory[key] || 0;
                const pct           = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
                const remaining     = limit - spent;
                const isOver        = spent > limit;
                const isWarning     = pct >= 80 && !isOver;
                const isEditing     = editingBudget === key;
                const isQuickAdding = quickAddKey === key;
                const velocity      = getVelocityTag(pct, dayOfMonth, daysInMonth);
                const grade         = getBudgetGrade(pct, dayOfMonth, daysInMonth);
                const sparkData     = last4Months.map((m) => spendByCategoryByMonth[m][key] || 0);
                const suggestion    = suggestedBudget(k