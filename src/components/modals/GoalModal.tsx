import { useState } from "react";
import { BottomSheet, inputStyle, labelStyle, goldButton, PillRow } from "./BottomSheet";
import { useAddGoal } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";

const CATS = ["Savings", "Emergency", "Investment", "Travel", "Education", "Custom"];

export function GoalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATS[0]);
  const [target, setTarget] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [starting, setStarting] = useState("");
  const add = useAddGoal();

  const submit = async () => {
    if (!name.trim()) return notify.warning("Enter a goal name");
    const t = Number(target);
    if (!t || t <= 0) return notify.warning("Enter a valid target amount");
    try {
      await add.mutateAsync({
        name: name.trim(),
        category,
        target_amount: t,
        target_date: targetDate || null,
        saved_amount: Number(starting) || 0,
      });
      onClose();
      setName("");
      setTarget("");
      setTargetDate("");
      setStarting("");
      notify.success(`Goal created! Start saving toward ${name.trim()}`);
    } catch (e: any) {
      notify.warning(e.message ?? "Could not save");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Create New Goal">
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <label style={labelStyle}>Goal Name</label>
          <input
            type="text"
            placeholder="e.g. Emergency Fund"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Category</label>
          <PillRow options={CATS} value={category} onChange={setCategory} />
        </div>
        <div>
          <label style={labelStyle}>Target Amount (KES)</label>
          <input
            type="number"
            placeholder="0.00"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Target Date (optional)</label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Starting Amount (KES, optional)</label>
          <input
            type="number"
            placeholder="0"
            value={starting}
            onChange={(e) => setStarting(e.target.value)}
            style={inputStyle}
          />
        </div>
        <button onClick={submit} disabled={add.isPending} style={goldButton}>
          {add.isPending ? "Saving..." : "Create Goal"}
        </button>
      </div>
    </BottomSheet>
  );
}
