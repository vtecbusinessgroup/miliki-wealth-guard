import { useState, useEffect } from "react";
import {
  Plus, Target, CalendarDays,
  ShoppingBag, Car, Home, Zap, Film,
  Heart, BookOpen, Package, AlertTriangle,
  CheckCircle, TrendingUp, PieChart,
  PlusCircle, Edit3, ChevronDown, ChevronUp,
  Trash2, Flame, RefreshCw, Star, Receipt,
  Lock, Crown,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import {
  useGoals, useTransactions, useBudgets,
  useUpsertBudget, useUpdateGoal, useAddTransaction,
  useProfile,
} from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { GoalModal } from "./modals/GoalModal";
import { notify } from "@/lib/notify";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useSubscription } from "@/hooks/useSubscription";
import { UpgradeModal } from "./modals/UpgradeModal";
import { useNavigate } from "@tanstack/react-router";

const fmt = (n: number) => `KES ${Math.round(n).toLocaleString("en-US")}`;

// ─── Contextual screen pill — Goals tab ─────────────────────────────────────
type ScreenPill = {
  label: string; emoji: string;
  accentColor: string;
  pillBg: string; pillBorder: string; pillTextColor: string; glowColor: string;
};
const GOALS_PILLS: Record<"budgets" | "goals", ScreenPill> = {
  budgets: {
    label: "LINDA PESA YAKO", emoji: "🛡️",
    accentColor: "#D4AF37",
    pillBg: "rgba(20,14,0,0.88)", pillBorder: "rgba(212,175,55,0.55)",
    pillTextColor: "#F4D06F", glowColor: "rgba(212,175,55,0.45)",
  },
  goals: {
    label: "JENGEA KESHO YAKO", emoji: "🌱",
    accentColor: "#22C55E",
    pillBg: "#0A1A0D", pillBorder: "#15803D",
    pillTextColor: "#4ADE80", glowColor: "rgba(34,197,94,0.40)",
  },
};

const GREETING_CSS = `
  @keyframes mg-char{from{opacity:0;transform:translateY(6px) scale(0.92);filter:blur(4px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}
  @keyframes mg-shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
  @keyframes mg-pulse-glow{0%,100%{opacity:0.5;transform:scaleX(0.85)}50%{opacity:1;transform:scaleX(1)}}
  @keyframes mg-pill-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}}
  @keyframes mg-sub-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
  @keyframes mg-emoji-bounce{0%,100%{transform:translateY(0) rotate(0deg)}30%{transform:translateY(-4px) rotate(-8deg)}60%{transform:translateY(-2px) rotate(5deg)}}
`;

function GreetingBlock({
  title, subtitle, pill, textPrimary, textMuted,
}: {
  title: string; subtitle?: string; pill: ScreenPill;
  textPrimary: string; textMuted: string;
}) {
  const [charsVisible, setCharsVisible] = useState(false);
  useEffect(() => {
    setCharsVisible(false);
    const t = setTimeout(() => setCharsVisible(true), 80);
    return () => clearTimeout(t);
  }, [title]);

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
          <span key={`${title}-${i}`} style={{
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

// ── Velocity helper ───────────────────────────────────────────────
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

// ── Grade helper ──────────────────────────────────────────────────
function getBudgetGrade(pct: number, dayOfMonth: number, daysInMonth: number) {
  const expectedPct = Math.round((dayOfMonth / daysInMonth) * 100);
  const diff = pct - expectedPct;
  if (pct >= 100) return { grade: "D", color: "#EF4444" };
  if (diff >= 25) return { grade: "C", color: "#F59E0B" };
  if (diff >= 0)  return { grade: "B", color: "#D4AF37" };
  return            { grade: "A", color: "#22C55E" };
}

// ── Mini sparkline ────────────────────────────────────────────────
function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 24 }}>
      {data.map((v, i) => (
        <div key={i} style={{
          flex: 1, height: `${Math.round((v / max) * 100)}%`,
          minHeight: 3, borderRadius: 3,
          background: i === data.length - 1 ? color : `${color}55`,
          transition: "height 0.4s ease",
        }} />
      ))}
    </div>
  );
}

