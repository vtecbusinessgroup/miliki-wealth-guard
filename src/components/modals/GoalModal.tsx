import { useState } from "react";
import { Target, Calendar, DollarSign, Tag, Repeat, TrendingUp, Shield, Plane, Home, ShoppingBag, BookOpen, Briefcase, Heart, Package, Lock, Crown } from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { useAddGoal } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "@tanstack/react-router";

const GOAL_CSS = `
  @keyframes gm-fade-up {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes gm-cat-pop {
    from { opacity:0; transform:scale(0.88); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes gm-progress-in {
    from { transform:scaleX(0); }
    to   { transform:scaleX(1); }
  }
  .gm-row { animation: gm-fade-up 0.35s ease both; }
  .gm-cat { transition: all 0.15s cubic-bezier(0.34,1.56,0.64,1); }
  .gm-cat:active { transform:scale(0.92); }
`;

const GOAL_CATS = [
  { label: "Savings",    icon: TrendingUp, color: "#16A34A" },
  { label: "Emergency",  icon: Shield,     color: "#EF4444" },
  { label: "Investment", icon: Briefcase,  color: "#3B82F6" },
  { label: "Travel",     icon: Plane,      color: "#8B5CF6" },
  { label: "Home",       icon: Home,       color: "#F59E0B" },
  { label: "Education",  icon: BookOpen,   color: "#06B6D4" },
  { label: "Health",     icon: Heart,      color: "#EC4899" },
  { label: "Shopping",   icon: ShoppingBag,color: "#D4AF37" },
  { label: "Other",      icon: Package,    color: "#A0A0A0" },
];

