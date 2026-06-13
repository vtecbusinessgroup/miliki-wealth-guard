import { useState } from "react";
import { Plus, Target, CalendarDays } from "lucide-react";
import { BottomNav } from "./BottomNav";
import { useGoals } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { GoalModal } from "./modals/GoalModal";

const CATEGORIES = ["All", "Savings", "Emergency", "Investment", "Travel", "Custom"];
const fmt = (n: number) => `KES ${Math.round(n).toLocaleString("en-US")}`;

export function GoalsScreen() {
  useRequireAuth();
  const [category, setCategory] = useState("All");
  const [modal, setModal] = useState(false);
  const { data: goals = [] } = useGoals();

  const active = goals.filter((g) => g.status === "active").length;
  const completed = goals.filter((g) => g.status === "completed").length;
  const totalSaved = goals.reduce((s, g) => s + Number(g.saved_amount), 0);
  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
  const overallPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const filtered = category === "All" ? goals : goals.filter((g) => g.category === category);

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in" style={{ paddingTop: 20 }}>
      <div className="flex items-center justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>KARIBU,</p>
          <h1 className="font-display text-white" style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>My Goals</h1>
        </div>
        <button
          onClick={() => setModal(true)}
          className="flex items-center justify-center"
          style={{ width: 40, height: 40, borderRadius: "50%", background: "linear-gradient(135deg, #D4AF37, #A8860C)" }}
          aria-label="Add Goal"
        >
          <Plus size={20} color="#000000" strokeWidth={2.25} />
        </button>
      </div>

      <div className="px-5" style={{ marginTop: 20 }}>
        <div style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 20, padding: 24 }}>
          <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3 }}>GOALS OVERVIEW</p>
          <div className="grid grid-cols-3" style={{ gap: 8, marginTop: 14 }}>
            {[
              { label: "ACTIVE", value: String(active) },
              { label: "COMPLETED", value: String(completed) },
              { label: "TOTAL SAVED", value: fmt(totalSaved) },
            ].map((p) => (
              <div key={p.label}>
                <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>{p.label}</p>
                <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#FFFFFF", marginTop: 4 }}>{p.value}</p>
              </div>
            ))}
          </div>
          <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "16px 0" }} />
          <div className="flex items-center justify-between">
            <span style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>Overall Progress</span>
            <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>{overallPct}%</span>
          </div>
          <div style={{ height: 6, background: "#2A2A2A", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
            <div style={{ width: `${overallPct}%`, height: "100%", background: "#D4AF37" }} />
          </div>
        </div>
      </div>

      <div className="flex overflow-x-auto px-5" style={{ gap: 8, margin: "16px 0", scrollbarWidth: "none" }}>
        {CATEGORIES.map((c) => {
          const isActive = c === category;
          return (
            <button
              key={c}
              onClick={() => setCategory(c)}
              style={{
                flex: "0 0 auto",
                background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#1A1A1A",
                border: isActive ? "1px solid transparent" : "1px solid #2A2A2A",
                color: isActive ? "#0A0A0A" : "#A0A0A0",
                borderRadius: 999, padding: "6px 16px",
                fontFamily: "Inter", fontSize: 12, fontWeight: isActive ? 700 : 500,
              }}
            >
              {c}
            </button>
          );
        })}
      </div>

      <div className="px-5 flex flex-col" style={{ gap: 12 }}>
        {filtered.map((g) => {
          const pct = g.target_amount > 0 ? Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100) : 0;
          const remaining = Math.max(0, Number(g.target_amount) - Number(g.saved_amount));
          return (
            <div key={g.id} style={{ background: "#1A1A1A", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 16, padding: 20 }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center" style={{ gap: 8 }}>
                  <Target size={18} color="#D4AF37" />
                  <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#FFFFFF" }}>{g.name}</span>
                </div>
                <span style={{ background: "rgba(34,197,94,0.15)", color: "#22C55E", fontFamily: "Inter", fontSize: 10, borderRadius: 999, padding: "3px 10px" }}>
                  {g.status.toUpperCase()}
                </span>
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 12 }}>Target · {fmt(Number(g.target_amount))}</p>
              <p className="font-display" style={{ fontSize: 22, fontWeight: 700, color: "#D4AF37", marginTop: 4 }}>{fmt(Number(g.saved_amount))}</p>
              <div style={{ height: 8, background: "#2A2A2A", borderRadius: 999, marginTop: 12, overflow: "hidden" }}>
                <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: "#D4AF37" }} />
              </div>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 8 }}>{pct}% complete · {fmt(remaining)} remaining</p>
              {g.target_date && (
                <div className="flex items-center" style={{ gap: 4, marginTop: 14 }}>
                  <CalendarDays size={12} color="#555555" />
                  <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>Target: {g.target_date}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {goals.length === 0 && (
        <div className="px-5" style={{ marginTop: 16 }}>
          <div
            className="flex flex-col items-center text-center"
            style={{ background: "#111111", border: "1px dashed rgba(212,175,55,0.2)", borderRadius: 16, padding: 24 }}
          >
            <Target size={32} color="#D4AF37" style={{ opacity: 0.3 }} strokeWidth={1.5} />
            <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 8 }}>Create your first goal</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 4, lineHeight: 1.5 }}>
              Track your savings progress toward anything that matters to you.
            </p>
            <button
              onClick={() => setModal(true)}
              className="miliki-glow-pulse miliki-press"
              style={{
                marginTop: 16, width: "100%",
                background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 14,
                borderRadius: 12, padding: "12px 0",
              }}
            >
              Add New Goal
            </button>
          </div>
        </div>
      )}

      <GoalModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}
