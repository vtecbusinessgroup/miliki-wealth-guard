import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Trophy } from "lucide-react";
import { BottomNav } from "./BottomNav";

const PERIODS = [
  { label: "1 yr", years: 1 },
  { label: "3 yrs", years: 3 },
  { label: "5 yrs", years: 5 },
  { label: "10 yrs", years: 10 },
];

const fmt = (n: number) =>
  `KES ${Math.round(n).toLocaleString("en-US")}`;

function compound(pmt: number, annualRate: number, years: number, pv: number) {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return pmt * n + pv;
  const fvAnnuity = pmt * ((Math.pow(1 + r, n) - 1) / r);
  const fvLump = pv * Math.pow(1 + r, n);
  return fvAnnuity + fvLump;
}

function yearsToMillion(pmt: number, annualRate: number, pv: number) {
  if (pmt <= 0 && pv <= 0) return null;
  const target = 1_000_000;
  let months = 0;
  while (months < 1200) {
    const yrs = months / 12;
    if (compound(pmt, annualRate, yrs, pv) >= target) {
      const y = Math.floor(months / 12);
      const m = months % 12;
      return { years: y, months: m };
    }
    months += 1;
  }
  return null;
}

function Header() {
  return (
    <div className="px-5 pt-2">
      <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>
        KARIBU,
      </p>
      <h1 className="font-display text-white" style={{ fontSize: 26, fontWeight: 700, marginTop: 2 }}>
        Wealth Projector
      </h1>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 4 }}>
        See what your money becomes.
      </p>
    </div>
  );
}

