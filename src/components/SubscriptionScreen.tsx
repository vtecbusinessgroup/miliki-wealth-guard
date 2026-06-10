import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft,
  Crown,
  Check,
  X,
  Star,
  Shield,
  Lock,
  RefreshCw,
} from "lucide-react";

type Billing = "monthly" | "annually";

function Header() {
  const navigate = useNavigate();
  return (
    <div
      className="flex items-center"
      style={{
        padding: "16px 20px",
        position: "relative",
        borderBottom: "1px solid rgba(212,175,55,0.1)",
      }}
    >
      <button
        onClick={() => navigate({ to: "/profile" })}
        style={{ background: "transparent", padding: 0, display: "flex", alignItems: "center" }}
        aria-label="Back"
      >
        <ChevronLeft size={20} color="#D4AF37" />
      </button>
      <h1
        className="font-display text-white"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 22,
          fontWeight: 700,
          pointerEvents: "none",
        }}
      >
        Choose Your Plan
      </h1>
    </div>
  );
}

function Hero() {
  return (
    <div
      style={{
        background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)",
        borderBottom: "1px solid rgba(212,175,55,0.15)",
        padding: "24px 20px",
      }}
      className="flex flex-col items-center text-center"
    >
      <Crown size={32} color="#D4AF37" />
      <h2
        className="font-display text-white"
        style={{ fontSize: 24, fontWeight: 700, marginTop: 12 }}
      >
        Own Your Wealth. Fully.
      </h2>
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 13,
          color: "#A0A0A0",
          maxWidth: 280,
          marginTop: 8,
          lineHeight: 1.6,
        }}
      >
        Upgrade your MILIKI plan and unlock the tools that serious wealth builders use.
      </p>
      <div
        style={{
          background: "rgba(212,175,55,0.1)",
          border: "1px solid rgba(212,175,55,0.3)",
          borderRadius: 999,
          padding: "6px 16px",
          marginTop: 16,
          fontFamily: "Inter",
          fontSize: 12,
          color: "#D4AF37",
        }}
      >
        Current Plan: Starter
      </div>
    </div>
  );
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const pill = (label: string, key: Billing) => {
    const active = value === key;
    return (
      <button
        onClick={() => onChange(key)}
        style={{
          padding: "8px 20px",
          borderRadius: 999,
          fontFamily: "Inter",
          fontSize: 13,
          fontWeight: active ? 700 : 500,
          color: active ? "#000000" : "#A0A0A0",
          background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent",
          border: "none",
        }}
      >
        {label}
      </button>
    );
  };
  return (
    <div className="flex flex-col items-center" style={{ marginTop: 20 }}>
      <div
        className="flex"
        style={{
          background: "#1A1A1A",
          borderRadius: 999,
          padding: 4,
          overflow: "hidden",
        }}
      >
        {pill("Monthly", "monthly")}
        {pill("Annually", "annually")}
      </div>
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 11,
          color: "#22C55E",
          marginTop: 8,
        }}
      >
        Save 20% with annual billing
      </p>
    </div>
  );
}

function Feature({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className="flex items-center" style={{ gap: 12, marginBottom: 10 }}>
      {ok ? <Check size={14} color="#22C55E" /> : <X size={14} color="#333333" />}
      <span
        style={{
          fontFamily: "Inter",
          fontSize: 13,
          color: ok ? "#FFFFFF" : "#555555",
        }}
      >
        {text}
      </span>
    </div>
  );
}

function StarterCard() {
  return (
    <div
      style={{
        background: "#111111",
        border: "1px solid #2A2A2A",
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
      }}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>
          Starter
        </h3>
        <span
          style={{
            background: "rgba(212,175,55,0.1)",
            border: "0.5px solid #D4AF37",
            color: "#D4AF37",
            fontFamily: "Inter",
            fontSize: 10,
            borderRadius: 999,
            padding: "3px 10px",
          }}
        >
          CURRENT PLAN
        </span>
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display text-white" style={{ fontSize: 32, fontWeight: 700 }}>
          Free
        </span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 8 }}>
          Forever
        </span>
      </div>
      <div style={{ height: 1, background: "#1A1A1A", margin: "16px 0" }} />
      <Feature ok text="2 active savings goals" />
      <Feature ok text="Basic wealth projector" />
      <Feature ok text="20 transactions per month" />
      <Feature ok text="Financial health score (view only)" />
      <Feature ok text="1 wealth tip per day" />
      <Feature ok text="MILIKI Rank: up to Wealth Builder" />
      <Feature ok={false} text="Unlimited goals" />
      <Feature ok={false} text="Portfolio tracker" />
      <Feature ok={false} text="Goal investing via Etica MMF" />
      <Feature ok={false} text="Financial reports" />
      <Feature ok={false} text="AI financial insights" />
      <button
        disabled
        style={{
          width: "100%",
          height: 48,
          background: "#1A1A1A",
          border: "1px solid #2A2A2A",
          color: "#555555",
          fontFamily: "Inter",
          fontSize: 13,
          fontWeight: 700,
          borderRadius: 12,
          cursor: "default",
          marginTop: 8,
        }}
      >
        Current Plan
      </button>
    </div>
  );
}

