import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  DollarSign,
  Tag,
  FileText,
  Calendar,
  Briefcase,
  ShoppingBag,
  Car,
  Home,
  Zap,
  Film,
  Heart,
  BookOpen,
  Package,
  TrendingUp,
  Gift,
} from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useAddTransaction, useAddRecurring } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

// ── Category config with icons ────────────────────────────────
const INCOME_CATS: { label: string; icon: any }[] = [
  { label: "Salary", icon: Briefcase },
  { label: "Business", icon: TrendingUp },
  { label: "Freelance", icon: DollarSign },
  { label: "Side Hustle", icon: Zap },
  { label: "Gift", icon: Gift },
  { label: "Other", icon: Package },
];

const EXPENSE_CATS: { label: string; icon: any }[] = [
  { label: "Food", icon: ShoppingBag },
  { label: "Transport", icon: Car },
  { label: "Rent", icon: Home },
  { label: "Utilities", icon: Zap },
  { label: "Entertainment", icon: Film },
  { label: "Health", icon: Heart },
  { label: "Education", icon: BookOpen },
  { label: "Shopping", icon: ShoppingBag },
  { label: "Other", icon: Package },
];

type Tab = "income" | "expense";

export function RecordTransactionModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("income");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(INCOME_CATS[0].label);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring] = useState(false);

  const add = useAddTransaction();
  const addRec = useAddRecurring();

  const cats = tab === "income" ? INCOME_CATS : EXPENSE_CATS;

  const switchTab = (t: Tab) => {
    setTab(t);
    setCategory(
      t === "income" ? INCOME_CATS[0].label : EXPENSE_CATS[0].label
    );
  };

  const reset = () => {
    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().slice(0, 10));
    setRecurring(false);
  };

  const submit = async () => {
    const n = Number(amount);
    if (!n || n <= 0) return notify.warning("Enter a valid amount");
    try {
      await add.mutateAsync({
        type: tab,
        amount: n,
        category,
        description: description || undefined,
        date,
      });
      if (recurring) {
        await addRec.mutateAsync({
          type: tab,
          amount: n,
          category,
          description: description || undefined,
          day_of_month: 1,
        });
      }
      reset();
      onClose();
      notify.success(
        tab === "income"
          ? "Income recorded"
          : "Expense recorded"
      );
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save");
    }
  };

  const isIncome = tab === "income";
  const accentColor = isIncome ? "#22C55E" : "#EF4444";
  const isPending = add.isPending || addRec.isPending;

  return (
    <BottomSheet open={open} onClose={onClose} title="Record Transaction">
      {/* ── Tab switcher ──────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          background: "#1A1A1A",
          border: "1px solid #2A2A2A",
          borderRadius: 14,
          padding: 4,
          marginBottom: 20,
        }}
      >
        {(["income", "expense"] as Tab[]).map((t) => {
          const active = tab === t;
          const Icon = t === "income" ? ArrowDownLeft : ArrowUpRight;
          const color = t === "income" ? "#22C55E" : "#EF4444";
          return (
            <button
              key={t}
              type="button"
              onClick={() => switchTab(t)}
              style={{
                flex: 1,
                height: 40,
                borderRadius: 10,
                background: active
                  ? t === "income"
                    ? "rgba(34,197,94,0.12)"
                    : "rgba(239,68,68,0.12)"
                  : "transparent",
                border: active
                  ? `1px solid ${color}40`
                  : "1px solid transparent",
                color: active ? color : "#666",
                fontFamily: "Inter",
                fontSize: 13,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              <Icon size={14} />
              {t === "income" ? "Income" : "Expense"}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── Amount ──────────────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <DollarSign size={13} color="#A0A0A0" />
            <label style={labelStyle}>Amount</label>
          </div>
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: accentColor,
                fontFamily: "Inter",
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: 0.5,
              }}
            >
              KES
            </span>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{
                ...inputStyle,
                paddingLeft: 52,
                fontSize: 18,
                fontWeight: 700,
                color: accentColor,
                border: `1px solid ${accentColor}30`,
                background: `${accentColor}08`,
              }}
            />
          </div>
        </div>

        {/* ── Category grid ───────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <Tag size={13} color="#A0A0A0" />
            <label style={labelStyle}>Category</label>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {cats.map(({ label, icon: CatIcon }) => {
              const active = category === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCategory(label)}
                  style={{
                    background: active
                      ? `${accentColor}15`
                      : "#1A1A1A",
                    border: active
                      ? `1px solid ${accentColor}50`
                      : "1px solid #2A2A2A",
                    borderRadius: 12,
                    padding: "10px 6px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <CatIcon
                    size={16}
                    color={active ? accentColor : "#666"}
                    strokeWidth={1.75}
                  />
                  <span
                    style={{
                      fontFamily: "Inter",
                      fontSize: 10,
                      color: active ? "#FFFFFF" : "#888",
                      fontWeight: active ? 600 : 400,
                      textAlign: "center",
                    }}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Description ─────────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <FileText size={13} color="#A0A0A0" />
            <label style={labelStyle}>Description (optional)</label>
          </div>
          <input
            type="text"
            placeholder={
              isIncome ? "e.g. Monthly salary" : "e.g. Lunch at Java"
            }
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* ── Date ────────────────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <Calendar size={13} color="#A0A0A0" />
            <label style={labelStyle}>Date</label>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={inputStyle}
          />
        </div>

        {/* ── Recurring toggle ────────────────────────────── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#1A1A1A",
            border: recurring
              ? "1px solid rgba(212,175,55,0.3)"
              : "1px solid #2A2A2A",
            borderRadius: 14,
            padding: "13px 14px",
            transition: "border-color 0.2s",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: 10 }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                background: recurring
                  ? "rgba(212,175,55,0.15)"
                  : "rgba(255,255,255,0.04)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <RefreshCw
                size={14}
                color={recurring ? "#D4AF37" : "#555"}
                strokeWidth={1.75}
              />
            </div>
            <div>
              <p
                style={{
                  fontFamily: "Inter",
                  fontSize: 13,
                  color: "#FFFFFF",
                  fontWeight: 500,
                }}
              >
                Recurring monthly
              </p>
              {recurring && (
                <p
                  style={{
                    fontFamily: "Inter",
                    fontSize: 10,
                    color: "#A0A0A0",
                    marginTop: 2,
                  }}
                >
                  Auto-logs on the 1st of every month
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRecurring((r) => !r)}
            aria-pressed={recurring}
            style={{
              width: 42,
              height: 24,
              borderRadius: 999,
              background: recurring
                ? "linear-gradient(135deg, #D4AF37, #A8860C)"
                : "#2A2A2A",
              border: "none",
              position: "relative",
              cursor: "pointer",
              transition: "background 200ms ease",
              flexShrink: 0,
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 3,
                left: recurring ? 21 : 3,
                width: 18,
                height: 18,
                borderRadius: "50%",
                background: "#FFFFFF",
                transition: "left 200ms ease",
                boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
              }}
            />
          </button>
        </div>

        {/* ── Submit ──────────────────────────────────────── */}
        <button
          onClick={submit}
          disabled={isPending}
          style={{
            ...goldButton,
            background: isPending
              ? "#2A2A2A"
              : isIncome
              ? "linear-gradient(135deg, #22C55E, #16A34A)"
              : "linear-gradient(135deg, #D4AF37, #A8860C)",
            color: isPending ? "#555" : "#0A0A0A",
            height: 50,
            borderRadius: 14,
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          {isPending ? (
            "Saving..."
          ) : (
            <>
              {isIncome ? (
                <ArrowDownLeft size={16} />
              ) : (
                <ArrowUpRight size={16} />
              )}
              {isIncome ? "Save Income" : "Save Expense"}
            </>
          )}
        </button>
      </div>
    </BottomSheet>
  );
}