export function GoalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme();
  const isDay = th.mode === "day";
  const sub = useSubscription();
  const navigate = useNavigate();

  // ── Plan gate: check BEFORE rendering form ─────────────────────
  // goalLimit: starter=2, wealth_builder=5, trial/financial_free=unlimited
  const activeGoalCount = sub.activeGoalCount;
  const goalLimit       = sub.goalLimit; // null = unlimited
  const isAtLimit       = goalLimit !== null && activeGoalCount >= goalLimit;

  const [name, setName]           = useState("");
  const [category, setCategory]   = useState("Savings");
  const [target, setTarget]       = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [startAmt, setStartAmt]   = useState("0");

  const add = useAddGoal();
  const gold = th.gold;

  // Theme tokens
  const sheetBg       = isDay ? "#F0E8D5" : "#111111";
  const surfaceBg     = isDay ? "#E8DEC8" : "#1A1A1A";
  const surfaceBorder = isDay ? "rgba(168,134,12,0.25)" : "#2A2A2A";
  const inputBg       = isDay ? "#FBF6EC" : "#111111";
  const inputBorder   = isDay ? "rgba(168,134,12,0.30)" : "rgba(212,175,55,0.20)";
  const textPrimary   = th.textPrimary;
  const textMuted     = th.textMuted;

  const selectedCat = GOAL_CATS.find(c => c.label === category) ?? GOAL_CATS[0];
  const catColor    = selectedCat.color;

  // Progress preview
  const startN  = Number(startAmt) || 0;
  const targetN = Number(target) || 0;
  const progress = targetN > 0 ? Math.min(startN / targetN, 1) : 0;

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

  const reset = () => { setName(""); setCategory("Savings"); setTarget(""); setTargetDate(""); setStartAmt("0"); };

  const submit = async () => {
    if (!name.trim()) return notify.warning("Enter a goal name");
    // ── Plan gate — block if at limit ──────────────────────────
    if (isAtLimit) {
      notify.warning(`You've reached your ${goalLimit}-goal limit. Upgrade to add more.`);
      onClose();
      navigate({ to: "/subscription" });
      return;
    }
    const t = Number(target);
    if (!t || t <= 0) return notify.warning("Enter a valid target amount");
    try {
      await add.mutateAsync({
        name: name.trim(), category,
        target_amount: t, current_amount: Number(startAmt) || 0,
        target_date: targetDate || undefined,
      });
      reset(); onClose();
      notify.success(`Goal "${name}" created!`);
    } catch (e: any) { notify.warning(e.message ?? "Could not save goal"); }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Create New Goal" isDay={isDay}>
      <style>{GOAL_CSS}</style>

      {/* ── Plan limit gate banner ───────────────────────────── */}
      {isAtLimit && (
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
              Goal limit reached ({activeGoalCount}/{goalLimit})
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: isDay ? "#6B5A2A" : "#A0A0A0", lineHeight: 1.55, marginBottom: 10 }}>
              {sub.effectivePlan === "starter"
                ? "Starter plan allows 2 active goals. Upgrade to Wealth Builder (5 goals) or Financial Free (unlimited)."
                : "Wealth Builder allows 5 active goals. Upgrade to Financial Free for unlimited goals."}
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

      {/* ── Goal name ───────────────────────────────── */}
      <div className="gm-row" style={{ marginBottom:16, animationDelay:"0.04s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
          <Tag size={13} color={textMuted} />
          <label style={labelStyle}>Goal Name</label>
        </div>
        <input type="text" placeholder="e.g. Emergency Fund" value={name}
          onChange={e => setName(e.target.value)} style={inputStyle} />
      </div>

      {/* ── Category grid ───────────────────────────── */}
      <div className="gm-row" style={{ marginBottom:16, animationDelay:"0.08s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
          <Target size={13} color={textMuted} />
          <label style={labelStyle}>Category</label>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
          {GOAL_CATS.map(({ label, icon: CatIcon, color }, idx) => {
            const active = category === label;
            return (
              <button key={label} type="button" onClick={() => setCategory(label)} className="gm-cat"
                style={{
                  background: active ? `${color}15` : (isDay ? "#EDE5CF" : "#1A1A1A"),
                  border: active ? `1.5px solid ${color}50` : `1px solid ${surfaceBorder}`,
                  borderRadius: 12, padding: "11px 6px",
                  display:"flex", flexDirection:"column", alignItems:"center", gap:5,
                  cursor:"pointer",
                  boxShadow: active ? `0 4px 14px ${color}25` : "none",
                  animation:`gm-cat-pop 0.22s ease both`, animationDelay:`${idx*0.03}s`,
                }}>
                <CatIcon size={16} color={active ? color : textMuted} strokeWidth={1.75} />
                <span style={{ fontFamily:"Inter", fontSize:10, color: active ? textPrimary : textMuted, fontWeight: active ? 700 : 400 }}>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Target amount ───────────────────────────── */}
      <div className="gm-row" style={{ marginBottom:16, animationDelay:"0.12s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
          <DollarSign size={13} color={textMuted} />
          <label style={labelStyle}>Target Amount (KES)</label>
        </div>
        <div style={{ position:"relative" }}>
          <span style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", color:catColor, fontFamily:"Inter", fontSize:13, fontWeight:700 }}>KES</span>
          <input type="number" inputMode="decimal" placeholder="0.00" value={target}
            onChange={e => setTarget(e.target.value)}
            style={{ ...inputStyle, paddingLeft:52, fontSize:18, fontWeight:700, color:catColor, border:`1.5px solid ${catColor}50` }} />
        </div>
      </div>

      {/* ── Starting amount ─────────────────────────── */}
      <div className="gm-row" style={{ marginBottom:16, animationDelay:"0.16s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
          <TrendingUp size={13} color={textMuted} />
          <label style={labelStyle}>Starting Amount (KES, optional)</label>
        </div>
        <input type="number" inputMode="decimal" placeholder="0" value={startAmt}
          onChange={e => setStartAmt(e.target.value)} style={inputStyle} />
      </div>

      {/* ── Progress preview ────────────────────────── */}
      {targetN > 0 && (
        <div className="gm-row" style={{ marginBottom:16, animationDelay:"0.18s", background:surfaceBg, border:`1px solid ${surfaceBorder}`, borderRadius:14, padding:"12px 14px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:7 }}>
            <span style={{ fontFamily:"Inter", fontSize:11, color:textMuted }}>Starting progress</span>
            <span style={{ fontFamily:"Inter", fontSize:11, color:catColor, fontWeight:700 }}>{Math.round(progress*100)}%</span>
          </div>
          <div style={{ height:6, borderRadius:999, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)", overflow:"hidden" }}>
            <div style={{ height:"100%", width:`${progress*100}%`, background:`linear-gradient(90deg,${catColor},${catColor}CC)`, borderRadius:999, transformOrigin:"left", animation:"gm-progress-in 0.5s ease both", animationDelay:"0.3s" }} />
          </div>
        </div>
      )}

      {/* ── Target date ─────────────────────────────── */}
      <div className="gm-row" style={{ marginBottom:20, animationDelay:"0.20s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:7 }}>
          <Calendar size={13} color={textMuted} />
          <label style={labelStyle}>Target Date (optional)</label>
        </div>
        <input type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} style={inputStyle} />
      </div>

      {/* ── Submit ──────────────────────────────────── */}
      <button onClick={submit} disabled={add.isPending} style={{
        width:"100%", height:52, borderRadius:14, border:"none",
        cursor: add.isPending ? "not-allowed" : "pointer",
        background: add.isPending ? (isDay ? "#D5CCB8" : "#2A2A2A") : `linear-gradient(135deg,${catColor},${catColor}CC)`,
        color: add.isPending ? textMuted : "#FFFFFF",
        fontFamily:"Inter", fontWeight:700, fontSize:15,
        display:"flex", alignItems:"center", justifyContent:"center", gap:8,
        boxShadow: add.isPending ? "none" : `0 4px 20px ${catColor}40`,
        transition:"all 0.2s ease",
      }}>
        {add.isPending ? "Creating…" : (<><Target size={16} /> Create Goal</>)}
      </button>
    </BottomSheet>
  );
}
