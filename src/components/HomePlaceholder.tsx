import { useEffect, useMemo, useState } from "react";
import { notify } from "../lib/notify";
import {
  Bell,
  ArrowUpRight,
  Clock,
  Plus,
  Minus,
  Target,
  TrendingUp,
  Lightbulb,
  ChevronRight,
  Activity,
} from "lucide-react";
import { BottomNav } from "./BottomNav";

const WEALTH_TIPS = [
  "Saving 10% of every income — no matter the amount — is the first habit that separates wealth builders from everyone else.",
  "Compound interest rewards patience. KES 5,000 saved monthly at 12% annual return becomes over KES 1.2M in 10 years.",
  "Your net worth is not your salary. It is the gap between what you earn and what you keep. MILIKI helps you protect that gap.",
];

const QUICK_ACTIONS = [
  { icon: Plus, label: "Add Income" },
  { icon: Minus, label: "Log Expense" },
  { icon: Target, label: "New Goal" },
  { icon: TrendingUp, label: "Projector" },
];

function useCountUp(target: number, duration = 800) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setV(Math.round(target * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

export function HomePlaceholder(_props: { title?: string }) {
  // Deterministic daily tip to avoid SSR/CSR hydration mismatch
  const tip = useMemo(() => {
    const d = new Date();
    const dayIndex = Math.floor(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) /
        86400000,
    );
    return WEALTH_TIPS[dayIndex % WEALTH_TIPS.length];
  }, []);

  const wealth = useCountUp(0); // placeholder until real value exists
  const handleAction = (label: string) => notify.comingSoon(label);


  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      {/* SECTION 1 — Header */}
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
            style={{ fontSize: 24, fontWeight: 700, marginTop: 2 }}
          >
            Kevin
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Bell size={20} color="#D4AF37" strokeWidth={1.75} />
          <div
            className="flex items-center justify-center text-white"
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #D4AF37, #A8860C)",
              fontFamily: "Inter",
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            K
          </div>
        </div>
      </div>

      {/* SECTION 2 — Total Wealth */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <div
          style={{
            background:
              "linear-gradient(135deg, #1A1A0A 0%, #1A1500 50%, #0A0A0A 100%)",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 20,
            padding: 24,
          }}
        >
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 10,
              letterSpacing: 3,
              color: "#A0A0A0",
            }}
          >
            TOTAL WEALTH
          </p>
          <p
            className="font-display"
            style={{
              fontSize: 38,
              fontWeight: 700,
              color: "#D4AF37",
              marginTop: 6,
              lineHeight: 1.1,
            }}
          >
            KES {wealth.toLocaleString("en-US")}
          </p>
          <div
            className="flex items-center"
            style={{ marginTop: 10, gap: 10 }}
          >
            <div className="flex items-center" style={{ gap: 4 }}>
              <ArrowUpRight size={12} color="#22C55E" />
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 11,
                  color: "#22C55E",
                }}
              >
                +0.0% this month
              </span>
            </div>
            <span style={{ color: "#333", fontSize: 11 }}>|</span>
            <div className="flex items-center" style={{ gap: 4 }}>
              <Clock size={12} color="#555555" />
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 11,
                  color: "#555555",
                }}
              >
                Updated just now
              </span>
            </div>
          </div>
          <div
            style={{
              height: 1,
              background: "rgba(212,175,55,0.15)",
              margin: "12px 0",
            }}
          />
          <div className="grid grid-cols-3" style={{ gap: 8 }}>
            {[
              { label: "SAVINGS", value: "KES 0" },
              { label: "INVESTMENTS", value: "KES 0" },
              { label: "GOALS MET", value: "0 / 0" },
            ].map((p) => (
              <div key={p.label}>
                <p
                  style={{
                    fontFamily: "Inter",
                    fontSize: 9,
                    letterSpacing: 2,
                    color: "#A0A0A0",
                  }}
                >
                  {p.label}
                </p>
                <p
                  style={{
                    fontFamily: "Inter",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#FFFFFF",
                    marginTop: 4,
                  }}
                >
                  {p.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 3 — Quick Actions */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 12,
            letterSpacing: 1,
            color: "#A0A0A0",
            marginBottom: 12,
          }}
        >
          Quick Actions
        </p>
        <div
          className="flex overflow-x-auto"
          style={{ gap: 10, scrollbarWidth: "none" }}
        >
          {QUICK_ACTIONS.map(({ icon: Icon, label }) => (
            <button
              key={label}
              onClick={() => handleAction(label)}
              className="flex flex-col items-center justify-center flex-1"
              style={{
                minWidth: 0,
                background: "#1A1A1A",
                border: "1px solid rgba(212,175,55,0.15)",
                borderRadius: 14,
                padding: 14,
                gap: 8,
              }}
            >
              <Icon size={22} color="#D4AF37" strokeWidth={1.75} />
              <span
                style={{
                  fontFamily: "Inter",
                  fontSize: 11,
                  color: "#FFFFFF",
                }}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 4 — Financial Health */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          className="flex items-center"
          style={{
            background: "#111111",
            border: "1px solid rgba(212,175,55,0.2)",
            borderRadius: 16,
            padding: 20,
          }}
        >
          <div style={{ flex: "0 0 60%" }}>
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
                color: "#D4AF37",
                marginTop: 4,
                lineHeight: 1,
              }}
            >
              —
            </p>
            <p
              style={{
                fontFamily: "Inter",
                fontSize: 12,
                color: "#A0A0A0",
                lineHeight: 1.5,
                maxWidth: 180,
                marginTop: 8,
              }}
            >
              Add your income and expenses to generate your score.
            </p>
          </div>
          <div
            className="flex items-center justify-center"
            style={{ flex: "0 0 40%" }}
          >
            <div style={{ position: "relative", width: 72, height: 72 }}>
              <svg width={72} height={72}>
                <circle
                  cx={36}
                  cy={36}
                  r={33}
                  fill="none"
                  stroke="#D4AF37"
                  strokeOpacity={0.3}
                  strokeWidth={6}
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
                  color: "#FFFFFF",
                }}
              >
                0%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5 — Wealth Tip */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          style={{
            background: "#0A1A0A",
            border: "1px solid rgba(34,197,94,0.2)",
            borderRadius: 16,
            padding: 20,
          }}
        >
          <div className="flex items-center" style={{ gap: 6 }}>
            <Lightbulb size={16} color="#22C55E" />
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 10,
                letterSpacing: 2,
                color: "#22C55E",
              }}
            >
              WEALTH TIP
            </span>
          </div>
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 13,
              color: "#FFFFFF",
              lineHeight: 1.6,
              marginTop: 10,
            }}
          >
            {tip}
          </p>
          <div
            className="flex items-center justify-end"
            style={{ gap: 2, marginTop: 8 }}
          >
            <span
              style={{
                fontFamily: "Inter",
                fontSize: 10,
                color: "rgba(212,175,55,0.7)",
              }}
            >
              Tap for more
            </span>
            <ChevronRight size={12} color="rgba(212,175,55,0.7)" />
          </div>
        </div>
      </div>

      {/* SECTION 6 — Recent Activity */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 12,
            letterSpacing: 1,
            color: "#A0A0A0",
            marginBottom: 12,
          }}
        >
          Recent Activity
        </p>
        <div
          className="flex flex-col items-center justify-center text-center"
          style={{
            background: "#111111",
            border: "1px dashed rgba(212,175,55,0.2)",
            borderRadius: 16,
            padding: 24,
          }}
        >
          <Activity
            size={32}
            color="#D4AF37"
            style={{ opacity: 0.4 }}
            strokeWidth={1.5}
            className="miliki-icon-pulse"
          />
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 13,
              color: "#FFFFFF",
              marginTop: 8,
            }}
          >
            No transactions yet.
          </p>
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 12,
              color: "#A0A0A0",
              marginTop: 4,
            }}
          >
            Start by adding your income or logging an expense.
          </p>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
