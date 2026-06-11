import { useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Target,
  Monitor,
  CalendarDays,
} from "lucide-react";
import { BottomNav } from "./BottomNav";

const CATEGORIES = ["All", "Savings", "Emergency", "Investment", "Travel", "Custom"];

type Goal = {
  id: string;
  title: string;
  icon: typeof Target;
  target: number;
  saved: number;
  targetDate: string;
};

const DEMO_GOALS: Goal[] = [
  {
    id: "1",
    title: "Emergency Fund",
    icon: Target,
    target: 50000,
    saved: 12500,
    targetDate: "Dec 2025",
  },
  {
    id: "2",
    title: "Laptop Upgrade",
    icon: Monitor,
    target: 120000,
    saved: 8000,
    targetDate: "Jun 2026",
  },
];

const fmt = (n: number) => `KES ${n.toLocaleString("en-US")}`;

function Header() {
  return (
    <div className="flex items-center justify-between px-5 pt-2">
      <div>
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>
          KARIBU,
        </p>
        <h1 className="font-display text-white" style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>
          My Goals
        </h1>
      </div>
      <button
        onClick={() => toast("✦ Add Goal — Coming in Version 2")}
        className="flex items-center justify-center"
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
        }}
        aria-label="Add Goal"
      >
        <Plus size={20} color="#000000" strokeWidth={2.25} />
      </button>
    </div>
  );
}

function SummaryCard() {
  const pillars = [
    { label: "ACTIVE", value: "0" },
    { label: "COMPLETED", value: "0" },
    { label: "TOTAL SAVED", value: "KES 0" },
  ];
  return (
    <div className="px-5" style={{ marginTop: 20 }}>
      <div
        style={{
          background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 20,
          padding: 24,
        }}
      >
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3 }}>
          GOALS OVERVIEW
        </p>
        <div className="grid grid-cols-3" style={{ gap: 8, marginTop: 14 }}>
          {pillars.map((p) => (
            <div key={p.label}>
              <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>
                {p.label}
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 16, fontWeight: 700, color: "#FFFFFF", marginTop: 4 }}>
                {p.value}
              </p>
            </div>
          ))}
        </div>
        <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "16px 0" }} />
        <div className="flex items-center justify-between">
          <span style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>Overall Progress</span>
          <span style={{ fontFamily: "Inter", fontSize: 12, fontWeight: 700, color: "#D4AF37" }}>0%</span>
        </div>
        <div
          style={{
            height: 6,
            background: "#2A2A2A",
            borderRadius: 999,
            marginTop: 8,
            overflow: "hidden",
          }}
        >
          <div style={{ width: "0%", height: "100%", background: "#D4AF37" }} />
        </div>
      </div>
    </div>
  );
}

function CategoryFilter({
  active,
  onChange,
}: {
  active: string;
  onChange: (c: string) => void;
}) {
  return (
    <div
      className="flex overflow-x-auto px-5"
      style={{ gap: 8, margin: "16px 0", scrollbarWidth: "none" }}
    >
      {CATEGORIES.map((c) => {
        const isActive = c === active;
        return (
          <button
            key={c}
            onClick={() => onChange(c)}
            style={{
              flex: "0 0 auto",
              background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#1A1A1A",
              border: isActive ? "1px solid transparent" : "1px solid #2A2A2A",
              color: isActive ? "#0A0A0A" : "#A0A0A0",
              borderRadius: 999,
              padding: "6px 16px",
              fontFamily: "Inter",
              fontSize: 12,
              fontWeight: isActive ? 700 : 500,
            }}
          >
            {c}
          </button>
        );
      })}
    </div>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const Icon = goal.icon;
  const pct = Math.round((goal.saved / goal.target) * 100);
  const remaining = goal.target - goal.saved;
  return (
    <div
      style={{
        background: "#1A1A1A",
        border: "1px solid rgba(212,175,55,0.15)",
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center" style={{ gap: 8 }}>
          <Icon size={18} color="#D4AF37" />
          <span style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: "#FFFFFF" }}>
            {goal.title}
          </span>
        </div>
        <span
          style={{
            background: "rgba(34,197,94,0.15)",
            color: "#22C55E",
            fontFamily: "Inter",
            fontSize: 10,
            borderRadius: 999,
            padding: "3px 10px",
          }}
        >
          ACTIVE
        </span>
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 12 }}>
        Target · {fmt(goal.target)}
      </p>
      <p
        className="font-display"
        style={{ fontSize: 22, fontWeight: 700, color: "#D4AF37", marginTop: 4 }}
      >
        {fmt(goal.saved)}
      </p>
      <div
        style={{
          height: 8,
          background: "#2A2A2A",
          borderRadius: 999,
          marginTop: 12,
          overflow: "hidden",
        }}
      >
        <div style={{ width: `${pct}%`, height: "100%", background: "#D4AF37" }} />
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 8 }}>
        {pct}% complete · {fmt(remaining)} remaining
      </p>
      <div className="flex items-center justify-between" style={{ marginTop: 14 }}>
        <div className="flex items-center" style={{ gap: 4 }}>
          <CalendarDays size={12} color="#555555" />
          <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>
            Target: {goal.targetDate}
          </span>
        </div>
        <button
          onClick={() => toast("✦ Feature — Coming in Version 2")}
          style={{
            border: "1px solid #D4AF37",
            color: "#D4AF37",
            fontFamily: "Inter",
            fontSize: 11,
            fontWeight: 600,
            borderRadius: 8,
            padding: "4px 12px",
            background: "transparent",
          }}
        >
          Add Funds
        </button>
      </div>
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 9,
          color: "#333333",
          letterSpacing: 2,
          marginTop: 12,
        }}
      >
        DEMO DATA
      </p>
    </div>
  );
}

export function GoalsScreen() {
  const [category, setCategory] = useState("All");

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      <Header />
      <SummaryCard />
      <CategoryFilter active={category} onChange={setCategory} />

      <div className="px-5 flex flex-col" style={{ gap: 12 }}>
        {DEMO_GOALS.map((g) => (
          <GoalCard key={g.id} goal={g} />
        ))}
      </div>

      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          className="flex flex-col items-center text-center"
          style={{
            background: "#111111",
            border: "1px dashed rgba(212,175,55,0.2)",
            borderRadius: 16,
            padding: 24,
          }}
        >
          <Target size={32} color="#D4AF37" style={{ opacity: 0.3 }} strokeWidth={1.5} />
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 8 }}>
            Create your first goal
          </p>
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 12,
              color: "#555555",
              marginTop: 4,
              lineHeight: 1.5,
            }}
          >
            Track your savings progress toward anything that matters to you.
          </p>
          <button
            onClick={() => toast("✦ Add New Goal — Coming in Version 2")}
            className="miliki-glow-pulse miliki-press"
            style={{
              marginTop: 16,
              width: "100%",
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              color: "#0A0A0A",
              fontFamily: "Inter",
              fontWeight: 700,
              fontSize: 14,
              borderRadius: 12,
              padding: "12px 0",
            }}
          >
            Add New Goal
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