function PremiumCard({ billing }: { billing: Billing }) {
  return (
    <div
      style={{
        background: "#111111",
        border: "2px solid #D4AF37",
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -12,
          left: "50%",
          transform: "translateX(-50%)",
          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
          color: "#000000",
          fontFamily: "Inter",
          fontSize: 10,
          fontWeight: 700,
          borderRadius: 999,
          padding: "4px 16px",
          letterSpacing: 1,
        }}
      >
        MOST POPULAR
      </div>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>
          Premium
        </h3>
        <Star size={16} color="#D4AF37" />
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display" style={{ fontSize: 32, fontWeight: 700, color: "#D4AF37" }}>
          KES 250
        </span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>
          /month
        </span>
      </div>
      {billing === "annually" && (
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>
          KES 2,400/year (save KES 600)
        </p>
      )}
      <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "16px 0" }} />
      <Feature ok text="Everything in Starter" />
      <Feature ok text="Unlimited savings goals" />
      <Feature ok text="Unlimited transactions" />
      <Feature ok text="Full portfolio tracker" />
      <Feature ok text="Advanced wealth projector (10-year)" />
      <Feature ok text="Monthly financial health report" />
      <Feature ok text="Goal investing via Etica MMF" />
      <Feature ok text="WhatsApp goal reminders" />
      <Feature ok text="MILIKI Rank: up to Investor" />
      <Feature ok text="Export data to PDF" />
      <button
        onClick={() =>
          toast("M-Pesa payment — Coming Soon. We are setting up secure billing.")
        }
        style={{
          width: "100%",
          height: 52,
          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
          color: "#000000",
          border: "none",
          fontFamily: "Inter",
          fontSize: 14,
          fontWeight: 700,
          borderRadius: 12,
          marginTop: 8,
        }}
      >
        Upgrade to Premium
      </button>
    </div>
  );
}

function ProCard({ billing }: { billing: Billing }) {
  return (
    <div
      style={{
        background: "linear-gradient(135deg, #1A1A0A, #111111)",
        border: "1px solid rgba(212,175,55,0.4)",
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
      }}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display text-white" style={{ fontSize: 20, fontWeight: 700 }}>
          Pro
        </h3>
        <Crown size={18} color="#D4AF37" />
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span className="font-display text-white" style={{ fontSize: 32, fontWeight: 700 }}>
          KES 450
        </span>
        <span style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginLeft: 6 }}>
          /month
        </span>
      </div>
      {billing === "annually" && (
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", marginTop: 4 }}>
          KES 4,320/year (save KES 1,080)
        </p>
      )}
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 11,
          color: "#D4AF37",
          fontStyle: "italic",
          marginTop: 6,
        }}
      >
        For serious wealth builders
      </p>
      <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "16px 0" }} />
      <Feature ok text="Everything in Premium" />
      <Feature ok text="AI-powered financial insights" />
      <Feature ok text="Multi-currency portfolio tracking" />
      <Feature ok text="Priority customer support" />
      <Feature ok text="Early access to new features" />
      <Feature ok text="MILIKI Rank: up to Financial Free" />
      <Feature ok text="Family account (add partner)" />
      <Feature ok text="Annual financial review report" />
      <Feature ok text="1 free IMA course per quarter" />
      <button
        onClick={() => toast("M-Pesa payment — Coming Soon.")}
        style={{
          width: "100%",
          height: 52,
          background: "transparent",
          border: "2px solid #D4AF37",
          color: "#D4AF37",
          fontFamily: "Inter",
          fontSize: 14,
          fontWeight: 700,
          borderRadius: 12,
          marginTop: 8,
        }}
      >
        Upgrade to Pro
      </button>
    </div>
  );
}

function TrustSection() {
  const pillars = [
    { Icon: Shield, label: "Secure" },
    { Icon: Lock, label: "Private" },
    { Icon: RefreshCw, label: "Cancel Anytime" },
  ];
  return (
    <div
      className="flex flex-col items-center text-center"
      style={{ marginTop: 8, paddingBottom: 40, padding: "0 20px 40px" }}
    >
      <div className="flex items-center justify-center" style={{ gap: 24 }}>
        {pillars.map((p) => (
          <div key={p.label} className="flex items-center" style={{ gap: 6 }}>
            <p.Icon size={16} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
              {p.label}
            </span>
          </div>
        ))}
      </div>
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 11,
          color: "#333333",
          lineHeight: 1.5,
          marginTop: 12,
          maxWidth: 280,
        }}
      >
        Payments processed securely via M-Pesa. Cancel your subscription at any time.
      </p>
    </div>
  );
}

export function SubscriptionScreen() {
  const [billing, setBilling] = useState<Billing>("monthly");
  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background animate-fade-in">
      <Header />
      <Hero />
      <BillingToggle value={billing} onChange={setBilling} />
      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard />
        <PremiumCard billing={billing} />
        <ProCard billing={billing} />
      </div>
      <TrustSection />
    </div>
  );
}
