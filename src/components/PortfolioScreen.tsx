import { useState, useEffect } from "react";
import {
  Plus, ArrowUpRight, Clock, Wallet, Building2, Landmark,
  PieChart, Sparkles, TrendingUp, BarChart2, ShieldCheck,
  UserPlus, BookOpen, PlusCircle, MinusCircle, ChevronDown,
  ChevronUp, Target, Banknote, Pencil, Trash2, Check, X,
  Eye, EyeOff, TrendingDown, ChevronRight,
} from "lucide-react";
import { BottomNav } from "./BottomNav";
import { useAssets, useAddAsset, type Asset } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { AssetModal } from "./modals/AssetModal";
import {
  PartnerDetailModal, WaitlistModal,
  PARTNERS, type PartnerInfo,
} from "./modals/PartnerModals";
import { notify } from "@/lib/notify";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/hooks/useTheme";

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-KE");

// ─── Contextual screen pill — Portfolio tab ──────────────────────────────────
// "Mali Yako Inakua" = "Your wealth is growing" — ownership + growth signal.
// Uses MILIKI gold to reinforce the investment/wealth-building identity.
const PORTFOLIO_PILL = {
  label: "MALI YAKO INAKUA", emoji: "📈",
  accentColor: "#D4AF37",
  pillBg: "rgba(20,14,0,0.90)", pillBorder: "rgba(212,175,55,0.55)",
  pillTextColor: "#F4D06F", glowColor: "rgba(212,175,55,0.45)",
};

const GREETING_CSS = `
  @keyframes mg-char{from{opacity:0;transform:translateY(6px) scale(0.92);filter:blur(4px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}
  @keyframes mg-shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
  @keyframes mg-pulse-glow{0%,100%{opacity:0.5;transform:scaleX(0.85)}50%{opacity:1;transform:scaleX(1)}}
  @keyframes mg-pill-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}}
  @keyframes mg-sub-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
  @keyframes mg-emoji-bounce{0%,100%{transform:translateY(0) rotate(0deg)}30%{transform:translateY(-4px) rotate(-8deg)}60%{transform:translateY(-2px) rotate(5deg)}}
`;

