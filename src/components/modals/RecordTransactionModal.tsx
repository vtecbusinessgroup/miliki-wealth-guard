import { useState } from "react";
import {
  ArrowDownLeft, ArrowUpRight, RefreshCw, DollarSign,
  Tag, FileText, Calendar, Briefcase, ShoppingBag, Car,
  Home, Zap, Film, Heart, BookOpen, Package, TrendingUp, Gift,
  Lock, Crown,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { useAddTransaction, useAddRecurring } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "@tanstack/react-router";

const MODAL_CSS = `
  @keyframes rtm-fade-up {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes rtm-tab-slide {
    from { opacity:0; transform:translateX(6px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes rtm-cat-pop {
    from { opacity:0; transform:scale(0.9); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes rtm-amount-pulse {
    0%,100% { box-shadow: 0 0 0 0 transparent; }
    50%      { box-shadow: 0 0 0 3px var(--rtm-accent-glow); }
  }
  .rtm-row { animation: rtm-fade-up 0.35s ease both; }
  .rtm-cat-btn { transition: all 0.15s cubic-bezier(0.34,1.56,0.64,1); }
  .rtm-cat-btn:active { transform: scale(0.93); }
  .rtm-tab-btn { transition: all 0.2s ease; }
`;

const INCOME_CATS = [
  { label: "Salary",     icon: Briefcase  },
  { label: "Business",   icon: TrendingUp },
  { label: "Freelance",  icon: DollarSign },
  { label: "Side Hustle",icon: Zap        },
  { label: "Gift",       icon: Gift       },
  { label: "Other",      icon: Package    },
];
const EXPENSE_CATS = [
  { label: "Food",          icon: ShoppingBag },
  { label: "Transport",     icon: Car         },
  { label: "Rent",          icon: Home        },
  { label: "Utilities",     icon: Zap         },
  { label: "Entertainment", icon: Film        },
  { label: "Health",        icon: Heart       },
  { label: "Education",     icon: BookOpen    },
  { label: "Shopping",      icon: ShoppingBag },
  { label: "Other",         icon: Package     },
];

type Tab = "income" | "expense";

export function RecordTransactionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const sub = useSubscription();
  const navigate = useNavigate();

  // ── Tx limit gate ───────────────────────────────────────────────
  // Starter: 100/mo | Wealth Builder: 200/mo | Trial/Financial Free: unlimited
  const txLimit     = sub.txLimit;        // null = unlimited
  const monthlyUsed = sub.monthlyTxCount;
  const isAtTxLimit = txLimit !== null && monthlyUsed >= txLimit;

  const [tab, setTab]               = useState<Tab>("income");
  const [amount, setAmount]         = useState("");
  const [category, setCategory]     = useState(INCOME_CATS[0].label);
  const [description, setDescription] = useState("");
  const [date, setDate]             = useState(new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring]   = useState(false);

  const add    = useAddTransaction();
  const addRec = useAddRecurring();

  const cats      = tab === "income" ? INCOME_CATS : EXPENSE_CATS;
  const isIncome  = tab === "income";
  const accent    = isIncome ? "#16A34A" : "#EF4444";
  const accentBg  = isIncome ? "rgba(22,163,74,0.10)" : "rgba(239,68,68,0.10)";
  const accentBorder = isIncome ? "rgba(22,163,74,0.40)" : "rgba(239,68,68,0.40)";
  const isPending = add.isPending || addRec.isPending;

  // Theme-derived values
  const sheetBg      = isDay ? "#F0E8D5" : "#111111";          // deep cream / near-black
  const surfaceBg    = isDay ? "#E8DEC8" : "#1A1A1A";          // slightly darker cream / dark
  const surfaceBorder= isDay ? "rgba(168,134,12,0.25)" : "#2A2A2A";
  const inputBg      = isDay ? "#FBF6EC" : "#111111";
  const inputBorder  = isDay ? "rgba(168,134,12,0.30)" : "rgba(212,175,55,0.20)";
  const textPrimary  = th.textPrimary;
  const textMuted    = th.textMuted;
  const gold         = th.gold;

  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box",
    background: inputBg, border: `1px solid ${inputBorder}`,
    borderRadius: 12, padding: "11px 14px",
    fontFamily: "Inter", fontSize: 13, color: textPrimary,
    outline: "none", transition: "border-color 0.2s",
  };
  const labelStyle: React.CSSProperties = {
    fontFamily: "Inter", fontSize: 10, fontWeight: 700,
    letterSpacing: 1.4, color: textMuted, display: "block", marginBottom: 7,
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    setCategory(t === "income" ? INCOME_CATS[0].label : EXPENSE_CATS[0].label);
  };

  const reset = () => {
    setAmount(""); setDescription("");
    setDate(new Date().toISOString().slice(0, 10)); setRecurring(false);
  };

  const submit = async () => {
    const n = Number(amount);
    if (!n || n <= 0) return notify.warning("Enter a valid amount");
    // ── Plan gate ──────────────────────────────────────────────
    if (isAtTxLimit) {
      notify.warning(`Monthly transaction limit of ${txLimit} reached for your plan. Upgrade to add more.`);
      onClose();
      navigate({ to: "/subscription" });
      return;
    }
    try {
      await add.mutateAsync({ type: tab, amount: n, category, description: description || undefined, date });
      if (recurring) await addRec.mutateAsync({ type: tab, amount: n, category, description: description || undefined, day_of_month: 1 });
      reset(); onClose();
      notify.success(isIncome ? "Income recorded" : "Expense recorded");
    } catch (e: any) { notify.warning(e.message ?? "Could not save"); }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Record Transaction" isDay={isDay}>
      <style>{MODAL_CSS}</style>

      {/* ── Tx limit banner ─────────────────────────────────── */}
      {isAtTxLimit && (
        <div style={{
          background: isDay ? "#FFF8E8" : "#1A1300",
          border: "1.5px solid rgba(212,175,55,0.5)",
          borderRadius: 14, padding: "14px 16px", marginBottom: 18,
          display: "flex", alignItems: "flex-start", gap: 12,
        }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Lock size={15} color="#D4AF37" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "Inter", fontSize: 13, fontWeight: 700, color: isDay ? "#1A1400" : "#FFFFFF", marginBottom: 4 }}>
              Monthly transaction limit reached ({monthlyUsed}/{txLimit})
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#6B5A2A" : "#A0A0A0", lineHeight: 1.55, marginBottom: 10 }}>
              {sub.effectivePlan === "starter"
                ? "Starter plan allows 100 transactions/month. Upgrade to Wealth Builder (200/mo) or Financial Free (unlimited)."
                : "Wealth Builder allows 200 transactions/month. Upgrade to Financial Free for unlimited transactions."}
            </p>
            <button
              onClick={() => { onClose(); navigate({ to: "/subscription" }); }}
              style={{ height: 36, borderRadius: 10, background: "linear-gradient(135deg, #D4AF37, #A8860C)", border: "none", color: "#0A0A0A", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", padding: "0 16px", display: "flex", alignItems: "center", gap: 6 }}
            >
              <Crown size={13} color="#0A0A0A" /> Upgrade Plan
            </button>
          </div>
        </div>
      )}

      {/* ── Tab switcher ─────────────────────────────── */}
      <div style={{ display:"flex", background: surfaceBg, border:`1px solid ${surfaceBorder}`, borderRadius:14, padding:4, marginBottom:20 }}>
        {(["income","expense"] as Tab[]).map((t) => {
          const active = tab === t;
          const col = t === "income" ? "#16A34A" : "#EF4444";
          const Icon = t === "income" ? ArrowDownLeft : ArrowUpRight;
          return (
            <button key={t} type="button" onClick={() => switchTab(t)} className="rtm-tab-btn" style={{
              flex:1, height:42, borderRadius:10,
              background: active ? (t==="income" ? "rgba(22,163,74,0.14)" : "rgba(239,68,68,0.12)") : "transparent",
              border: active ? `1.5px solid ${col}50` : "1.5px solid transparent",
              color: active ? col : textMuted,
              fontFamily:"Inter", fontSize:13, fontWeight:700,
              display:"flex", alignItems:"center", justifyContent:"center", gap:6, cursor:"pointer",
              boxShadow: active ? `0 2px 12px ${col}20` : "none",
            }}>
              <Icon size={14} />{t === "income" ? "Income" : "Expense"}
            </button>
          );
        })}
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

        {/* ── Amount ─────────────────────────────────── */}
        <div className="rtm-row" style={{ animationDelay:"0.05s" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
            <DollarSign size={13} color={textMuted} />
            <label style={labelStyle}>Amount</label>
          </div>
          <div style={{ position:"relative" }}>
            <span style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", color:accent, fontFamily:"Inter", fontSize:13, fontWeight:700 }}>KES</span>
            <input type="number" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)}
              style={{ ...inputStyle, paddingLeft:52, fontSize:20, fontWeight:800, color:accent, border:`1.5px solid ${accentBorder}`, background:`${isDay ? "#FBF6EC" : accentBg}` }} />
          </div>
        </div>

        {/* ── Category grid ──────────────────────────── */}
        <div className="rtm-row" style={{ animationDelay:"0.10s" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <Tag size={13} color={textMuted} />
            <label style={labelStyle}>Category</label>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
            {cats.map(({ label, icon: CatIcon }, idx) => {
              const active = category === label;
              return (
                <button key={label} type="button" onClick={() => setCategory(label)} className="rtm-cat-btn"
                  style={{
                    background: active ? `${accent}18` : (isDay ? "#EDE5CF" : "#1A1A1A"),
                    border: active ? `1.5px solid ${accent}55` : `1px solid ${surfaceBorder}`,
                    borderRadius:12, padding:"11px 6px",
                    display:"flex", flexDirection:"column", alignItems:"center", gap:6, cursor:"pointer",
                    boxShadow: active ? `0 4px 14px ${accent}25` : "none",
                    animation:`rtm-cat-pop 0.25s ease both`, animationDelay:`${idx * 0.03}s`,
                  }}>
                  <CatIcon size={16} color={active ? accent : textMuted} strokeWidth={1.75} />
                  <span style={{ fontFamily:"Inter", fontSize:10, color: active ? textPrimary : textMuted, fontWeight: active ? 700 : 400, textAlign:"center" }}>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Description ────────────────────────────── */}
        <div className="rtm-row" style={{ animationDelay:"0.15s" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
            <FileText size={13} color={textMuted} />
            <label style={labelStyle}>Description (optional)</label>
          </div>
          <input type="text" placeholder={isIncome ? "e.g. Monthly salary" : "e.g. Lunch at Java"}
            value={description} onChange={(e) => setDescription(e.target.value)} style={inputStyle} />
        </div>

        {/* ── Date ───────────────────────────────────── */}
        <div className="rtm-row" style={{ animationDelay:"0.20s" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
            <Calendar size={13} color={textMuted} />
            <label style={labelStyle}>Date</label>
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
        </div>

        {/* ── Recurring toggle ───────────────────────── */}
        <div className="rtm-row" style={{
          animationDelay:"0.25s",
          display:"flex", alignItems:"center", justifyContent:"space-between",
          background: surfaceBg, border:`1px solid ${recurring ? gold+"55" : surfaceBorder}`,
          borderRadius:14, padding:"13px 14px", transition:"border-color 0.2s",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:"50%", background: recurring ? `${gold}20` : (isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)"), display:"flex", alignItems:"center", justifyContent:"center", transition:"background 0.2s" }}>
              <RefreshCw size={14} color={recurring ? gold : textMuted} strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily:"Inter", fontSize:13, color:textPrimary, fontWeight:500 }}>Recurring monthly</p>
              {recurring && <p style={{ fontFamily:"Inter", fontSize:10, color:textMuted, marginTop:2 }}>Auto-logs on the 1st of every month</p>}
            </div>
          </div>
          <button type="button" onClick={() => setRecurring(r => !r)} aria-pressed={recurring} style={{ width:44, height:26, borderRadius:999, background: recurring ? `linear-gradient(135deg,${gold},#A8860C)` : (isDay ? "rgba(0,0,0,0.12)" : "#2A2A2A"), border:"none", position:"relative", cursor:"pointer", transition:"background 200ms ease", flexShrink:0 }}>
            <span style={{ position:"absolute", top:4, left: recurring ? 22 : 4, width:18, height:18, borderRadius:"50%", background:"#FFF", transition:"left 200ms ease", boxShadow:"0 1px 4px rgba(0,0,0,0.3)" }} />
          </button>
        </div>

        {/* ── Submit ─────────────────────────────────── */}
        <button onClick={submit} disabled={isPending} style={{
          width:"100%", height:52, borderRadius:14, border:"none", cursor: isPending ? "not-allowed" : "pointer",
          background: isPending ? (isDay ? "#D5CCB8" : "#2A2A2A") : isIncome ? "linear-gradient(135deg,#22C55E,#15803D)" : "linear-gradient(135deg,#EF4444,#B91C1C)",
          color: isPending ? textMuted : "#FFFFFF",
          fontFamily:"Inter", fontWeight:700, fontSize:15,
          display:"flex", alignItems:"center", justifyContent:"center", gap:8,
          boxShadow: isPending ? "none" : `0 4px 20px ${accent}40`,
          transition:"all 0.2s ease",
        }}>
          {isPending ? "Saving…" : (<>{isIncome ? <ArrowDownLeft size={16}/> : <ArrowUpRight size={16}/>}{isIncome ? "Save Income" : "Save Expense"}</>)}
        </button>

      </div>
    </BottomSheet>
  );
}
