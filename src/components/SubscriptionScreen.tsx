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
  Smartphone,
  Phone,
  CreditCard,
  Building2,
  Hexagon,
} from "lucide-react";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";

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
        border: "2px solid #D4AF37", // Matching Premium Executive Border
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

// ─── MASTER MULTI-RAIL PAYMENT MODAL ─────────────────────────────────────────

function PremiumCheckoutModal({
  plan,
  billing,
  onClose,
}: {
  plan: { name: string; price: number } | null;
  billing: Billing;
  onClose: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("mpesa");

  if (!plan) return null;

  const handleLockoutClick = (providerName: string) => {
    toast.info(
      `${providerName} integration is undergoing final API security and merchant compliance verification.`
    );
  };

  // Corporate Brand Configurations
  const PROVIDERS: Record<
    PaymentMethod,
    {
      name: string;
      badge: string;
      sub: string;
      color: string;
      bg: string;
      border: string;
      icon: typeof Smartphone;
      placeholder: string;
      buttonText: string;
    }
  > = {
    mpesa: {
      name: "M-Pesa Express",
      badge: "M-PESA",
      sub: "Safaricom STK Express",
      color: "#52B743",
      bg: "rgba(82, 183, 67, 0.1)",
      border: "rgba(82, 183, 67, 0.3)",
      icon: Smartphone,
      placeholder: "🔒 0712 ... (Safaricom Daraja API Rollout)",
      buttonText: "Trigger STK Push (Soon)",
    },
    airtel: {
      name: "Airtel Money",
      badge: "airtel",
      sub: "Airtel Open API",
      color: "#E50914",
      bg: "rgba(229, 9, 20, 0.1)",
      border: "rgba(229, 9, 20, 0.3)",
      icon: Phone,
      placeholder: "🔒 0733 ... (Airtel Merchant Rollout)",
      buttonText: "Authorize Airtel Money (Soon)",
    },
    visa: {
      name: "Visa / Mastercard",
      badge: "VISA",
      sub: "Cybersource Secure Gateway",
      color: "#1A1F71",
      bg: "rgba(26, 31, 113, 0.2)",
      border: "rgba(59, 130, 246, 0.4)",
      icon: CreditCard,
      placeholder: "•••• •••• •••• ••••  (MM/YY · CVC)",
      buttonText: "Authenticate Card (Soon)",
    },
    bank: {
      name: "Bank Transfer",
      badge: "BANK",
      sub: "Pesalink / RTGS Institutional",
      color: "#8B5CF6",
      bg: "rgba(139, 92, 246, 0.1)",
      border: "rgba(139, 92, 246, 0.3)",
      icon: Building2,
      placeholder: "🔒 Select Bank (KCB / Equity / NCBA · Soon)",
      buttonText: "Generate Pesalink ID (Soon)",
    },
    binance: {
      name: "Binance Pay",
      badge: "BINANCE",
      sub: "Web3 Merchant Pay ID",
      color: "#F0B90B",
      bg: "rgba(240, 185, 11, 0.1)",
      border: "rgba(240, 185, 11, 0.3)",
      icon: Hexagon,
      placeholder: "🔒 Binance Pay ID / USDT (BEP20) Rollout",
      buttonText: "Connect Web3 Wallet (Soon)",
    },
  };

  const active = PROVIDERS[method];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md animate-in fade-in duration-150 px-4">
      <div
        className="w-full max-w-[360px] bg-[#111111] rounded-2xl p-5 relative border shadow-2xl transition-all duration-300 overflow-hidden flex flex-col max-h-[90vh]"
        style={{
          borderColor: active.border,
          boxShadow: `0 16px 40px -8px ${active.color}25`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-20"
          style={{ background: "none", border: "none" }}
        >
          <X size={18} />
        </button>

        {/* Top Header & Coming Soon Pill */}
        <div className="flex items-center justify-between mb-3 pr-6">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">
            Secure Checkout
          </span>
          <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-widest animate-pulse">
            Coming Soon
          </span>
        </div>

        {/* Plan & Price Total Box */}
        <div className="bg-[#1A1A1A] rounded-xl p-3.5 mb-4 border border-white/5 flex items-center justify-between">
          <div>
            <h4 className="font-display text-white text-base font-bold">
              Upgrade to {plan.name}
            </h4>
            <p className="text-[11px] text-gray-400">
              Billed {billing === "monthly" ? "monthly" : "annually"}
            </p>
          </div>
          <span
            className="font-display text-xl font-extrabold transition-colors duration-300"
            style={{ color: active.color }}
          >
            KES {plan.price.toLocaleString()}
          </span>
        </div>

        {/* Payment Rails Hub (Horizontal Selector) */}
        <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
          Select Payment Rail
        </p>
        <div className="grid grid-cols-3 gap-1.5 mb-4 overflow-y-auto max-h-[140px] p-0.5">
          {(Object.keys(PROVIDERS) as PaymentMethod[]).map((key) => {
            const p = PROVIDERS[key];
            const isSelected = method === key;
            const MIcon = p.icon;
            return (
              <button
                key={key}
                onClick={() => setMethod(key)}
                className="flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 cursor-pointer relative"
                style={{
                  background: isSelected ? p.bg : "#161616",
                  borderColor: isSelected ? p.color : "rgba(255,255,255,0.05)",
                  color: isSelected ? "#FFFFFF" : "#777777",
                }}
              >
                <MIcon
                  size={16}
                  style={{ color: isSelected ? p.color : "#777777" }}
                  className="mb-1"
                />
                <span className="text-[10px] font-bold tracking-tight text-center leading-none">
                  {p.name.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Provider Branding Banner */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3 border transition-all duration-300"
          style={{ background: active.bg, borderColor: active.border }}
        >
          <span
            className="font-black italic px-1.5 py-0.5 rounded text-[10px] tracking-tight text-black"
            style={{ background: active.color }}
          >
            {active.badge}
          </span>
          <span
            className="text-xs font-bold truncate"
            style={{ color: active.color }}
          >
            {active.sub}
          </span>
        </div>

        {/* Locked Interactive Form Area */}
        <div
          onClick={() => handleLockoutClick(active.name)}
          className="flex flex-col gap-2.5 cursor-pointer group my-1"
        >
          <div>
            <label className="text-[11px] text-gray-400 block mb-1">
              Account / Billing Credential
            </label>
            <input
              type="text"
              disabled={true}
              placeholder={active.placeholder}
              className="w-full bg-[#161616] border border-white/5 rounded-xl px-3.5 py-3 text-gray-500 text-xs font-mono cursor-not-allowed select-none transition-all"
            />
          </div>

          <button
            type="button"
            disabled={true}
            className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 cursor-not-allowed select-none transition-all opacity-80"
            style={{ background: active.color }}
          >
            <Lock size={14} className="text-black flex-shrink-0" />
            <span className="text-xs tracking-wide truncate">
              {active.buttonText}
            </span>
          </button>
        </div>

        {/* Universal Explanatory Rollout Footer */}
        <div className="mt-4 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5 text-left">
          <AlertCircle
            size={15}
            className="text-amber-400 flex-shrink-0 mt-0.5"
          />
          <p className="text-[11px] text-gray-300 leading-relaxed">
            We are continuing our rollout integration from the Google Play Store
            and secure merchant APIs. Live automated billing unlocks soon!
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN SCREEN ─────────────────────────────────────────────────────────────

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

      <PremiumCheckoutModal
        plan={selectedPlan}
        billing={billing}
        onClose={() => setSelectedPlan(null)}
      />
    </div>
  );
}