function GreetingBlock({ title, subtitle, textPrimary, textMuted }: { title: string; subtitle?: string; textPrimary: string; textMuted: string }) {
  const [charsVisible, setCharsVisible] = useState(false);
  const pill = PORTFOLIO_PILL;
  useEffect(() => { const t = setTimeout(() => setCharsVisible(true), 80); return () => clearTimeout(t); }, []);
  const chars = title.split("");
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <style>{GREETING_CSS}</style>

      {/* ── Title leads — char-by-char ── */}
      <div aria-label={title} style={{ display: "flex", flexWrap: "wrap" as const, gap: 0, lineHeight: 1, marginBottom: 6 }}>
        {chars.map((ch, i) => (
          <span key={i} style={{
            fontFamily: "'Georgia', 'Times New Roman', serif",
            fontSize: 30, fontWeight: 700, letterSpacing: -0.5,
            color: i === chars.length - 1 ? pill.accentColor : textPrimary,
            opacity: charsVisible ? 1 : 0,
            animation: charsVisible ? "mg-char 0.42s cubic-bezier(0.22,1,0.36,1) both" : undefined,
            animationDelay: charsVisible ? `${0.14 + i * 0.046}s` : undefined,
          }}>
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>

      {/* ── Shimmer underline under the title ── */}
      <div style={{
        height: 2, borderRadius: 2,
        background: `linear-gradient(90deg, ${pill.glowColor}, ${pill.accentColor}, ${pill.glowColor})`,
        backgroundSize: "200% auto",
        animation: "mg-shimmer 2.5s linear infinite, mg-pulse-glow 3s ease-in-out infinite",
        marginBottom: 10, maxWidth: 80,
      }} />

      {/* ── Pill below as contextual tagline ── */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        background: pill.pillBg, border: `1.5px solid ${pill.pillBorder}`,
        borderRadius: 100, paddingLeft: 12, paddingRight: 8, paddingTop: 4, paddingBottom: 4,
        marginBottom: subtitle ? 7 : 0,
        animation: "mg-pill-in 0.45s cubic-bezier(0.34,1.56,0.64,1) both",
        animationDelay: "0.3s",
        boxShadow: `0 2px 14px ${pill.glowColor}`,
      }}>
        <span style={{
          fontFamily: "Inter, sans-serif", fontSize: 9, fontWeight: 800,
          letterSpacing: 1.8, textTransform: "uppercase" as const,
          color: pill.pillTextColor, lineHeight: 1,
        }}>{pill.label}</span>
        <span style={{
          fontSize: 13, display: "inline-block", lineHeight: 1,
          animation: "mg-emoji-bounce 2.4s ease-in-out 0.6s infinite",
        }}>{pill.emoji}</span>
      </div>

      {subtitle && (
        <p style={{
          fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 500,
          color: textMuted, lineHeight: 1.55,
          animation: "mg-sub-in 0.5s ease both", animationDelay: "0.6s",
        }}>{subtitle}</p>
      )}
    </div>
  );
}
// ────────────────────────────────────────────────────────────────────────────

const ASSET_CONFIG: Record<string, { icon: any; color: string; bg: string; border: string; gradient: string }> = {
  Savings:   { icon: Wallet,    color: "#12835C", bg: "rgba(34,197,94,0.08)",   border: "rgba(34,197,94,0.25)",   gradient: "linear-gradient(135deg, #0A1A0A, #111111)" },
  Stocks:    { icon: TrendingUp,color: "#8B6914", bg: "rgba(212,175,55,0.08)",  border: "rgba(212,175,55,0.25)",  gradient: "linear-gradient(135deg, #1A1200, #111111)" },
  Sacco:     { icon: Building2, color: "#2563EB", bg: "rgba(59,130,246,0.08)",  border: "rgba(59,130,246,0.25)",  gradient: "linear-gradient(135deg, #0A0A1A, #111111)" },
  "T-Bills": { icon: Landmark,  color: "#B45309", bg: "rgba(245,158,11,0.08)",  border: "rgba(245,158,11,0.25)",  gradient: "linear-gradient(135deg, #1A1100, #111111)" },
  Other:     { icon: Sparkles,  color: "#6A4AA8", bg: "rgba(168,132,255,0.08)", border: "rgba(168,132,255,0.25)", gradient: "linear-gradient(135deg, #0F0A1A, #111111)" },
};

const BUBBLE_COLORS = [
  "rgba(212,175,55,0.18)", "rgba(34,197,94,0.12)",
  "rgba(168,132,255,0.12)", "rgba(59,130,246,0.10)", "rgba(245,158,11,0.12)",
];

function RisingBubbles() {
  const bubbles = Array.from({ length: 12 }, (_, i) => ({
    id: i, left: `${8 + (i * 7.5) % 85}%`,
    size: 6 + (i * 3) % 14,
    delay: `${(i * 0.4) % 3}s`,
    duration: `${3 + (i * 0.5) % 3}s`,
    color: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
  }));
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 20, pointerEvents: "none" }}>
      <style>{`
        @keyframes rise {
          0%   { transform: translateY(0) scale(1); opacity: 0; }
          20%  { opacity: 1; }
          80%  { opacity: 0.6; }
          100% { transform: translateY(-120px) scale(0.6); opacity: 0; }
        }
      `}</style>
      {bubbles.map((b) => (
        <div key={b.id} style={{
          position: "absolute", bottom: -10, left: b.left,
          width: b.size, height: b.size, borderRadius: "50%",
          background: b.color,
          animation: `rise ${b.duration} ${b.delay} ease-in-out infinite`,
        }} />
      ))}
    </div>
  );
}

// ── Main screen ───────────────────────────────────────────────
// Same tile sizing as the Home hero card.
function tileFontSize(finalText: string): number {
  const n = finalText.length;
  if (n <= 11) return 12;
  if (n === 12) return 11;
  if (n === 13) return 10;
  if (n === 14) return 9;
  return 8;
}