// ── Rollover toggle ───────────────────────────────────────────────
function RolloverToggle({
  categoryKey, initialValue, userId, monthlyLimit,
}: { categoryKey: string; initialValue: boolean; userId: string | undefined; monthlyLimit: number }) {
  const [enabled, setEnabled] = useState(initialValue);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setEnabled(initialValue); }, [initialValue]);

  const toggle = async () => {
    if (!userId || saving) return;
    const next = !enabled;
    setEnabled(next);
    setSaving(true);
    try {
      const { error } = await supabase.from("budgets").upsert(
        { user_id: userId, category: categoryKey, monthly_limit: monthlyLimit, rollover: next },
        { onConflict: "user_id,category" }
      );
      if (error) throw error;
      notify.success(`Rollover ${next ? "enabled" : "disabled"} for ${categoryKey}`);
    } catch (e: any) {
      setEnabled(!next);
      notify.warning(e.message ?? "Could not update rollover");
    } finally { setSaving(false); }
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", justify-content: "space-between",
      background: enabled ? "rgba(212,175,55,0.06)" : "rgba(255,255,255,0.02)",
      border: `1px solid ${enabled ? "rgba(212,175,55,0.25)" : "rgba(255,255,255,0.05)"}`,
      borderRadius: 8, padding: "8px 12px", marginBottom: 10,
      transition: "background 0.2s ease, border 0.2s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <RefreshCw size={11} color={enabled ? "#D4AF37" : "#555"} style={{ transition: "color 0.2s ease" }} />
        <span style={{ fontFamily: "Inter", fontSize: 11, color: enabled ? "#D4AF37" : "#555", fontWeight: enabled ? 600 : 400, transition: "color 0.2s ease" }}>
          {enabled ? "Rollover ON — unspent carries forward" : "Rollover unspent budget"}
        </span>
      </div>
      <div onClick={toggle} style={{
        width: 38, height: 22, borderRadius: 999,
        background: enabled ? "#D4AF37" : "#2A2A2A",
        border: `1px solid ${enabled ? "#A8860C" : "#3A3A3A"}`,
        position: "relative", cursor: saving ? "not-allowed" : "pointer",
        opacity: saving ? 0.7 : 1, transition: "background 0.25s ease, border 0.25s ease", flexShrink: 0,
      }}>
        <div style={{
          position: "absolute", top: 2, left: enabled ? 18 : 2,
          width: 16, height: 16, borderRadius: "50%",
          background: enabled ? "#0A0A0A" : "#666",
          transition: "left 0.25s ease, background 0.25s ease",
          boxShadow: enabled ? "0 1px 4px rgba(0,0,0,0.4)" : "none",
        }} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════
export function GoalsScreen() {
  useRequireAuth();
  const { user } = useAuth();
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const navigate = useNavigate();

  // ── Subscription state ─────────────────────────────────────────
  const sub = useSubscription();
  const isUnlimitedGoals = sub.goalLimit === null;
  const isUnlimitedTx    = sub.txLimit   === null;
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; reason: "goal_limit" | "tx_limit" }>({
    open: false, reason: "goal_limit",
  });

  const [tab, setTab] = useState<Tab>("budgets");
  const [goalCategory, setGoalCategory] = useState("All");
  const [modal, setModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const [quickAddKey, setQuickAddKey]       = useState<string | null>(null);
  const [quickAddAmount, setQuickAddAmount] = useState("");
  const [quickAddNote, setQuickAddNote]     = useState("");
  const [quickAddSaving, setQuickAddSaving] = useState(false);

  const [expandedGoal, setExpandedGoal]   = useState<string | null>(null);
  const [addFundsId, setAddFundsId]       = useState<string | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState("");
  const [editGoalId, setEditGoalId]       = useState<string | null>(null);
  const [editSavedAmount, setEditSavedAmount] = useState("");

  // ── Data Hooks (with loading states exposed for skeletons) ───
  const { data: goals = [], isLoading: isGoalsLoading }        = useGoals();
  const { data: transactions = [], isLoading: isTxLoading } = useTransactions(500);
  const { data: budgetRows = [], isLoading: isBudgetLoading }   = useBudgets();
  const { isLoading: isProfileLoading } = useProfile();
  
  const upsertBudget  = useUpsertBudget();
  const updateGoal    = useUpdateGoal();
  const addTransaction = useAddTransaction?.();

  // ── Derived budget limits ──────────────────────────────────────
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

  // ── Date helpers ───────────────────────────────────────────────
  const now          = new Date();
  const dayOfMonth   = now.getDate();
  const daysInMonth  = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // ── Transaction count this month (for tx limit) ────────────────
  const currentMonthTxnCount = transactions.filter((t) => t.date?.startsWith(currentMonth)).length;

  // ── 4-month spend history for sparklines ──────────────────────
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

  // ── Current month spend ────────────────────────────────────────
  const monthExpenses = transactions.filter(
    (t) => t.type === "expense" && t.date?.startsWith(currentMonth)
  );
  const spendByCategory = monthExpenses.reduce((acc: Record<string, number>, t) => {
    const cat = t.category || "Other";
    acc[cat] = (acc[cat] || 0) + Number(t.amount);
    return acc;
  }, {});

  // ── Suggested budget ───────────────────────────────────────────
  const suggestedBudget = (key: string): number | null => {
    const last3 = last4Months.slice(0, 3);
    const vals  = last3.map((m) => spendByCategoryByMonth[m][key] || 0);
    if (!vals.some((v) => v > 0)) return null;
    return Math.ceil(vals.reduce((s, v) => s + v, 0) / 3);
  };

  // ── Totals ─────────────────────────────────────────────────────
  const totalBudgeted  = Object.values(budgetLimits).reduce((s, v) => s + v, 0);
  const totalSpent     = Object.values(spendByCategory).reduce((s, v) => s + v, 0);
  const totalRemaining = totalBudgeted - totalSpent;
  const budgetUsedPct  = totalBudgeted > 0
    ? Math.min(100, Math.round((totalSpent / totalBudgeted) * 100)) : 0;

  const activeCount    = goals.filter((g) => g.status === "active").length;
  const completedCount = goals.filter((g) => g.status === "completed").length;
  const totalSaved     = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const totalTarget    = goals.reduce((s, g) => s + Number(g.target_amount), 0);
  const overallPct     = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const filtered  = goalCategory === "All" ? goals : goals.filter((g) => g.category === goalCategory);
  const monthName = now.toLocaleString("en-US", { month: "long" });

  // ── Goal count label (Active: X or Active: X/Y) ───────────────
  const activeLabel = isUnlimitedGoals
    ? String(activeCount)
    : `${activeCount} / ${sub.goalLimit}`;

  const goalLimitHit = !isUnlimitedGoals && sub.goalLimit !== null && activeCount >= sub.goalLimit;

  // ── Goal limit progress (for Goals Overview card) ─────────────
  const goalUsagePct = (sub.goalLimit && !isUnlimitedGoals)
    ? Math.min(100, Math.round((activeCount / sub.goalLimit) * 100))
    : 0;

  // ── Tx limit hit ───────────────────────────────────────────────
  const txLimitHit = !isUnlimitedTx && sub.txLimit !== null && currentMonthTxnCount >= sub.txLimit;

  // ── Gated create goal handler ──────────────────────────────────
  const handleCreateGoal = () => {
    if (goalLimitHit) {
      setUpgradeModal({ open: true, reason: "goal_limit" });
      return;
    }
    setModal(true);
  };

  // ── Budget save ────────────────────────────────────────────────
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

  // ── Quick-add transaction — gated by tx limit ─────────────────
  const handleQuickAdd = async (categoryKey: string) => {
    if (txLimitHit) {
      setUpgradeModal({ open: true, reason: "tx_limit" });
      return;
    }
    const val = parseFloat(quickAddAmount);
    if (!val || val <= 0) return notify.warning("Enter a valid amount");
    setQuickAddSaving(true);
    try {
      await addTransaction?.mutateAsync?.({
        type: "expense", amount: val, category: categoryKey,
        description: quickAddNote.trim() || categoryKey,
        date: now.toISOString().slice(0, 10),
      });
      notify.success(`KES ${val.toLocaleString()} logged to ${categoryKey}`);
      setQuickAddKey(null);
      setQuickAddAmount("");
      setQuickAddNote("");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not log transaction");
    } finally { setQuickAddSaving(false); }
  };

  // ── Goal handlers ──────────────────────────────────────────────
  const handleAddFunds = async (goal: any) => {
    const amount = parseFloat(addFundsAmount);
    if (!amount || amount <= 0) return notify.warning("Enter a valid amount");
    const newSaved  = Number(goal.saved_amount) + amount;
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

  // ── Theme surface helpers ──────────────────────────────────────
  const pageBg       = theme.pageBg;
  const surfaceBg    = isDay ? "#FFFFFF" : "#111111";
  const surfaceBorder = isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)";
  const inputBg      = isDay ? "#FFFFFF" : "#1A1A1A";
  const inputBorder  = isDay ? "rgba(139,105,20,0.3)" : "rgba(212,175,55,0.4)";
  const divider      = isDay ? "rgba(0,0,0,0.06)" : "#1A1A1A";
  const tabBg        = isDay ? "#E8E0D0" : "#1A1A1A";
  const tabBorder    = isDay ? "rgba(139,105,20,0.2)" : "#2A2A2A";
  const filterBg     = isDay ? "#E8E0D0" : "#1A1A1A";
  const filterBorder = isDay ? "rgba(139,105,20,0.15)" : "#2A2A2A";
  const tipBg        = isDay ? "#E8F5E9" : "#0A1A0A";
  const cancelBg     = isDay ? "#E0D8C8" : "#2A2A2A";

  const shimmerBlock = <div style={{ width: "100%", height: 16, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />;

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: pageBg, transition: "background 0.3s ease" }}
    >
      {/* ── Header ───────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 pt-2">
        <GreetingBlock
          title={tab === "budgets" ? "My Budgets" : "My Goals"}
          pill={GOALS_PILLS[tab]}
          textPrimary={theme.textPrimary}
          textMuted={theme.textMuted}
        />

        {/* + button — gated */}
        <button
          onClick={handleCreateGoal}
          style={{
            width: 40, height: 40, borderRadius: "50%",
            background: goalLimitHit
              ? (isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.1)")
              : "linear-gradient(135deg, #D4AF37, #A8860C)",
            display: "flex", alignItems: "center", justify-content: "center",
            border: goalLimitHit ? "1px solid rgba(212,175,55,0.3)" : "none",
            cursor: "pointer", position: "relative",
          }}
        >
          {goalLimitHit
            ? <Lock size={16} color="#D4AF37" />
            : <Plus size={20} color="#000000" strokeWidth={2.25} />}
        </button>
      </div>

      {/* ── Tab switcher ─────────────────────────────────────────── */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", background: tabBg, border: `1px solid ${tabBorder}`, borderRadius: 14, padding: 4 }}>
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
                display: "flex", alignItems: "center", justify-content: "center", gap: 6,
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
          {/* ── Monthly overview card — premium radial gradient ── */}
          <div className="px-5" style={{ marginTop: 16 }}>
            <div style={{
              background: "radial-gradient(ellipse at top left, #2A2500 0%, #0D0C00 70%)",
              border: "1px solid rgba(212,175,55,0.35)",
              borderRadius: 22,
              padding: 22,
              boxShadow: "inset 0 1px 0 rgba(212,175,55,0.25), 0 8px 32px rgba(0,0,0,0.6)",
              position: "relative",
              overflow: "hidden",
            }}>
              {/* Subtle shimmer strip */}
              <style>{`@keyframes budget-card-shimmer{0%{transform:translateX(-130%) skewX(-12deg)}100%{transform:translateX(230%) skewX(-12deg)}}`}</style>
              <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, width: "30%", background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.06), transparent)", animation: "budget-card-shimmer 5s ease-in-out infinite" }} />
              </div>

              {/* ── Header row ── */}
              <div className="flex items-center justify-between" style={{ marginBottom: 16, position: "relative", zIndex: 1 }}>
                <div>
                  <p style={{ fontFamily: "Inter", fontSize: 10, letterSpacing: 3, color: "rgba(212,175,55,0.55)" }}>MONTHLY BUDGET</p>
                  <p style={{ fontFamily: "Inter", fontSize: 15, fontWeight: 700, color: "#D4AF37", marginTop: 3, letterSpacing: 0.2 }}>
                    {monthName} Overview
                  </p>
                </div>
                {/* Premium "X% used" pill */}
                <div style={{
                  background: "rgba(212,175,55,0.08)",
                  border: "1px solid rgba(212,175,55,0.2)",
                  borderRadius: 10, padding: "6px 14px",
                  boxShadow: "0 2px 8px rgba(212,175,55,0.1)",
                }}>
                  <span style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 700, letterSpacing: 0.3 }}>
                    {isTxLoading || isBudgetLoading ? <div style={{ width: 30, height: 10, background: "rgba(212,175,55,0.3)", borderRadius: 2, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }}/> : `${budgetUsedPct}% used`}
                  </span>
                </div>
              </div>

              {/* ── 4-metric grid container ── */}
              <div style={{
                display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8,
                background: "rgba(0,0,0,0.4)", borderRadius: 14, padding: 12,
                marginBottom: 16, position: "relative", zIndex: 1,
              }}>
                {/* BUDGETED */}
                <div style={{
                  background: "rgba(255,255,255,0.02)", borderRadius: 8,
                  padding: "12px 8px",
                  borderLeft: "2px solid #D4AF37",
                }}>
                  <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Budgeted</p>
                  {isBudgetLoading ? shimmerBlock : <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: "#D4AF37", lineHeight: 1.2 }}>{fmt(totalBudgeted)}</p>}
                </div>

                {/* SPENT */}
                <div style={{
                  background: "rgba(255,255,255,0.02)", borderRadius: 8,
                  padding: "12px 8px",
                  borderLeft: "2px solid #EF4444",
                }}>
                  <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Spent</p>
                  {isTxLoading ? shimmerBlock : <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: "#EF4444", lineHeight: 1.2 }}>{fmt(totalSpent)}</p>}
                </div>

                {/* REMAINING */}
                <div style={{
                  background: "rgba(255,255,255,0.02)", borderRadius: 8,
                  padding: "12px 8px",
                  borderLeft: `2px solid ${totalRemaining >= 0 ? "#22C55E" : "#EF4444"}`,
                }}>
                  <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Remaining</p>
                  {isTxLoading || isBudgetLoading ? shimmerBlock : <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: totalRemaining >= 0 ? "#22C55E" : "#EF4444", lineHeight: 1.2 }}>
                    {fmt(Math.max(0, totalRemaining))}
                  </p>}
                </div>

                {/* TRANSACTIONS */}
                {(() => {
                  const txPct = sub.txLimit ? Math.min(100, Math.round((currentMonthTxnCount / sub.txLimit) * 100)) : 0;
                  const txAccent = isUnlimitedTx ? "#22C55E" : txPct >= 90 ? "#EF4444" : txPct >= 70 ? "#F59E0B" : "#22C55E";
                  return (
                    <div style={{
                      background: "rgba(255,255,255,0.02)", borderRadius: 8,
                      padding: "12px 8px",
                      borderLeft: `2px solid ${txAccent}`,
                    }}>
                      <p style={{ fontFamily: "Inter", fontSize: 7, letterSpacing: 2, color: "rgba(255,255,255,0.30)", marginBottom: 6, textTransform: "uppercase" as const }}>Transactions</p>
                      {isTxLoading ? shimmerBlock : <p style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: txAccent, lineHeight: 1.2 }}>
                        {isUnlimitedTx ? "∞" : `${currentMonthTxnCount}/${sub.txLimit}`}
                      </p>}
                      {/* Micro progress bar — only for limited plans */}
                      {!isUnlimitedTx && !isTxLoading && (
                        <div style={{ height: 2, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginTop: 5 }}>
                          <div style={{ height: "100%", width: `${txPct}%`, background: txAccent, borderRadius: 99, transition: "width 0.5s ease" }} />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Tx limit warning banner — only at 70%+ */}
              {!isUnlimitedTx && sub.txLimit !== null && currentMonthTxnCount >= Math.floor(sub.txLimit * 0.7) && !isTxLoading && (
                <div style={{
                  background: txLimitHit ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.06)",
                  border: `1px solid ${txLimitHit ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.2)"}`,
                  borderRadius: 10, padding: "8px 12px", marginBottom: 14,
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  position: "relative", zIndex: 1,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <AlertTriangle size={12} color={txLimitHit ? "#EF4444" : "#F59E0B"} />
                    <span style={{ fontFamily: "Inter", fontSize: 11, color: txLimitHit ? "#EF4444" : "#F59E0B" }}>
                      {txLimitHit
                        ? `Monthly limit reached (${sub.txLimit} transactions).`
                        : `${sub.txLimit! - currentMonthTxnCount} transactions remaining this month.`}
                    </span>
                  </div>
                  <button
                    onClick={() => setUpgradeModal({ open: true, reason: "tx_limit" })}
                    style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "Inter", fontSize: 10, color: "#D4AF37", fontWeight: 700 }}
                  >
                    Upgrade →
                  </button>
                </div>
              )}

              {/* ── Progress bar — 8px, glowing tip ── */}
              <div style={{
                height: 8,
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 99, overflow: "hidden",
                position: "relative", zIndex: 1,
              }}>
                <div style={{
                  height: "100%",
                  width: `${budgetUsedPct}%`,
                  borderRadius: 99,
                  background: budgetUsedPct >= 90
                    ? "linear-gradient(90deg, #EF4444, #DC2626)"
                    : budgetUsedPct >= 70
                    ? "linear-gradient(90deg, #F59E0B, #D97706)"
                    : "linear-gradient(90deg, #D4AF37, #F0C040)",
                  transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
                  boxShadow: budgetUsedPct > 0
                    ? `0 0 12px ${budgetUsedPct >= 90 ? "rgba(239,68,68,0.6)" : budgetUsedPct >= 70 ? "rgba(245,158,11,0.6)" : "rgba(212,175,55,0.6)"}`
                    : "none",
                }} />
              </div>

              {/* ── Footer — motivating day counter ── */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 12, position: "relative", zIndex: 1 }}>
                <CalendarDays size={13} color="rgba(212,175,55,0.7)" />
                <p style={{
                  fontFamily: "Inter", fontSize: 10, fontWeight: 600,
                  color: "rgba(212,175,55,0.8)",
                  letterSpacing: 0.2,
                }}>
                  Day {dayOfMonth} of {daysInMonth} – {Math.round((dayOfMonth / daysInMonth) * 100)}% through {monthName}. Keep the momentum.
                </p>
              </div>
            </div>
          </div>

          {/* ── Category cards ───────────────────────────────────── */}
          <div className="px-5" style={{ marginTop: 16 }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: theme.textMuted, marginBottom: 12 }}>
              CATEGORY BUDGETS
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {BUDGET_CATEGORIES.map(({ key, icon: Icon, color }) => {
                const limit        = budgetLimits[key] || 0;
                const spent        = spendByCategory[key] || 0;
                const pct          = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
                const remaining    = limit - spent;
                const isOver       = spent > limit;
                const isWarning    = pct >= 80 && !isOver;
                const isEditing    = editingBudget === key;
                const isQuickAdding = quickAddKey === key;
                const velocity     = getVelocityTag(pct, dayOfMonth, daysInMonth);
                const grade        = getBudgetGrade(pct, dayOfMonth, daysInMonth);
                const sparkData    = last4Months.map((m) => spendByCategoryByMonth[m][key] || 0);
                const suggestion   = suggestedBudget(key);

                return (
                  <div key={key} style={{
                    background: surfaceBg,
                    border: `1px solid ${isOver ? "rgba(239,68,68,0.3)" : isWarning ? "rgba(245,158,11,0.25)" : surfaceBorder}`,
                    borderRadius: 16, overflow: "hidden",
                  }}>
                    <div style={{ padding: 16 }}>
                      {/* Row 1: icon + name + grade + pct */}
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: "50%", background: `${color}18`, display: "flex", alignItems: "center", justify-content: "center", flexShrink: 0 }}>
                            <Icon size={16} color={color} strokeWidth={1.75} />
                          </div>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, fontWeight: 600 }}>{key}</p>
                              <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 800, color: grade.color, background: `${grade.color}18`, border: `1px solid ${grade.color}44`, borderRadius: 6, padding: "1px 6px", letterSpacing: 0.5 }}>
                                {grade.grade}
                              </span>
                            </div>
                            {isTxLoading || isBudgetLoading ? (
                              <div style={{ width: 80, height: 10, background: isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)", borderRadius: 2, marginTop: 4, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                            ) : (
                              <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 1 }}>{fmt(spent)} of {fmt(limit)}</p>
                            )}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {isOver && !isTxLoading && <AlertTriangle size={14} color="#EF4444" />}
                          <div style={{ textAlign: "right" }}>
                            {isTxLoading || isBudgetLoading ? (
                               <div style={{ width: 40, height: 20, background: isDay ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)", borderRadius: 4, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                            ) : (
                               <>
                                <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: isOver ? "#EF4444" : isWarning ? "#F59E0B" : "#D4AF37" }}>{pct}%</p>
                                <p style={{ fontFamily: "Inter", fontSize: 10, color: isOver ? "#EF4444" : theme.textMuted }}>
                                  {isOver ? `+${fmt(Math.abs(remaining))} over` : `${fmt(remaining)} left`}
                                </p>
                               </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div style={{ height: 5, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginBottom: 10 }}>
                        <div style={{ height: "100%", width: `${pct}%`, borderRadius: 99, background: isOver ? "#EF4444" : isWarning ? "#F59E0B" : color, opacity: 0.85, transition: "width 0.6s ease" }} />
                      </div>

                      {/* Velocity + sparkline */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 5, background: velocity.bg, border: `1px solid ${velocity.color}33`, borderRadius: 999, padding: "4px 10px" }}>
                          {velocity.icon === "flame"   && <Flame         size={11} color={velocity.color} />}
                          {velocity.icon === "check"   && <CheckCircle   size={11} color={velocity.color} />}
                          {velocity.icon === "warning" && <AlertTriangle size={11} color={velocity.color} />}
                          <span style={{ fontFamily: "Inter", fontSize: 10, color: velocity.color, fontWeight: 600 }}>{velocity.label}</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                          <p style={{ fontFamily: "Inter", fontSize: 8, color: isDay ? "#888" : "#444", letterSpacing: 1 }}>4-MONTH TREND</p>
                          <div style={{ width: 60 }}><MiniSparkline data={sparkData} color={color} /></div>
                        </div>
                      </div>

                      {/* Suggested budget hint */}
                      {suggestion !== null && Math.abs(suggestion - limit) > 500 && !isTxLoading && (
                        <div style={{ background: "rgba(212,175,55,0.05)", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 8, padding: "7px 10px", display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                          <Star size={11} color="#D4AF37" />
                          <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, lineHeight: 1.4 }}>
                            Based on last 3 months, you avg{" "}
                            <span style={{ color: "#D4AF37", fontWeight: 700 }}>{fmt(suggestion)}</span>
                            {" "}on {key}.{" "}
                            <span style={{ color: "#D4AF37", fontWeight: 700, cursor: "pointer" }} onClick={() => { setEditingBudget(key); setEditValue(String(suggestion)); }}>
                              Apply →
                            </span>
                          </p>
                        </div>
                      )}

                      {/* Rollover toggle */}
                      <RolloverToggle categoryKey={key} initialValue={rolloverInitial[key]} userId={user?.id} monthlyLimit={limit} />

                      {/* Edit limit */}
                      {isEditing ? (
                        <div style={{ display: "flex", gap: 8 }}>
                          <div style={{ position: "relative", flex: 1 }}>
                            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600 }}>KES</span>
                            <input type="number" value={editValue} onChange={(e) => setEditValue(e.target.value)} autoFocus style={{ width: "100%", background: inputBg, border: `1px solid ${inputBorder}`, borderRadius: 8, padding: "8px 12px 8px 42px", fontFamily: "Inter", fontSize: 12, color: theme.textPrimary, outline: "none", boxSizing: "border-box" }} />
                          </div>
                          <button onClick={() => saveEditBudget(key)} disabled={upsertBudget.isPending} style={{ background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", borderRadius: 8, padding: "8px 16px", fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#0A0A0A", cursor: "pointer" }}>
                            {upsertBudget.isPending ? "..." : "Save"}
                          </button>
                          <button onClick={() => setEditingBudget(null)} style={{ background: cancelBg, border: "none", borderRadius: 8, padding: "8px 12px", fontFamily: "Inter", fontSize: 12, color: theme.textMuted, cursor: "pointer" }}>Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => startEditBudget(key)} style={{ background: "transparent", border: `1px solid ${surfaceBorder}`, borderRadius: 8, padding: "6px 12px", fontFamily: "Inter", fontSize: 11, color: theme.textMuted, cursor: "pointer", width: "100%" }}>
                          Edit limit — currently {fmt(limit)}/month
                        </button>
                      )}
                    </div>

                    {/* ── Quick-add transaction ── */}
                    {!isEditing && (
                      <div>
                        <div style={{ height: 1, background: divider }} />
                        <button
                          onClick={() => {
                            if (txLimitHit) { setUpgradeModal({ open: true, reason: "tx_limit" }); return; }
                            setQuickAddKey(isQuickAdding ? null : key);
                            setEditingBudget(null);
                            setQuickAddAmount("");
                            setQuickAddNote("");
                          }}
                          style={{
                            width: "100%", padding: "11px 16px",
                            background: isQuickAdding ? `${color}12` : "transparent",
                            border: "none",
                            color: txLimitHit ? (isDay ? "#C0B090" : "#444") : (isQuickAdding ? color : isDay ? "#888" : "#555"),
                            fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                            cursor: "pointer", display: "flex", alignItems: "center", justify-content: "center", gap: 6,
                          }}
                        >
                          {txLimitHit
                            ? <><Lock size={12} color={isDay ? "#C0B090" : "#444"} /> Upgrade to log more expenses</>
                            : <><Receipt size={13} color={isQuickAdding ? color : isDay ? "#888" : "#555"} />{isQuickAdding ? "Close" : `Log ${key} expense`}</>}
                        </button>

                        {isQuickAdding && !txLimitHit && (
                          <div style={{ padding: "14px 16px", background: `${color}08`, borderTop: `1px solid ${color}22` }}>
                            <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 1, marginBottom: 10 }}>LOG EXPENSE TO {key.toUpperCase()}</p>
                            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                              <div style={{ position: "relative", flex: 1 }}>
                                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontFamily: "Inter", fontSize: 11, color, fontWeight: 600 }}>KES</span>
                                <input type="number" value={quickAddAmount} onChange={(e) => setQuickAddAmount(e.target.value)} placeholder="0" autoFocus style={{ width: "100%", background: inputBg, border: `1px solid ${color}44`, borderRadius: 10, padding: "10px 12px 10px 42px", fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, outline: "none", boxSizing: "border-box" }} />
                              </div>
                              <button
                                onClick={() => handleQuickAdd(key)}
                                disabled={quickAddSaving}
                                style={{ background: `linear-gradient(135deg, ${color}, ${color}99)`, border: "none", borderRadius: 10, padding: "10px 18px", fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#FFFFFF", cursor: quickAddSaving ? "not-allowed" : "pointer" }}
                              >
                                {quickAddSaving ? "..." : "Log"}
                              </button>
                            </div>
                            <input type="text" value={quickAddNote} onChange={(e) => setQuickAddNote(e.target.value)} placeholder="Note (optional) — e.g. Naivas grocery run" style={{ width: "100%", background: inputBg, border: `1px solid ${isDay ? "rgba(0,0,0,0.1)" : "#2A2A2A"}`, borderRadius: 10, padding: "9px 12px", fontFamily: "Inter", fontSize: 12, color: theme.textPrimary, outline: "none", boxSizing: "border-box" }} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 50/30/20 tip */}
          <div className="px-5" style={{ marginTop: 16 }}>
            <div style={{ background: tipBg, border: "1px solid rgba(34,197,94,0.15)", borderRadius: 14, padding: 16, display: "flex", alignItems: "flex-start", gap: 12 }}>
              <TrendingUp size={16} color="#22C55E" style={{ flexShrink: 0, marginTop: 2 }} />
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>
                The <span style={{ color: theme.textPrimary }}>50/30/20 rule</span> recommends: 50% of income on needs (Rent, Food, Utilities), 30% on wants, and 20% on savings and investments.
              </p>
            </div>
          </div>
        </>
      )}

      {/* ════════════ GOALS TAB ════════════ */}
      {tab === "goals" && (
        <>
          <div className="px-5" style={{ marginTop: 16 }}>
            <div style={{ background: "rgba(212,175,55,0.06)", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "flex-start", gap: 10 }}>
              <Target size={14} color="#D4AF37" style={{ flexShrink: 0, marginTop: 2 }} />
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>
                <span style={{ color: "#D4AF37", fontWeight: 600 }}>How it works:</span> Set a savings target, then manually record progress as you save money in your M-Pesa, bank or SACCO. MILIKI tracks your journey — you stay in control of your money.
              </p>
            </div>
          </div>

          {/* ── Goals overview — with ACTIVE limit display + Unlock More ── */}
          <div className="px-5" style={{ marginTop: 14 }}>
            <div style={{ background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)", border: "1px solid rgba(212,175,55,0.35)", borderRadius: 22, padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", justify-content: "space-between", marginBottom: 2 }}>
                <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 3 }}>GOALS OVERVIEW</p>
                {/* Unlock More — only when at/near limit and not unlimited */}
                {!isUnlimitedGoals && goalLimitHit && (
                  <button
                    onClick={() => setUpgradeModal({ open: true, reason: "goal_limit" })}
                    style={{
                      background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.35)",
                      borderRadius: 999, padding: "3px 10px", cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 4,
                    }}
                  >
                    <Crown size={10} color="#D4AF37" />
                    <span style={{ fontFamily: "Inter", fontSize: 9, color: "#D4AF37", fontWeight: 700 }}>Unlock More</span>
                  </button>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 14 }}>
                {/* ACTIVE — shows X or X/Y with mini bar if limited */}
                <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>ACTIVE</p>
                  {isGoalsLoading ? shimmerBlock : <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: goalLimitHit ? "#F59E0B" : "#D4AF37" }}>
                    {activeLabel}
                  </p>}
                  {/* Mini usage bar — only when limited */}
                  {!isUnlimitedGoals && !isGoalsLoading && (
                    <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginTop: 5 }}>
                      <div style={{
                        height: "100%", width: `${goalUsagePct}%`, borderRadius: 99,
                        background: goalLimitHit ? "#F59E0B" : "linear-gradient(90deg, #D4AF37, #A8860C)",
                        transition: "width 0.6s ease",
                      }} />
                    </div>
                  )}
                </div>

                {[
                  { label: "COMPLETED",   value: String(completedCount), color: "#22C55E" },
                  { label: "TOTAL SAVED", value: fmt(totalSaved),        color: "#FFFFFF" },
                ].map((p) => (
                  <div key={p.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <p style={{ fontFamily: "Inter", fontSize: 8, letterSpacing: 2, color: "rgba(255,255,255,0.35)", marginBottom: 5 }}>{p.label}</p>
                    {isGoalsLoading ? shimmerBlock : <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: p.color }}>{p.value}</p>}
                  </div>
                ))}
              </div>

              {/* Goal limit hit — inline upsell message */}
              {goalLimitHit && !isGoalsLoading && (
                <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 10, display: "flex", alignItems: "center", justify-content: "space-between" }}>
                  <span style={{ fontFamily: "Inter", fontSize: 11, color: "#F59E0B" }}>
                    You've hit your active goal limit of {sub.goalLimit}.
                  </span>
                  <button onClick={() => setUpgradeModal({ open: true, reason: "goal_limit" })} style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "Inter", fontSize: 10, color: "#D4AF37", fontWeight: 700 }}>
                    Unlock →
                  </button>
                </div>
              )}

              <div style={{ height: 1, background: "rgba(212,175,55,0.1)", margin: "14px 0" }} />
              <div style={{ display: "flex", alignItems: "center", justify-content: "space-between" }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Overall progress</span>
                {isGoalsLoading ? (
                   <div style={{ width: 24, height: 12, background: "rgba(212,175,55,0.2)", borderRadius: 3, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                ) : (
                   <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>{overallPct}%</span>
                )}
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
                <div style={{ width: `${overallPct}%`, height: "100%", background: "linear-gradient(90deg, #D4AF37, #A8860C)", borderRadius: 999, transition: "width 0.8s ease" }} />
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
                  background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : filterBg,
                  border: isActive ? "1px solid transparent" : `1px solid ${filterBorder}`,
                  color: isActive ? "#0A0A0A" : theme.textMuted,
                  borderRadius: 999, padding: "6px 16px",
                  fontFamily: "Inter", fontSize: 12, fontWeight: isActive ? 700 : 500, cursor: "pointer",
                }}>
                  {c}
                </button>
              );
            })}
          </div>

          {/* ── Goal cards ───────────────────────────────────────── */}
          <div className="px-5" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {isGoalsLoading ? (
               <div style={{ background: surfaceBg, border: `1px solid ${surfaceBorder}`, borderRadius: 16, padding: 16 }}>
                 <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                   <div style={{ display: "flex", gap: 8 }}>
                     <div style={{ width: 16, height: 16, borderRadius: "50%", background: isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.15)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                     <div>
                       <div style={{ width: 100, height: 14, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.1)", marginBottom: 6, animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                       <div style={{ width: 60, height: 10, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.05)" : "rgba(255,255,255,0.05)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                     </div>
                   </div>
                   <div style={{ width: 60, height: 14, borderRadius: 4, background: isDay ? "rgba(139,105,20,0.1)" : "rgba(255,255,255,0.1)", animation: "mg-pulse-glow 1.5s ease-in-out infinite" }} />
                 </div>
                 <div style={{ height: 6, background: isDay ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.04)", borderRadius: 99, marginBottom: 8 }} />
               </div>
            ) : filtered.length > 0 ? (
               filtered.map((g) => {
                 const saved      = Number(g.saved_amount);
                 const target     = Number(g.target_amount);
                 const pct        = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
                 const remaining  = Math.max(0, target - saved);
                 const isCompleted  = g.status === "completed";
                 const isExpanded   = expandedGoal === g.id;
                 const isAddingFunds = addFundsId === g.id;
                 const isEditingSaved = editGoalId === g.id;
                 const isOverdue = g.target_date && !isCompleted && new Date(g.target_date) < now;

                 return (
                   <div key={g.id} style={{
                     background: surfaceBg,
                     border: `1px solid ${isCompleted ? "rgba(34,197,94,0.3)" : surfaceBorder}`,
                     borderRadius: 16, overflow: "hidden",
                   }}>
                     <div
                       style={{ padding: 16, cursor: "pointer" }}
                       onClick={() => setExpandedGoal(isExpanded ? null : g.id)}
                     >
                       <div style={{ display: "flex", alignItems: "flex-start", justify-content: "space-between", marginBottom: 12 }}>
                         <div style={{ flex: 1, minWidth: 0 }}>
                           <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                             {isCompleted
                               ? <CheckCircle size={16} color="#22C55E" />
                               : <Target size={16} color="#D4AF37" />}
                             <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                               {g.name || "Goal"}
                             </p>
                             {isCompleted && (
                               <span style={{ fontFamily: "Inter", fontSize: 9, fontWeight: 700, color: "#22C55E", background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 999, padding: "1px 8px", flexShrink: 0 }}>DONE</span>
                             )}
                           </div>
                           <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted }}>{g.category || "Savings"}</p>
                         </div>
                         <div style={{ textAlign: "right", flexShrink: 0, marginLeft: 12 }}>
                           <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: isCompleted ? "#22C55E" : "#D4AF37" }}>{fmt(saved)}</p>
                           <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>of {fmt(target)}</p>
                         </div>
                       </div>

                       <div style={{ height: 6, background: isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginBottom: 8 }}>
                         <div style={{ height: "100%", width: `${pct}%`, borderRadius: 99, background: isCompleted ? "#22C55E" : "linear-gradient(90deg, #D4AF37, #A8860C)", transition: "width 0.8s ease" }} />
                       </div>

                       <div style={{ display: "flex", alignItems: "center", justify-content: "space-between" }}>
                         <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>
                           {isCompleted ? "Goal achieved!" : `${fmt(remaining)} remaining`}
                         </span>
                         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                           <span style={{ fontFamily: "Inter", fontSize: 11, fontWeight: 700, color: isCompleted ? "#22C55E" : "#D4AF37" }}>{pct}%</span>
                           {isExpanded ? <ChevronUp size={14} color={theme.textMuted} /> : <ChevronDown size={14} color={theme.textMuted} />}
                         </div>
                       </div>

                       {isExpanded && g.target_date && (
                         <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6 }}>
                           <CalendarDays size={12} color={theme.textMuted} />
                           <span style={{ fontFamily: "Inter", fontSize: 11, color: isOverdue ? "#EF4444" : isDay ? "#888" : "#555" }}>
                             Target: {g.target_date}{isOverdue ? " — Past due" : ""}
                           </span>
                         </div>
                       )}
                     </div>

                     {!isCompleted && (
                       <div style={{ display: "flex", borderTop: `1px solid ${divider}` }}>
                         <button
                           onClick={() => { setAddFundsId(isAddingFunds ? null : g.id); setEditGoalId(null); setAddFundsAmount(""); }}
                           style={{ flex: 1, padding: "12px 0", background: isAddingFunds ? "rgba(212,175,55,0.1)" : "transparent", border: "none", borderRight: `1px solid ${divider}`, color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justify-content: "center", gap: 6 }}
                         >
                           <PlusCircle size={14} /> Add Funds
                         </button>
                         <button
                           onClick={() => { setEditGoalId(isEditingSaved ? null : g.id); setAddFundsId(null); setEditSavedAmount(String(g.saved_amount)); }}
                           style={{ flex: 1, padding: "12px 0", background: isEditingSaved ? "rgba(212,175,55,0.08)" : "transparent", border: "none", color: theme.textMuted, fontFamily: "Inter", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justify-content: "center", gap: 6 }}
                         >
                           <Edit3 size={14} /> Edit Saved
                         </button>
                       </div>
                     )}

                     {isAddingFunds && (
                       <div style={{ padding: "14px 16px", background: "rgba(212,175,55,0.04)", borderTop: "1px solid rgba(212,175,55,0.1)" }}>
                         <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>How much did you set aside toward this goal?</p>
                         <div style={{ display: "flex", gap: 8 }}>
                           <div style={{ position: "relative", flex: 1 }}>
                             <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600 }}>KES</span>
                             <input type="number" value={addFundsAmount} onChange={(e) => setAddFundsAmount(e.target.value)} placeholder="0" autoFocus style={{ width: "100%", background: inputBg, border: `1px solid ${isDay ? "rgba(139,105,20,0.3)" : "rgba(212,175,55,0.3)"}`, borderRadius: 10, padding: "10px 12px 10px 42px", fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, outline: "none", boxSizing: "border-box" }} />
                           </div>
                           <button onClick={() => handleAddFunds(g)} disabled={updateGoal.isPending} style={{ background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", borderRadius: 10, padding: "10px 18px", fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#0A0A0A", cursor: "pointer" }}>
                             {updateGoal.isPending ? "..." : "Save"}
                           </button>
                         </div>
                       </div>
                     )}

                     {isEditingSaved && (
                       <div style={{ padding: "14px 16px", background: isDay ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.02)", borderTop: `1px solid ${divider}` }}>
                         <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>Update total saved amount (e.g. if you've been saving outside the app):</p>
                         <div style={{ display: "flex", gap: 8 }}>
                           <div style={{ position: "relative", flex: 1 }}>
                             <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontFamily: "Inter", fontSize: 11, color: "#D4AF37", fontWeight: 600 }}>KES</span>
                             <input type="number" value={editSavedAmount} onChange={(e) => setEditSavedAmount(e.target.value)} autoFocus style={{ width: "100%", background: inputBg, border: `1px solid ${isDay ? "rgba(0,0,0,0.1)" : "#2A2A2A"}`, borderRadius: 10, padding: "10px 12px 10px 42px", fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, outline: "none", boxSizing: "border-box" }} />
                           </div>
                           <button onClick={() => handleEditSaved(g)} disabled={updateGoal.isPending} style={{ background: cancelBg, border: `1px solid ${isDay ? "rgba(0,0,0,0.1)" : "#3A3A3A"}`, borderRadius: 10, padding: "10px 18px", fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: theme.textPrimary, cursor: "pointer" }}>
                             {updateGoal.isPending ? "..." : "Update"}
                           </button>
                         </div>
                       </div>
                     )}

                     {isExpanded && !isCompleted && remaining > 0 && (
                       <div style={{ padding: "14px 16px", background: "rgba(212,175,55,0.03)", borderTop: `1px solid ${divider}` }}>
                         <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginBottom: 8 }}>Savings plan to reach this goal:</p>
                         {[1, 3, 6].map((months) => (
                           <div key={months} style={{ display: "flex", justify-content: "space-between", marginBottom: 6 }}>
                             <span style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted }}>In {months} month{months > 1 ? "s" : ""}</span>
                             <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>{fmt(Math.ceil(remaining / months))}/month</span>
                           </div>
                         ))}
                       </div>
                     )}
                   </div>
                 );
               })
            ) : (
              <div style={{ background: surfaceBg, border: `1px dashed ${surfaceBorder}`, borderRadius: 16, padding: 28, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                <Target size={32} color="#D4AF37" style={{ opacity: 0.3 }} strokeWidth={1.5} />
                <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, marginTop: 10 }}>No goals yet</p>
                <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, marginTop: 4, lineHeight: 1.5 }}>
                  Create a savings target and record your progress as you save toward it.
                </p>
                <button onClick={handleCreateGoal} style={{ marginTop: 16, width: "100%", background: "linear-gradient(135deg, #D4AF37, #A8860C)", color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 14, borderRadius: 12, padding: "12px 0", border: "none", cursor: "pointer" }}>
                  Create First Goal
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Upgrade modal ─────────────────────────────────────────── */}
      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal((s) => ({ ...s, open: false }))}
        onUpgrade={() => { setUpgradeModal((s) => ({ ...s, open: false })); navigate({ to: "/subscription" }); }}
        reason={upgradeModal.reason}
        currentPlan={sub.storedPlan}
        usedCount={upgradeModal.reason === "goal_limit" ? activeCount : currentMonthTxnCount}
      />

      <GoalModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}
