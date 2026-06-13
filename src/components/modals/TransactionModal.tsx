import { useState } from "react";
import { BottomSheet, inputStyle, labelStyle, goldButton, PillRow } from "./BottomSheet";
import { useAddTransaction } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

const INCOME_CATS = ["Salary", "Business", "Freelance", "Side Hustle", "Gift", "Other"];
const EXPENSE_CATS = ["Food", "Transport", "Rent", "Utilities", "Entertainment", "Shopping", "Health", "Other"];

export function TransactionModal({
  open,
  onClose,
  type,
}: {
  open: boolean;
  onClose: () => void;
  type: "income" | "expense";
}) {
  const cats = type === "income" ? INCOME_CATS : EXPENSE_CATS;
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(cats[0]);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const add = useAddTransaction();

  const reset = () => {
    setAmount("");
    setCategory(cats[0]);
    setDescription("");
    setDate(new Date().toISOString().slice(0, 10));
  };

  const submit = async () => {
    const n = Number(amount);
    if (!n || n <= 0) return notify.warning("Enter a valid amount");
    try {
      await add.mutateAsync({
        type,
        amount: n,
        category,
        description: description || undefined,
        date,
      });
      reset();
      onClose();
      notify.success(type === "income" ? "Income added successfully" : "Expense logged");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={type === "income" ? "Add Income" : "Log Expense"}>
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
            placeholder={type === "income" ? "e.g. Monthly salary" : "e.g. Lunch"}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={inputStyle}
          />
        </div>
        <button onClick={submit} disabled={add.isPending} style={goldButton}>
          {add.isPending ? "Saving..." : type === "income" ? "Save Income" : "Save Expense"}
        </button>
      </div>
    </BottomSheet>
  );
}