export function PortfolioScreen() {
  useRequireAuth();
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const [modal, setModal] = useState(false);
  const [visible, setVisible] = useState(true); // default: SHOW
  const { data: assets = [] } = useAssets();

  const sumOf = (type: string) => assets.filter((a) => a.asset_type === type).reduce((s, a) => s + Number(a.current_value), 0);
  const total  = assets.reduce((s, a) => s + Number(a.current_value), 0);
  const mmf    = assets.filter((a) => a.asset_type === "T-Bills").reduce((s, a) => s + Number(a.current_value), 0);
  const ireit  = assets.filter((a) => a.asset_type === "Sacco").reduce((s, a) => s + Number(a.current_value), 0);
  const other  = assets.filter((a) => ["Other", "Savings", "Stocks"].includes(a.asset_type)).reduce((s, a) => s + Number(a.current_value), 0);

  const totalPurchase = assets.reduce((s, a) => s + Number(a.purchase_value ?? a.current_value), 0);
  const totalGain     = total - totalPurchase;
  const gainPct       = totalPurchase > 0 ? (totalGain / totalPurchase) * 100 : 0;
  const isPositive    = gainPct >= 0;

  const mmfCount   = assets.filter((a) => a.asset_type === "T-Bills").length;
  const ireitCount = assets.filter((a) => a.asset_type === "Sacco").length;

  const cardSurface = isDay ? "#FBF6E9" : "#111111";
  const cardBorder  = isDay ? "rgba(168,134,12,0.28)" : "rgba(212,175,55,0.12)";

  const blurVal = (strong?: boolean): React.CSSProperties =>
    visible ? {} : {
      filter: `blur(${strong ? 10 : 6}px)`,
      userSelect: "none",
      pointerEvents: "none",
      transition: "filter 0.3s ease",
    };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-start justify-between px-5 pt-2">
        <GreetingBlock
          title="My Portfolio"
          subtitle="Track everything you own."
          textPrimary={theme.textPrimary}
          textMuted={theme.textMuted}
        />
        <button
          onClick={() => setModal(true)}
          style={{
            width: 40, height: 40, borderRadius: 999,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "none", marginTop: 8, cursor: "pointer",
          }}
        >
          <Plus size={20} color="#0A0A0A" strokeWidth={2.5} />
        </button>
      </div>

      {/* ── How it works ── */}
      <div className="mx-5 mt-5" style={{ background: cardSurface, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: "14px 16px", fontFamily: "Inter", flexShrink: 0 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginBottom: 8 }}>How it works</p>
        {["Invest where you already do: NSE, your SACCO, bank or fund.", "Record it here with the + button.", "Tap an asset to update its value and track your progress."].map((step, i) => (
          <p key={step} style={{ display: "flex", gap: 8, fontSize: 12, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6 }}>
            <b style={{ color: theme.gold }}>{i + 1}</b>{step}
          </p>
        ))}
        <p style={{ fontSize: 11, fontWeight: 600, color: theme.textPrimary, marginTop: 8 }}>MILIKI only tracks. It does not hold or invest your money.</p>
      </div>

      {/* ── TOTAL PORTFOLIO VALUE CARD ──────────────────── */}
      <div className="mx-5 mt-5">
        <div style={{ background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)", border: "1px solid rgba(212,175,55,0.35)", borderRadius: 22, padding: 22, position: "relative", overflow: "hidden", fontFamily: "Inter" }}>
          <RisingBubbles />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div className="flex items-center justify-between">
              <p style={{ fontSize: 11, letterSpacing: 3, fontWeight: 700, color: "rgba(212,175,55,0.75)", textTransform: "uppercase" }}>Portfolio</p>
              <button onClick={() => setVisible((v) => !v)} className="flex items-center" style={{ gap: 5, background: "rgba(212,175,55,0.08)", border: "1px solid rgba(212,175,55,0.25)", borderRadius: 999, padding: "4px 11px", cursor: "pointer" }}>
                {visible ? <Eye size={11} color="#D4AF37" /> : <EyeOff size={11} color="#D4AF37" />}
                <span style={{ fontSize: 11, color: "#D4AF37", fontWeight: 700 }}>{visible ? "Hide" : "Show"}</span>
              </button>
            </div>
            <p style={{ fontSize: 17, fontWeight: 700, color: "#D4AF37", marginTop: 4 }}>Total Value</p>

            <div className="flex items-center justify-between" style={{ gap: 8, margin: "6px 0 16px" }}>
              <p style={{ fontSize: 30, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.2, ...blurVal(true) }}>{fmt(total)}</p>
              {totalPurchase > 0 && (
                <span className="flex items-center" style={{ gap: 3, fontSize: 11, fontWeight: 700, color: isPositive ? "#22C55E" : "#EF4444", ...blurVal() }}>
                  {isPositive ? <ArrowUpRight size={12} /> : <TrendingDown size={12} />}
                  {isPositive ? "+" : ""}{gainPct.toFixed(1)}%
                </span>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
              {[
                { label: "Savings", value: fmt(sumOf("Savings")), color: "#22C55E", Icon: Wallet },
                { label: "Stocks",  value: fmt(sumOf("Stocks")),  color: "#D4AF37", Icon: TrendingUp },
                { label: "SACCO",   value: fmt(ireit),            color: "#C9B5F5", Icon: Building2 },
                { label: "T-Bills", value: fmt(mmf),              color: "#FBBF24", Icon: Landmark },
                { label: "Other",   value: fmt(sumOf("Other")),   color: "#93C5FD", Icon: Sparkles },
                { label: "Assets",  value: String(assets.length), color: "#FFFFFF", Icon: PieChart },
              ].map((item) => (
                <div key={item.label} style={{ minWidth: 0, background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "10px 8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: 4, marginBottom: 5 }}>
                    <item.Icon size={9} color={item.color} style={{ opacity: 0.7 }} />
                    <p style={{ fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.7)" }}>{item.label}</p>
                  </div>
                  <p style={{ fontSize: tileFontSize(item.value), fontWeight: 700, color: item.color, lineHeight: "16px", height: 16, whiteSpace: "nowrap", overflow: "hidden", ...blurVal(true) }}>{item.value}</p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>

      {/* ── Assets section ──────────────────────────────── */}
      {assets.length === 0 ? (
        <div className="px-5 mt-5">
          <div style={{
            background: cardSurface,
            border: `1px solid ${cardBorder}`,
            borderRadius: 20, padding: 24,
            display: "flex", flexDirection: "column",
            alignItems: "center", textAlign: "center",
          }}>
            <PieChart size={36} color="#D4AF37" opacity={0.3} strokeWidth={1.5} />
            <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginTop: 10 }}>
              No assets tracked yet.
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, marginTop: 5, maxWidth: 240, lineHeight: 1.6 }}>
              Add your savings, shares, SACCO or T-Bills. Log money market funds under Other.
            </p>
            <button
              onClick={() => setModal(true)}
              style={{
                marginTop: 14,
                background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700,
                fontSize: 13, borderRadius: 12, padding: "10px 24px",
                border: "none", cursor: "pointer",
              }}
            >
              Add Your First Asset
            </button>
          </div>
        </div>
      ) : (
        <div className="px-5 mt-5">
          <p style={{ fontFamily: "Inter", fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginBottom: 10 }}>
            Your assets
          </p>
          <div className="flex flex-col gap-3">
            {assets.map((a) => <AssetCard key={a.id} asset={a} theme={theme} />)}
          </div>
        </div>
      )}

      <PartnersSection theme={theme} />
      <AssetModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}

// ── Asset Card ───────────────────────────────────────────────
function AssetCard({ asset, theme }: { asset: Asset; theme: ReturnType<typeof useTheme> }) {
  const isDay = theme.mode === "day";
  const config = ASSET_CONFIG[asset.asset_type] ?? ASSET_CONFIG.Other;
  const Icon = config.icon;
  const [expanded, setExpanded]   = useState(false);
  const [action, setAction]       = useState<"add" | "withdraw" | null>(null);
  const [amount, setAmount]       = useState("");
  const [saving, setSaving]       = useState(false);
  const [editMode, setEditMode]   = useState<"rename" | "delete" | null>(null);
  const [newName, setNewName]     = useState(asset.name);
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => { setNewName(asset.name); }, [asset.name]);

  const handleAction = async () => {
    const val = parseFloat(amount);
    if (!val || val <= 0) return notify.warning("Enter a valid amount");
    const current  = Number(asset.current_value);
    const newValue = action === "add" ? current + val : Math.max(0, current - val);
    if (action === "withdraw" && val > current) return notify.warning("Withdrawal exceeds current value");
    setSaving(true);
    try {
      const { error } = await supabase.from("assets").update({ current_value: newValue }).eq("id", asset.id);
      if (error) throw error;
      notify.success(action === "add" ? "Funds added successfully" : "Withdrawal recorded");
      setAction(null); setAmount(""); window.location.reload();
    } catch (e: any) { notify.warning(e.message ?? "Could not update asset"); }
    finally { setSaving(false); }
  };

  const handleRename = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return notify.warning("Name cannot be empty");
    if (trimmed === asset.name) { setEditMode(null); return; }
    setEditSaving(true);
    try {
      const { error } = await supabase.from("assets").update({ name: trimmed }).eq("id", asset.id);
      if (error) throw error;
      notify.success("Asset renamed"); window.location.reload();
    } catch (e: any) { notify.warning(e.message ?? "Could not rename asset"); }
    finally { setEditSaving(false); }
  };

  const handleDelete = async () => {
    setEditSaving(true);
    try {
      const { error } = await supabase.from("assets").delete().eq("id", asset.id);
      if (error) throw error;
      notify.success("Asset deleted"); window.location.reload();
    } catch (e: any) { notify.warning(e.message ?? "Could not delete asset"); }
    finally { setEditSaving(false); }
  };

  const divider  = isDay ? "rgba(0,0,0,0.06)" : "rgba(168,134,12,0.18)";
  const inputBg  = isDay ? "#FFFFFF" : "#1A1A1A";

  return (
    <div style={{
      background: isDay ? "#FBF6E9" : "#111111",
      border: `1px solid ${config.border}`,
      borderRadius: 18, overflow: "hidden",
      transition: "all 0.3s ease",
    }}>
      <div style={{ padding: 18 }}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div style={{
              width: 40, height: 40, borderRadius: "50%",
              background: config.bg, border: `1px solid ${config.border}`,
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              <Icon size={18} color={config.color} strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 14, color: theme.textPrimary, fontWeight: 700 }}>
                {asset.name}
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted, letterSpacing: 1, marginTop: 2 }}>
                {asset.asset_type.toUpperCase()} · Manual
              </p>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontFamily: "Inter", fontSize: 18, color: config.color, fontWeight: 700 }}>
              {fmt(Number(asset.current_value))}
            </p>
            <button
              onClick={() => { setExpanded(!expanded); setAction(null); setEditMode(null); setNewName(asset.name); }}
              style={{ background: "none", border: "none", cursor: "pointer", padding: "4px 0", display: "flex", alignItems: "center", gap: 3, marginLeft: "auto" }}
            >
              <span style={{ fontFamily: "Inter", fontSize: 10, color: theme.textMuted }}>
                {expanded ? "Less" : "Manage"}
              </span>
              {expanded ? <ChevronUp size={12} color={theme.textMuted} /> : <ChevronDown size={12} color={theme.textMuted} />}
            </button>
          </div>
        </div>

        {asset.notes && (
          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 10 }}>
            {asset.notes}
          </p>
        )}

        {asset.purchase_value && Number(asset.purchase_value) > 0 && (
          <div style={{
            marginTop: 10, background: "rgba(168,134,12,0.07)",
            borderRadius: 8, padding: "8px 12px",
            display: "flex", justifyContent: "space-between",
          }}>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted }}>Purchase value</span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: theme.textPrimary, fontWeight: 600 }}>
              {fmt(Number(asset.purchase_value))}
            </span>
          </div>
        )}
      </div>

      {expanded && (
        <div>
          <div style={{ height: 1, background: divider }} />

          {/* Action buttons */}
          <div style={{ display: "flex" }}>
            <button
              onClick={() => { setAction(action === "add" ? null : "add"); setAmount(""); setEditMode(null); }}
              style={{
                flex: 1, padding: "12px 0",
                background: action === "add" ? config.bg : "transparent",
                border: "none", borderRight: `1px solid ${divider}`,
                color: config.color,
                fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <PlusCircle size={14} /> Add Funds
            </button>
            <button
              onClick={() => { setAction(action === "withdraw" ? null : "withdraw"); setAmount(""); setEditMode(null); }}
              style={{
                flex: 1, padding: "12px 0",
                background: action === "withdraw" ? "rgba(239,68,68,0.08)" : "transparent",
                border: "none", borderRight: `1px solid ${divider}`,
                color: action === "withdraw" ? "#EF4444" : theme.textMuted,
                fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <MinusCircle size={14} /> Withdraw
            </button>
            <button
              onClick={() => { setAction(null); setAmount(""); setEditMode(editMode ? null : "rename"); setNewName(asset.name); }}
              style={{
                flex: 1, padding: "12px 0",
                background: editMode ? "rgba(212,175,55,0.08)" : "transparent",
                border: "none",
                color: editMode ? "#D4AF37" : theme.textMuted,
                fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <Pencil size={14} /> Edit
            </button>
          </div>


          {action && (
            <div style={{
              padding: "14px 16px",
              background: action === "add" ? config.bg : "rgba(239,68,68,0.04)",
              borderTop: `1px solid ${divider}`,
            }}>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>
                {action === "add"
                  ? "How much are you adding to this asset?"
                  : "How much are you withdrawing from this asset?"}
              </p>
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <span style={{
                    position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
                    fontFamily: "Inter", fontSize: 11,
                    color: action === "add" ? config.color : "#EF4444", fontWeight: 600,
                  }}>KES</span>
                  <input
                    type="number" value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0" autoFocus
                    style={{
                      width: "100%", background: inputBg,
                      border: `1px solid ${action === "add" ? config.border : "rgba(239,68,68,0.3)"}`,
                      borderRadius: 10, padding: "10px 12px 10px 42px",
                      fontFamily: "Inter", fontSize: 13, color: theme.textPrimary,
                      outline: "none", boxSizing: "border-box",
                    }}
                  />
                </div>
                <button
                  onClick={handleAction} disabled={saving}
                  style={{
                    background: action === "add"
                      ? `linear-gradient(135deg, ${config.color}, ${config.color}99)`
                      : "linear-gradient(135deg, #EF4444, #DC2626)",
                    border: "none", borderRadius: 10, padding: "10px 18px",
                    fontFamily: "Inter", fontSize: 13, fontWeight: 700,
                    color: "#0A0A0A", cursor: saving ? "not-allowed" : "pointer",
                  }}
                >
                  {saving ? "..." : action === "add" ? "Add" : "Withdraw"}
                </button>
              </div>
            </div>
          )}

          {editMode && (
            <div style={{ borderTop: "1px solid rgba(212,175,55,0.12)", background: "rgba(212,175,55,0.04)" }}>
              {/* Rename */}
              <div style={{ padding: "14px 16px", borderBottom: `1px solid ${divider}` }}>
                <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 1.5, marginBottom: 10 }}>
                  RENAME ASSET
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text" value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    autoFocus maxLength={50}
                    style={{
                      flex: 1, background: inputBg,
                      border: "1px solid rgba(212,175,55,0.3)",
                      borderRadius: 10, padding: "10px 12px",
                      fontFamily: "Inter", fontSize: 13, color: theme.textPrimary, outline: "none",
                    }}
                  />
                  <button
                    onClick={handleRename} disabled={editSaving}
                    style={{
                      background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                      border: "none", borderRadius: 10,
                      width: 42, height: 42, flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: editSaving ? "not-allowed" : "pointer",
                    }}
                  >
                    {editSaving
                      ? <span style={{ fontFamily: "Inter", fontSize: 11, color: "#0A0A0A", fontWeight: 700 }}>...</span>
                      : <Check size={16} color="#0A0A0A" strokeWidth={2.5} />}
                  </button>
                </div>
              </div>

              {/* Delete */}
              <div style={{ padding: "14px 16px" }}>
                <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(239,68,68,0.6)", letterSpacing: 1.5, marginBottom: 10 }}>
                  DELETE ASSET
                </p>
                {editMode !== "delete" ? (
                  <button
                    onClick={() => setEditMode("delete")}
                    style={{
                      width: "100%", height: 42, borderRadius: 10,
                      background: "transparent", border: "1px solid rgba(239,68,68,0.3)",
                      color: "#EF4444", fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                      cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    }}
                  >
                    <Trash2 size={14} /> Delete This Asset
                  </button>
                ) : (
                  <div>
                    <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, marginBottom: 10, lineHeight: 1.5 }}>
                      This will permanently delete{" "}
                      <span style={{ color: theme.textPrimary, fontWeight: 600 }}>{asset.name}</span>.
                      This cannot be undone.
                    </p>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => setEditMode("rename")}
                        style={{
                          flex: 1, height: 42, borderRadius: 10,
                          background: "transparent", border: "1px solid rgba(168,134,12,0.3)",
                          color: theme.textMuted, fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}
                      >
                        <X size={14} /> Cancel
                      </button>
                      <button
                        onClick={handleDelete} disabled={editSaving}
                        style={{
                          flex: 1, height: 42, borderRadius: 10,
                          background: "linear-gradient(135deg, #EF4444, #DC2626)",
                          border: "none", color: "#FFFFFF",
                          fontFamily: "Inter", fontSize: 12, fontWeight: 700,
                          cursor: editSaving ? "not-allowed" : "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}
                      >
                        <Trash2 size={14} /> {editSaving ? "Deleting..." : "Yes, Delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Partners Section ─────────────────────────────────────────

const PROVIDERS = [
  { key: "etica",     name: "Etica Capital", type: "Money market fund", logo: "/1782389024011.jpg" },
  { key: "oldmutual", name: "Old Mutual",    type: "Money market fund", logo: "/1782389105336.jpg" },
  { key: "vuka",      name: "Vuka by Acorn", type: "Income REIT",       logo: "/1782389049135.jpg" },
] as const;

function PartnersSection({ theme }: { theme: ReturnType<typeof useTheme> }) {
  const [detailKey, setDetailKey] = useState<keyof typeof PARTNERS | null>(null);
  const [waitlist, setWaitlist]   = useState<{
    key: keyof typeof PARTNERS; type: "create_account" | "invest_now";
  } | null>(null);

  const partner: PartnerInfo | null         = detailKey ? PARTNERS[detailKey] : null;
  const waitlistPartner: PartnerInfo | null = waitlist ? PARTNERS[waitlist.key] : null;

  const isDay = theme.mode === "day";
  const edge = isDay ? "rgba(168,134,12,0.28)" : "rgba(212,175,55,0.12)";
  const card = { background: isDay ? "#FBF6E9" : "#111111", border: `1px solid ${edge}`, borderRadius: 20, overflow: "hidden" as const };

  return (
    <div className="px-5 mt-6" style={{ fontFamily: "Inter" }}>
      <div style={card}>
        <div className="flex items-center justify-between" style={{ padding: "16px 16px 6px", gap: 8 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary }}>Investment hub</h2>
          <span style={{ fontSize: 11, fontWeight: 700, color: theme.gold, border: `1px solid ${edge}`, background: "rgba(212,175,55,0.12)", borderRadius: 999, padding: "3px 10px", whiteSpace: "nowrap" }}>Coming soon</span>
        </div>
        <p style={{ fontSize: 12, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6, padding: "0 16px 12px" }}>
          These are providers we want to work with. No partnership is confirmed yet.
        </p>
        {PROVIDERS.map((p) => (
          <button key={p.key} onClick={() => setDetailKey(p.key as keyof typeof PARTNERS)} className="flex items-center" style={{ width: "100%", gap: 12, padding: "12px 16px", background: "transparent", border: "none", borderTop: `1px solid ${edge}`, cursor: "pointer", textAlign: "left" }}>
            <img src={p.logo} alt="" style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: theme.textPrimary }}>{p.name}</span>
              <span style={{ display: "block", fontSize: 11, fontWeight: 600, color: theme.textMuted, marginTop: 2 }}>{p.type}</span>
            </span>
            <ChevronRight size={15} color={theme.gold} style={{ flexShrink: 0 }} />
          </button>
        ))}
      </div>

      <div className="flex items-start" style={{ gap: 8, padding: "14px 4px 24px" }}>
        <ShieldCheck size={14} color={theme.gold} style={{ flexShrink: 0, marginTop: 2 }} />
        <p style={{ fontSize: 11, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6 }}>
          Listing a provider does not mean a partnership has been agreed or that the provider endorses MILIKI. Logos belong to their owners. This is not investment advice.
        </p>
      </div>

      <PartnerDetailModal
        open={!!partner}
        onClose={() => setDetailKey(null)}
        partner={partner}
        onJoinWaitlist={() => detailKey && setWaitlist({ key: detailKey, type: "create_account" })}
      />
      <WaitlistModal
        open={!!waitlistPartner}
        onClose={() => setWaitlist(null)}
        partner={waitlistPartner}
        interestType={waitlist?.type ?? "create_account"}
      />
    </div>
  );
}
