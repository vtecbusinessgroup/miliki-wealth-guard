import { useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  ArrowUpRight,
  Clock,
  Wallet,
  Building2,
  Landmark,
  PieChart,
  Sparkles,
} from "lucide-react";
import { BottomNav } from "./BottomNav";

function formatKES(n: number) {
  return "KES " + n.toLocaleString("en-KE");
}

export function PortfolioScreen() {
  const handleAction = () => toast("✦ Feature — Coming in Version 2");

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      {/* HEADER */}
      <div className="flex items-start justify-between px-5 pt-2">
        <div>
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 11,
              color: "#A0A0A0",
              letterSpacing: 2,
            }}
          >
            KARIBU,
          </p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 26,
              color: "#FFFFFF",
              fontWeight: 700,
              marginTop: 4,
            }}
          >
            My Portfolio
          </h1>
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              color: "#A0A0A0",
              marginTop: 4,
            }}
          >
            Track everything you own.
          </p>
        </div>
        <button
          onClick={() => toast("✦ Add Asset — Coming in Version 2")}
          style={{
            width: 40,
            height: 40,
            borderRadius: 999,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
            cursor: "pointer",
            marginTop: 8,
          }}
        >
          <Plus size={20} color="#0A0A0A" strokeWidth={2.5} />
        </button>
      </div>

      {/* PORTFOLIO SUMMARY CARD */}
      <div
        className="mx-5 mt-6"
        style={{
          background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 20,
          padding: 24,
        }}
      >
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 10,
            color: "#A0A0A0",
            letterSpacing: 3,
            fontWeight: 500,
          }}
        >
          TOTAL PORTFOLIO VALUE
        </p>
        <p
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 38,
            color: "#D4AF37",
            fontWeight: 700,
            marginTop: 8,
          }}
        >
          KES 0
        </p>

        <div className="flex items-center gap-3 mt-2">
          <div className="flex items-center gap-1">
            <ArrowUpRight size={12} color="#22C55E" strokeWidth={2} />
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 11,
                color: "#22C55E",
                fontWeight: 500,
              }}
            >
              +0.0% overall
            </span>
          </div>
          <span style={{ color: "#333333" }}>|</span>
          <div className="flex items-center gap-1">
            <Clock size={12} color="#555555" strokeWidth={2} />
            <span
              style={{
                fontFamily: "var(--font-sans)",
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
            margin: "16px 0",
          }}
        />

        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "SAVINGS", value: "KES 0" },
            { label: "STOCKS", value: "KES 0" },
            { label: "SACCO", value: "KES 0" },
            { label: "OTHER", value: "KES 0" },
          ].map((p) => (
            <div key={p.label} className="text-center">
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 9,
                  color: "#A0A0A0",
                  letterSpacing: 2,
                  fontWeight: 500,
                }}
              >
                {p.label}
              </p>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  marginTop: 4,
                }}
              >
                {p.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ASSET ALLOCATION SECTION */}
      <div className="px-5 mt-6">
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            color: "#A0A0A0",
            letterSpacing: 1,
            marginBottom: 12,
          }}
        >
          Asset Allocation
        </p>
        <div
          style={{
            background: "#111111",
            border: "1px dashed rgba(212,175,55,0.2)",
            borderRadius: 16,
            padding: 32,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <PieChart size={40} color="#D4AF37" opacity={0.3} strokeWidth={1.5} className="miliki-slow-spin" />
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              color: "#FFFFFF",
              marginTop: 12,
            }}
          >
            No assets tracked yet.
          </p>
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              color: "#555555",
              marginTop: 6,
              maxWidth: 260,
              lineHeight: 1.6,
            }}
          >
            Add your savings accounts, stocks, Sacco contributions, or T-Bills to see your allocation breakdown.
          </p>
        </div>
      </div>

      {/* DEMO ASSET CARDS */}
      <div className="px-5 mt-6">
        <div className="flex items-center justify-between">
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              color: "#A0A0A0",
            }}
          >
            Your Assets
          </p>
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 10,
              color: "#333333",
            }}
          >
            DEMO DATA
          </p>
        </div>

        <div className="flex flex-col gap-3 mt-3">
          <DemoAssetCard
            icon={Wallet}
            title="M-Pesa Savings"
            value={15000}
            type="SAVINGS · Manual"
            change="+2.1% this month"
            updated="Today"
          />
          <DemoAssetCard
            icon={Building2}
            title="Kenyatta Uni Sacco"
            value={8500}
            type="SACCO · Manual"
            change="+1.2% this month"
            updated="3 days ago"
          />
          <DemoAssetCard
            icon={Landmark}
            title="CBK T-Bills"
            value={50000}
            type="T-BILLS · Manual"
            change="+9.8% annual"
            updated="1 week ago"
          />
        </div>
      </div>

      {/* DISCOVER INVESTMENTS */}
      <div
        className="mx-5 mt-6"
        style={{
          background: "linear-gradient(135deg, #0A0F1A, #0A0A0A)",
          border: "1px solid rgba(212,175,55,0.25)",
          borderRadius: 20,
          padding: 24,
        }}
      >
        <div className="flex items-center gap-2">
          <Sparkles size={16} color="#D4AF37" strokeWidth={2} />
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 10,
              color: "#A0A0A0",
              letterSpacing: 2,
              fontWeight: 500,
            }}
          >
            INVEST & GROW
          </p>
        </div>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 20,
            color: "#FFFFFF",
            fontWeight: 700,
            marginTop: 8,
          }}
        >
          Ready to Put Your Money to Work?
        </h2>
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            color: "#A0A0A0",
            lineHeight: 1.6,
            marginTop: 8,
          }}
        >
          MILIKI is partnering with licensed fund managers to help you invest directly from the app. Your goals. Your returns. Zero complexity.
        </p>

        <div className="flex gap-3 mt-4">
          <div
            style={{
              background: "#1A1A1A",
              borderRadius: 12,
              padding: 16,
              flex: 1,
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 9,
                color: "#D4AF37",
                border: "1px solid #D4AF37",
                borderRadius: 999,
                padding: "2px 8px",
                fontWeight: 600,
                letterSpacing: 1,
              }}
            >
              COMING SOON
            </span>
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "#FFFFFF",
                fontWeight: 700,
                marginTop: 8,
              }}
            >
              Etica Capital
            </p>
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 11,
                color: "#A0A0A0",
                marginTop: 2,
              }}
            >
              Money Market Fund
            </p>
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                color: "#22C55E",
                fontWeight: 700,
                marginTop: 4,
              }}
            >
              ~10-12% p.a.
            </p>
          </div>

          <div
            style={{
              background: "#1A1A1A",
              borderRadius: 12,
              padding: 16,
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <Plus size={24} color="#D4AF37" opacity={0.4} strokeWidth={2} />
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                color: "#555555",
                marginTop: 8,
              }}
            >
              More Partners
            </p>
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 11,
                color: "#333333",
                marginTop: 2,
              }}
            >
              Coming Soon
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            toast("Waitlist — Coming Soon. We will notify you when investing goes live.")
          }
          style={{
            width: "100%",
            height: 48,
            border: "1px solid #D4AF37",
            borderRadius: 12,
            background: "transparent",
            color: "#D4AF37",
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            marginTop: 16,
          }}
        >
          Join the Waitlist
        </button>
      </div>

      {/* BOTTOM DISCLAIMER */}
      <div className="px-5 mt-6" style={{ paddingBottom: 80 }}>
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 10,
            color: "#333333",
            lineHeight: 1.5,
            textAlign: "center",
          }}
        >
          MILIKI is a financial tracking tool, not a fund manager. All investment products are provided by CMA-licensed partners.
        </p>
      </div>

      <BottomNav />
    </div>
  );
}

