import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, RefreshCw } from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton, PillRow } from "./BottomSheet";
import { useAddTransaction, useAddRecurring } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

const INCOME_CATS = ["Salary", "Business", "Freelance", "Side Hustle", "Gift", "Other"];
const EXPENSE_CATS = ["Food", "Transport", "Rent", "Utilities", "Entertainment", "Shopping", "Health", "Other"];

type Tab = "income" | "expense";

export function RecordTransactionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("income");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(INCOME_CATS[0]);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring] = useState(false);

  const add = useAddTransaction();
  const addRec = useAddRecurring();

  const cats = tab === "income" ? INCOME_CATS : EXPENSE_CATS;

  const switchTab = (t: Tab) => {
    setTab(t);
    setCategory(t === "income" ? INCOME_CATS[0] : EXPENSE_CATS[0]);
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
      notify.success(tab === "income" ? "Income recorded successfully" : "Expense recorded successfully");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save");
    }
  };

  const TabBtn = ({ value, Icon, label }: { value: Tab; Icon: any; label: string }) => {
    const active = tab === value;
    return (
      <button
        type="button"
        onClick={() => switchTab(value)}
        style={{
          flex: 1,
          height: 42,
          borderRadius: 999,
          background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent",
          border: active ? "1px solid transparent" : "1px solid rgba(212,175,55,0.4)",
          color: active ? "#0A0A0A" : "#D4AF37",
          fontFamily: "Inter",
          fontSize: 13,
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          cursor: "pointer",
        }}
      >
        <Icon size={14} />
        {label}
      </button>
    );
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Record Transaction">
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <TabBtn value="income" Icon={ArrowDownLeft} label="Income" />
        <TabBtn value="expense" Icon={ArrowUpRight} label="Expense" />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <label style={labelStyle}>Amount</label>
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#D4AF37",
                fontFamily: "Inter",
                fontSize: 13,
                fontWeight: 700,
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
              style={{ ...inputStyle, paddingLeft: 52 }}
            />
          </div>
        </div>

        <div>
          <label style={labelStyle}>Category</label>
          <PillRow options={cats} value={category} onChange={setCategory} />
        </div>

        <div>
          <label style={labelStyle}>Description (optional)</label>
          <input
            type="text"
            placeholder="e.g. Monthly salary"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
        </div>

        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "#1A1A1A",
              border: "1px solid #2A2A2A",
              borderRadius: 12,
              padding: "12px 14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <RefreshCw size={16} color="#D4AF37" />
              <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF" }}>
                Make this recurring monthly
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRecurring((r) => !r)}
              aria-pressed={recurring}
              style={{
                width: 40,
                height: 22,
                borderRadius: 999,
                background: recurring ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#2A2A2A",
                border: "none",
                position: "relative",
                cursor: "pointer",
                transition: "background 200ms ease",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 2,
                  left: recurring ? 20 : 2,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "#FFFFFF",
                  transition: "left 200ms ease",
                }}
              />
            </button>
          </div>
          {recurring && (
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 6 }}>
              This transaction will auto-log on the 1st of every month
            </p>
          )}
        </div>

        <button onClick={submit} disabled={add.isPending || addRec.isPending} style={goldButton}>
          {add.isPending || addRec.isPending
            ? "Saving..."
            : tab === "income"
            ? "Save Income"
            : "Save Expense"}
        </button>
      </div>
    </BottomSheet>
  );
}
