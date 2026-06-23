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
  AlertCircle,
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
        style={{
          background: "transparent",
          padding: 0,
          display: "flex",
          alignItems: "center",
          border: "none",
          cursor: "pointer",
        }}
        aria-label="Back to profile"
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
        Upgrade your MILIKI plan and unlock the tools that serious wealth
        builders use.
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

function BillingToggle({
  value,
  onChange,
}: {
  value: Billing;
  onChange: (v: Billing) => void;
}) {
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
          background: active
            ? "linear-gradient(135deg, #D4AF37, #A8860C)"
            : "transparent",
          border: "none",
          cursor: "pointer",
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
          fontWeight: 600,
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
      {ok ? (
        <Check size={14} color="#22C55E" />
      ) : (
        <X size={14} color="#333333" />
      )}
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
        <h3
          className="font-display text-white"
          style={{ fontSize: 20, fontWeight: 700 }}
        >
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
        <span
          className="font-display text-white"
          style={{ fontSize: 32, fontWeight: 700 }}
        >
          Free
        </span>
        <span
          style={{
            fontFamily: "Inter",
            fontSize: 13,
            color: "#A0A0A0",
            marginLeft: 8,
          }}
        >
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

function PremiumCard({
  billing,
  onSelect,
}: {
  billing: Billing;
  onSelect: (price: number) => void;
}) {
  const price = billing === "monthly" ? 99 : 950;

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
        <h3
          className="font-display text-white"
          style={{ fontSize: 20, fontWeight: 700 }}
        >
          Premium
        </h3>
        <Star size={16} color="#D4AF37" />
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span
          className="font-display"
          style={{ fontSize: 32, fontWeight: 700, color: "#D4AF37" }}
        >
          KES 99
        </span>
        <span
          style={{
            fontFamily: "Inter",
            fontSize: 13,
            color: "#A0A0A0",
            marginLeft: 6,
          }}
        >
          /month
        </span>
      </div>
      {billing === "annually" && (
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 11,
            color: "#22C55E",
            marginTop: 4,
          }}
        >
          KES 950/year (save KES 238)
        </p>
      )}
      <div
        style={{
          height: 1,
          background: "rgba(212,175,55,0.15)",
          margin: "16px 0",
        }}
      />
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
        onClick={() => onSelect(price)}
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
          cursor: "pointer",
        }}
      >
        Upgrade to Premium
      </button>
    </div>
  );
}

function ProCard({
  billing,
  onSelect,
}: {
  billing: Billing;
  onSelect: (price: number) => void;
}) {
  const price = billing === "monthly" ? 199 : 1900;

  return (
    <div
      style={{
        background: "#111111",
        border: "2px solid #D4AF37", // UPDATED: Matches Premium yellow border
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
      }}
    >
      <div className="flex items-center justify-between">
        <h3
          className="font-display text-white"
          style={{ fontSize: 20, fontWeight: 700 }}
        >
          Pro
        </h3>
        <Crown size={18} color="#D4AF37" />
      </div>
      <div className="flex items-baseline" style={{ marginTop: 12 }}>
        <span
          className="font-display text-white"
          style={{ fontSize: 32, fontWeight: 700 }}
        >
          KES 199
        </span>
        <span
          style={{
            fontFamily: "Inter",
            fontSize: 13,
            color: "#A0A0A0",
            marginLeft: 6,
          }}
        >
          /month
        </span>
      </div>
      {billing === "annually" && (
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 11,
            color: "#22C55E",
            marginTop: 4,
          }}
        >
          KES 1,900/year (save KES 488)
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
      <div
        style={{
          height: 1,
          background: "rgba(212,175,55,0.15)",
          margin: "16px 0",
        }}
      />
      <Feature ok text="Everything in Premium" />
      <Feature ok text="AI-powered financial insights" />
      <Feature ok text="Multi-currency portfolio tracking" />
      <Feature ok text="Priority customer support" />
      <Feature ok text="Early access to new features" />
      <Feature ok text="MILIKI Rank: up to Financial Free" />
      <Feature ok text="Family account (add partner)" />
      <Feature ok text="Annual financial review report" />
      <Feature ok text="1 free IMA course per quarter" />
      
      {/* UPDATED: Matches Premium solid gold button */}
      <button
        onClick={() => onSelect(price)}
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
          cursor: "pointer",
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
            <span
              style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}
            >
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
        Payments processed securely via M-Pesa. Cancel your subscription at any
        time.
      </p>
    </div>
  );
}