export function ProjectorScreen() {
  const [monthly, setMonthly] = useState<string>("5000");
  const [rate, setRate] = useState<string>("12");
  const [years, setYears] = useState<number>(5);
  const [starting, setStarting] = useState<string>("0");

  const [result, setResult] = useState<{
    fv: number;
    totalSaved: number;
    interest: number;
    growthPct: number;
    monthly: number;
    rate: number;
    years: number;
    isDemo: boolean;
  }>(() => {
    const pmt = 5000;
    const r = 12;
    const yr = 5;
    const pv = 0;
    const fv = compound(pmt, r, yr, pv);
    const totalSaved = pmt * yr * 12 + pv;
    const interest = fv - totalSaved;
    return {
      fv,
      totalSaved,
      interest,
      growthPct: (interest / Math.max(totalSaved, 1)) * 100,
      monthly: pmt,
      rate: r,
      years: yr,
      isDemo: true,
    };
  });

  const calculate = () => {
    const pmt = parseFloat(monthly) || 0;
    const r = parseFloat(rate) || 0;
    const pv = parseFloat(starting) || 0;
    const fv = compound(pmt, r, years, pv);
    const totalSaved = pmt * years * 12 + pv;
    const interest = fv - totalSaved;
    setResult({
      fv,
      totalSaved,
      interest,
      growthPct: totalSaved > 0 ? (interest / totalSaved) * 100 : 0,
      monthly: pmt,
      rate: r,
      years,
      isDemo: false,
    });
  };

  // Bar chart heights — scale each year's FV against final
  const barHeights = (() => {
    const finalFv = compound(result.monthly, result.rate, result.years, 0);
    const yrsArr = Array.from({ length: 5 }, (_, i) => {
      const yr = ((i + 1) / 5) * result.years;
      const fv = compound(result.monthly, result.rate, yr, 0);
      return finalFv > 0 ? (fv / finalFv) * 100 : 0;
    });
    return yrsArr;
  })();

  const milestone = yearsToMillion(result.monthly, result.rate, 0);

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "#1A1A1A",
    border: "1px solid rgba(212,175,55,0.2)",
    borderRadius: 12,
    padding: "14px 56px 14px 56px",
    color: "#FFFFFF",
    fontFamily: "Inter",
    fontSize: 14,
    outline: "none",
  };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      <Header />

      {/* Intro card */}
      <div className="px-5" style={{ marginTop: 20 }}>
        <div
          style={{
            background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 20,
            padding: 24,
          }}
        >
          <div className="flex items-center" style={{ gap: 8 }}>
            <Sparkles size={20} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>
              COMPOUND CALCULATOR
            </span>
          </div>
          <h2
            className="font-display text-white"
            style={{ fontSize: 20, fontWeight: 700, marginTop: 8 }}
          >
            How Much Will You Have?
          </h2>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 8 }}>
            Enter your monthly savings, expected return, and timeframe. MILIKI shows you exactly where your wealth is headed.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="px-5 flex flex-col" style={{ marginTop: 16, gap: 16 }}>
        {/* Monthly */}
        <div>
          <label style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>
            Monthly Savings (KES)
          </label>
          <div style={{ position: "relative", marginTop: 6 }}>
            <span
              style={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#D4AF37",
                fontFamily: "Inter",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              KES
            </span>
            <input
              type="number"
              value={monthly}
              onChange={(e) => setMonthly(e.target.value)}
              placeholder="e.g. 5,000"
              style={inputStyle}
              inputMode="numeric"
            />
          </div>
        </div>

        {/* Rate */}
        <div>
          <label style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>
            Expected Annual Return (%)
          </label>
          <div style={{ position: "relative", marginTop: 6 }}>
            <input
              type="number"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="e.g. 12"
              style={{ ...inputStyle, padding: "14px 40px 14px 16px" }}
              inputMode="decimal"
            />
            <span
              style={{
                position: "absolute",
                right: 16,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#A0A0A0",
                fontFamily: "Inter",
                fontSize: 13,
              }}
            >
              %
            </span>
          </div>
        </div>

        {/* Period */}
        <div>
          <label style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>
            Investment Period
          </label>
          <div className="flex" style={{ gap: 8, marginTop: 8 }}>
            {PERIODS.map((p) => {
              const isActive = p.years === years;
              return (
                <button
                  key={p.label}
                  onClick={() => setYears(p.years)}
                  style={{
                    flex: 1,
                    background: isActive ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#1A1A1A",
                    border: isActive ? "1px solid transparent" : "1px solid #2A2A2A",
                    color: isActive ? "#0A0A0A" : "#A0A0A0",
                    borderRadius: 999,
                    padding: "10px 0",
                    fontFamily: "Inter",
                    fontSize: 12,
                    fontWeight: isActive ? 700 : 500,
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Starting */}
        <div>
          <label style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>
            Starting Amount (KES) — Optional
          </label>
          <div style={{ position: "relative", marginTop: 6 }}>
            <span
              style={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#D4AF37",
                fontFamily: "Inter",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              KES
            </span>
            <input
              type="number"
              value={starting}
              onChange={(e) => setStarting(e.target.value)}
              placeholder="e.g. 0"
              style={inputStyle}
              inputMode="numeric"
            />
          </div>
        </div>

        <button
          onClick={calculate}
          style={{
            height: 52,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            color: "#0A0A0A",
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: 15,
            borderRadius: 12,
            width: "100%",
          }}
        >
          Calculate My Wealth
        </button>
      </div>

      {/* Results */}
      <div className="px-5" style={{ marginTop: 16 }}>
        <div
          style={{
            background: "#111111",
            border: "1px solid rgba(212,175,55,0.3)",
            borderRadius: 20,
            padding: 24,
          }}
        >
          <div className="flex items-center justify-between">
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2 }}>
              PROJECTION RESULT
            </span>
            {result.isDemo && (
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
                DEMO
              </span>
            )}
          </div>
          <p
            className="font-display"
            style={{ fontSize: 36, fontWeight: 700, color: "#D4AF37", marginTop: 10, lineHeight: 1.1 }}
          >
            {fmt(result.fv)}
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 8 }}>
            Based on {fmt(result.monthly)}/month at {result.rate}% annual return over {result.years} years.
          </p>

          <div className="grid grid-cols-3" style={{ gap: 8, marginTop: 16 }}>
            {[
              { label: "TOTAL SAVED", value: fmt(result.totalSaved) },
              { label: "INTEREST EARNED", value: fmt(result.interest) },
              { label: "GROWTH", value: `${Math.round(result.growthPct)}%` },
            ].map((p) => (
              <div key={p.label}>
                <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>
                  {p.label}
                </p>
                <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: "#FFFFFF", marginTop: 4 }}>
                  {p.value}
                </p>
              </div>
            ))}
          </div>

          <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "20px 0 16px" }} />

          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 12 }}>
            Year-by-Year Growth
          </p>
          <div className="flex items-end" style={{ height: 80, gap: 10 }}>
            {barHeights.map((h, i) => (
              <div key={i} className="flex flex-col items-center" style={{ flex: 1, height: "100%" }}>
                <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "flex-end" }}>
                  <div
                    style={{
                      width: "100%",
                      height: `${Math.max(h, 6)}%`,
                      background: "linear-gradient(180deg, #D4AF37, #A8860C)",
                      borderRadius: "4px 4px 0 0",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex" style={{ gap: 10, marginTop: 6 }}>
            {[1, 2, 3, 4, 5].map((y) => (
              <div
                key={y}
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontFamily: "Inter",
                  fontSize: 10,
                  color: "#A0A0A0",
                }}
              >
                Y{y}
              </div>
            ))}
          </div>

          <button
            onClick={() => toast("✦ Feature — Coming in Version 2")}
            style={{
              marginTop: 18,
              width: "100%",
              border: "1px solid #D4AF37",
              color: "#D4AF37",
              fontFamily: "Inter",
              fontWeight: 600,
              fontSize: 13,
              borderRadius: 12,
              padding: "12px 0",
              background: "transparent",
            }}
          >
            Save This Projection
          </button>
        </div>
      </div>

      {/* Milestone */}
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
            <Trophy size={16} color="#22C55E" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#22C55E", letterSpacing: 2 }}>
              WEALTH MILESTONE
            </span>
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", lineHeight: 1.6, marginTop: 10 }}>
            {milestone
              ? `At this rate, you could reach your first KES 1,000,000 in approximately ${milestone.years} years and ${milestone.months} months.`
              : "Add a monthly contribution to see when you'll reach your first KES 1,000,000."}
          </p>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 8 }}>
            Small consistent actions today create extraordinary results tomorrow.
          </p>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
