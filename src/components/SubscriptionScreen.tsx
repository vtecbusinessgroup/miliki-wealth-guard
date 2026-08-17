import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Check, X, Shield, Lock,
  RefreshCw, AlertCircle, Smartphone, Phone, CreditCard,
  Building2, Hexagon, Zap, PartyPopper, Gift, Loader2,
} from "lucide-react";
import { useProfile } from "@/hooks/useMilikiData";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";

type Billing = "monthly" | "annually";
type PaymentMethod = "mpesa" | "airtel" | "visa" | "bank" | "binance";

export const BRAND_GOLD = "#D4AF37";
export const PLAN_RANK_MAP: Record<string, string> = {
  starter: "Starter",
  wealth_builder: "Wealth Builder",
  financial_free: "Financial Free",
};

const MONTHLY_PRICES = { wealth_builder: 249, financial_free: 499 };
const ANNUAL_PRICES  = { wealth_builder: 2490, financial_free: 4990 };

// ... [Keep all the existing UI functions like Header, Hero, BillingToggle, Feature, etc. exactly as they are] ...

// ── Premium checkout modal (FIXED) ──────────────────────────────
function PremiumCheckoutModal({
  plan, billing, onClose,
}: { 
  plan: { name: string; price: number } | null; 
  billing: Billing; 
  onClose: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  const [phone, setPhone] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  if (!plan) return null;

  const handleLockoutClick = (providerName: string) => {
    notify.comingSoon(providerName);
  };

  const handlePay = async () => {
    const cleanedPhone = phone.replace(/[^0-9]/g, "");
    if (cleanedPhone.length < 9) {
      notify.warning("Please enter a valid Kenyan phone number (e.g., 0712... or 2547...)");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanedPhone,
          plan: plan.name.toLowerCase().replace(" ", "_"),
          billing,
        }),
      });

      const data = await res.json();

      // If SmartPay returns an error, surface it
      if (!data.success) {
        notify.error(data.message || "Could not initiate payment. Please try again.");
        setIsProcessing(false);
        return;
      }

      // SUCCESS! STK Push sent!
      notify.success("STK Push sent! Check your phone and enter your M-Pesa PIN.");
      setIsProcessing(false);
      
      // ✅ DO NOT close the modal and DO NOT call onSuccess here!
      // Let the user close it themselves after they've checked their phone.

    } catch (e: any) {
      notify.error("Network error. Please check your connection and try again.");
      setIsProcessing(false);
    }
  };

  const PROVIDERS = {
    mpesa:   { name: "M-Pesa Express",    badge: "M-PESA",  sub: "Safaricom STK Express",       color: "#52B743", bg: "rgba(82,183,67,0.1)",  border: "rgba(82,183,67,0.3)",  icon: Smartphone, isActive: true },
    airtel:  { name: "Airtel Money",      badge: "airtel",  sub: "Airtel Open API",             color: "#E50914", bg: "rgba(229,9,20,0.1)",   border: "rgba(229,9,20,0.3)",   icon: Phone },
    visa:    { name: "Visa / Mastercard", badge: "VISA",    sub: "Cybersource Secure Gateway",  color: "#1A1F71", bg: "rgba(26,31,113,0.2)",  border: "rgba(59,130,246,0.4)", icon: CreditCard },
    bank:    { name: "Bank Transfer",     badge: "BANK",    sub: "Pesalink / RTGS",             color: "#8B5CF6", bg: "rgba(139,92,246,0.1)", border: "rgba(139,92,246,0.3)", icon: Building2 },
    binance: { name: "Binance Pay",       badge: "BINANCE", sub: "Web3 Merchant Pay ID",        color: "#F0B90B", bg: "rgba(240,185,11,0.1)", border: "rgba(240,185,11,0.3)", icon: Hexagon },
  };
  const active = PROVIDERS[method];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4">
      <div
        className="w-full max-w-[380px] bg-[#111111] rounded-2xl p-5 relative border shadow-2xl overflow-hidden flex flex-col"
        style={{ borderColor: active.border, boxShadow: `0 16px 40px -8px ${active.color}25` }}
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer z-20" style={{ background: "none", border: "none" }}><X size={18} /></button>

        <div className="flex items-center justify-between mb-4 pr-6">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Secure Checkout</span>
          <span className="text-[10px] text-amber-400 font-bold tracking-widest">secures your data</span>
        </div>

        <div className="bg-[#1A1A1A] rounded-xl p-3.5 mb-4 border border-white/5 flex items-center justify-between">
          <div>
            <h4 className="font-display text-white text-base font-bold">{plan.name}</h4>
            <p className="text-[11px] text-gray-400">Billed {billing === "monthly" ? "monthly" : "annually"}</p>
          </div>
          <span className="font-display text-xl font-extrabold text-[#D4AF37]">KES {plan.price.toLocaleString()}</span>
        </div>

        <p className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wider">Select Payment Rail</p>
        <div className="grid grid-cols-3 gap-1.5 mb-4 overflow-y-auto max-h-[140px] p-0.5">
          {(Object.keys(PROVIDERS) as PaymentMethod[]).map((key) => {
            const p = PROVIDERS[key];
            const isSelected = method === key;
            const MIcon = p.icon;
            const isActive = p.isActive || false;
            return (
              <button
                key={key}
                onClick={() => { if (isActive) setMethod(key); else handleLockoutClick(p.name); }}
                className="flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 cursor-pointer"
                style={{
                  background: isSelected ? p.bg : "#161616",
                  borderColor: isSelected ? p.color : "rgba(255,255,255,0.05)",
                  color: isSelected ? "#FFFFFF" : "#777777",
                  opacity: isActive ? 1 : 0.5,
                }}
              >
                <MIcon size={16} style={{ color: isSelected ? p.color : "#777777" }} className="mb-1" />
                <span className="text-[10px] font-bold tracking-tight text-center leading-none">{p.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3 border" style={{ background: active.bg, borderColor: active.border }}>
          <span className="font-black italic px-1.5 py-0.5 rounded text-[10px] tracking-tight text-black" style={{ background: active.color }}>{active.badge}</span>
          <span className="text-xs font-bold truncate" style={{ color: active.color }}>{active.sub}</span>
        </div>

        <div className="flex flex-col gap-2.5 cursor-pointer group my-1">
          <div>
            <label className="text-[11px] text-gray-400 block mb-1">M-Pesa Phone Number</label>
            <div className="flex items-center rounded-xl overflow-hidden">
              <div className="h-12 px-3.5 flex items-center justify-center bg-[#161616] border-r-0 border border-white/5 text-gray-400 font-bold text-xs">+254</div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="712345678"
                className="w-full h-12 bg-[#161616] border border-white/5 rounded-r-xl px-3.5 text-white text-sm font-mono focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all"
              />
            </div>
          </div>

          <button
            onClick={handlePay}
            disabled={isProcessing}
            className="w-full text-black font-extrabold py-3.5 rounded-xl mt-1 flex items-center justify-center gap-2 transition-all"
            style={{
              background: isProcessing ? "rgba(212,175,55,0.5)" : "linear-gradient(135deg, #D4AF37, #A8860C)",
              cursor: isProcessing ? "not-allowed" : "pointer",
            }}
          >
            {isProcessing ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Processing...
              </>
            ) : (
              <>
                <Lock size={14} className="text-black flex-shrink-0" /> Pay KES {plan.price.toLocaleString()}
              </>
            )}
          </button>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-[#D4AF37]/5 border border-[#D4AF37]/20 flex items-start gap-2.5">
          <AlertCircle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-gray-300 leading-relaxed">You'll receive an M-Pesa STK Push prompt on your phone. Enter your PIN to confirm the upgrade instantly.</p>
        </div>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export function SubscriptionScreen() {
  const navigate = useNavigate();
  const th = useTheme();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; price: number } | null>(null);
  const [celebratingPlan, setCelebratingPlan] = useState<string | null>(null);
  const { data: profile } = useProfile();
  const currentPlan = profile?.plan ?? "starter";

  async function completeUpgrade(planKey: keyof typeof PLAN_RANK_MAP) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("profiles").update({ plan: planKey }).eq("id", user.id);
      if (error) throw error;
      setCelebratingPlan(planKey);
    } catch {
      notify.error("Could not update your plan. Please try again.");
    }
  }

  useEffect(() => {
    const pending = consumePendingCelebration();
    if (pending) setCelebratingPlan(pending);
  }, []);

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto animate-fade-in relative"
      style={{ background: th.pageBg, transition: "background 0.3s ease" }}
    >
      <Header />
      <Hero currentPlan={currentPlan} />
      <BillingToggle value={billing} onChange={setBilling} />

      <div style={{ padding: "20px 20px 0" }}>
        <StarterCard currentPlan={currentPlan} />
        <WealthBuilderCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Wealth Builder", price })} currentPlan={currentPlan} />
        <FinancialFreeCard billing={billing} onSelect={(price) => setSelectedPlan({ name: "Financial Free", price })} currentPlan={currentPlan} />
      </div>

      <TrustSection />

      {/* ✅ Removed onSuccess={completeUpgrade} */}
      <PremiumCheckoutModal 
        plan={selectedPlan} 
        billing={billing} 
        onClose={() => setSelectedPlan(null)} 
      />
      <CelebrationModal planKey={celebratingPlan} onDone={() => { setCelebratingPlan(null); navigate({ to: "/profile" }); }} />
    </div>
  );
}
// ... (Keep the original unchanged Helper components: Header, Hero, BillingToggle, Feature, StarterCard, WealthBuilderCard, FinancialFreeCard, TrustSection, CelebrationModal) ...