function MpesaModal({
  plan,
  billing,
  onClose,
}: {
  plan: { name: string; price: number } | null;
  billing: Billing;
  onClose: () => void;
}) {
  if (!plan) return null;

  const handleNoticeClick = () => {
    toast.info(
      "M-Pesa integration is currently undergoing final Google Play Store and server-side compliance rollout."
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 px-4">
      <div
        className="w-full max-w-[340px] bg-[#111111] rounded-2xl p-5 relative border border-[#52B743]/40 shadow-2xl shadow-[#52B743]/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-10"
          style={{ background: "none", border: "none" }}
        >
          <X size={18} />
        </button>

        {/* Safaricom M-PESA Official Header Graphic + COMING SOON BADGE */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 bg-[#52B743]/10 border border-[#52B743]/30 px-2.5 py-1.5 rounded-xl">
            <span className="bg-[#52B743] text-black font-black italic px-1.5 py-0.5 rounded text-[10px] tracking-tighter">
              M-PESA
            </span>
            <span className="text-xs font-bold text-[#52B743]">Express</span>
          </div>

          <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
            Coming Soon
          </span>
        </div>

        <h3 className="font-display text-white text-lg font-bold">
          Upgrade to {plan.name}
        </h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Billed {billing === "monthly" ? "monthly" : "annually"}
        </p>

        <div className="bg-[#1A1A1A] rounded-xl p-3.5 my-4 border border-white/5 flex items-center justify-between">
          <span className="text-xs text-gray-400">Total Due</span>
          <span className="font-display text-xl font-bold text-[#52B743]">
            KES {plan.price.toLocaleString()}
          </span>
        </div>

        {/* Locked out interactive section */}
        <div onClick={handleNoticeClick} className="flex flex-col gap-3 cursor-pointer group">
          <div>
            <label className="text-xs text-gray-400 block mb-1.5">
              M-Pesa Mobile Number
            </label>
            <input
              type="tel"
              disabled={true}
              placeholder="🔒 Billed via Play Store (Soon)"
              className="w-full bg-[#161616] border border-white/5 rounded-xl px-3.5 py-3 text-gray-500 text-sm cursor-not-allowed select-none"
            />
          </div>

          <button
            type="button"
            disabled={true}
            className="w-full bg-[#222222] text-gray-400 font-bold py-3.5 rounded-xl mt-2 flex items-center justify-center gap-2 border border-white/5 cursor-not-allowed select-none"
          >
            <Lock size={14} className="text-amber-400" />
            <span className="text-xs tracking-wide">Payments Finalizing Rollout</span>
          </button>
        </div>

        {/* Explicit explanatory banner for the user */}
        <div className="mt-4 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5 text-left">
          <AlertCircle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-gray-300 leading-relaxed">
            We are continuing our rollout integration from the Google Play Store and secure Safaricom Daraja server side. Live automated billing unlocks soon!
          </p>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionScreen() {
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{
    name: string;
    price: number;
  } | null>(null);

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background animate-fade-in relative">
      <Header />
      <Hero />
      <BillingToggle value={billing} onChange={setBilling} />

      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard />
        <PremiumCard
          billing={billing}
          onSelect={(price) => setSelectedPlan({ name: "Premium", price })}
        />
        <ProCard
          billing={billing}
          onSelect={(price) => setSelectedPlan({ name: "Pro", price })}
        />
      </div>

      <TrustSection />

      <MpesaModal
        plan={selectedPlan}
        billing={billing}
        onClose={() => setSelectedPlan(null)}
      />
    </div>
  );
}