function DemoAssetCard({
  icon: Icon,
  title,
  value,
  type,
  change,
  updated,
}: {
  icon: typeof Wallet;
  title: string;
  value: number;
  type: string;
  change: string;
  updated: string;
}) {
  return (
    <div
      style={{
        background: "#1A1A1A",
        border: "1px solid rgba(212,175,55,0.15)",
        borderRadius: 16,
        padding: 20,
        width: "100%",
      }}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Icon size={18} color="#D4AF37" strokeWidth={2} />
          <span
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              color: "#FFFFFF",
              fontWeight: 700,
            }}
          >
            {title}
          </span>
        </div>
        <span
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 14,
            color: "#D4AF37",
            fontWeight: 700,
          }}
        >
          {formatKES(value)}
        </span>
      </div>

      <div className="flex items-center justify-between mt-1">
        <span
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 11,
            color: "#555555",
          }}
        >
          {type}
        </span>
        <span
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 11,
            color: "#22C55E",
          }}
        >
          {change}
        </span>
      </div>

      <div
        style={{
          height: 1,
          background: "rgba(255,255,255,0.05)",
          margin: "12px 0",
        }}
      />

      <div className="flex items-center justify-between">
        <span
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 11,
            color: "#555555",
          }}
        >
          Last updated: {updated}
        </span>
        <span
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 11,
            color: "#D4AF37",
            cursor: "pointer",
          }}
          onClick={() => toast("✦ Edit Asset — Coming in Version 2")}
        >
          Edit
        </span>
      </div>

      <p
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: 9,
          color: "#333333",
          marginTop: 10,
        }}
      >
        DEMO DATA
      </p>
    </div>
  );
}
