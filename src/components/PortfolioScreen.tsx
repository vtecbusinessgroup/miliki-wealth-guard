import { useState, useEffect } from "react";
import {
  Plus, ArrowUpRight, Clock, Wallet, Building2, Landmark,
  PieChart, Sparkles, TrendingUp, BarChart2, ShieldCheck,
  UserPlus, BookOpen, PlusCircle, MinusCircle, ChevronDown,
  ChevronUp, Target, Banknote, Pencil, Trash2, Check, X,
  Eye, EyeOff, TrendingDown,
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

const ASSET_CONFIG: Record<string, { icon: any; color: string; bg: string; border: string; gradient: string }> = {
  Savings:  { icon: Wallet,    color: "#22C55E", bg: "rgba(34,197,94,0.08)",  border: "rgba(34,197,94,0.25)",  gradient: "linear-gradient(135deg, #0A1A0A, #111111)" },
  Stocks:   { icon: TrendingUp,color: "#D4AF37", bg: "rgba(212,175,55,0.08)", border: "rgba(212,175,55,0.25)", gradient: "linear-gradient(135deg, #1A1200, #111111)" },
  Sacco:    { icon: Building2, color: "#3B82F6", bg: "rgba(59,130,246,0.08)", border: "rgba(59,130,246,0.25)", gradient: "linear-gradient(135deg, #0A0A1A, #111111)" },
  "T-Bills":{ icon: Landmark,  color: "#F59E0B", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.25)", gradient: "linear-gradient(135deg, #1A1100, #111111)" },
  Other:    { icon: Sparkles,  color: "#A884FF", bg: "rgba(168,132,255,0.08)",border: "rgba(168,132,255,0.25)",gradient: "linear-gradient(135deg, #0F0A1A, #111111)" },
};

const BUBBLE_COLORS = ["rgba(212,175,55,0.18)","rgba(34,197,94,0.12)","rgba(168,132,255,0.12)","rgba(59,130,246,0.10)","rgba(245,158,11,0.12)"];

function RisingBubbles() {
  const bubbles = Array.from({ length: 12 }, (_, i) => ({
    id: i, left: `${8 + (i * 7.5) % 85}%`,
    size: 6 + (i * 3) % 14, delay: `${(i * 0.4) % 3}s`,
    duration: `${3 + (i * 0.5) % 3}s`, color: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
  }));
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 20, pointerEvents: "none" }}>
      <style>{`@keyframes rise { 0%{transform:translateY(0) scale(1);opacity:0} 20%{opacity:1} 80%{opacity:0.6} 100%{transform:translateY(-120px) scale(0.6);opacity:0} }`}</style>
      {bubbles.map((b) => (
        <div key={b.id} style={{ position: "absolute", bottom: -10, left: b.left, width: b.size, height: b.size, borderRadius: "50%", background: b.color, animation: `rise ${b.duration} ${b.delay} ease-in-out infinite` }} />
      ))}
    </div>
  );
}

export function PortfolioScreen() {
  useRequireAuth();
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const [modal, setModal] = useState(false);
  const [visible, setVisible] = useState(false);
  const { data: assets = [] } = useAssets();

  const total = assets.reduce((s, a) => s + Number(a.current_value), 0);

  // MMFs — T-Bills asset type
  const mmf = assets.filter((a) => a.asset_type === "T-Bills").reduce((s, a) => s + Number(a.current_value), 0);
  // I-REITs — Sacco asset type
  const ireit = assets.filter((a) => a.asset_type === "Sacco").reduce((s, a) => s + Number(a.current_value), 0);
  // Other — everything else
  const other = assets.filter((a) => ["Other","Savings","Stocks"].includes(a.asset_type)).reduce((s, a) => s + Number(a.current_value), 0);

  // Gain calculation — compare current vs purchase
  const totalPurchase = assets.reduce((s, a) => s + Number(a.purchase_value ?? a.current_value), 0);
  const totalGain = total - totalPurchase;
  const gainPct = totalPurchase > 0 ? ((totalGain / totalPurchase) * 100) : 0;
  const isPositive = gainPct >= 0;

  // Asset count breakdown
  const mmfCount = assets.filter((a) => a.asset_type === "T-Bills").length;
  const ireitCount = assets.filter((a) => a.asset_type === "Sacco").length;

  const cardSurface = isDay ? "#FFFFFF" : "#111111";
  const cardBorder  = isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)";

  // Blur helper
  const blurStyle = (value: string): React.CSSProperties => visible
    ? { fontFamily: "Inter" }
    : {
        filter: "blur(8px)",
        userSelect: "none",
        pointerEvents: "none",
        transition: "filter 0.3s ease",
      };

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto pb-20 animate-fade-in"
      style={{ paddingTop: 20, background: theme.pageBg, transition: "background 0.3s ease" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, letterSpacing: 2 }}>KARIBU,</p>
          <h1 className="font-display" style={{ fontSize: 26, color: theme.textPrimary, fontWeight: 700, marginTop: 4 }}>My Portfolio</h1>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: theme.textMuted, marginTop: 4 }}>Track everything you own.</p>
        </div>
        <button onClick={() => setModal(true)} style={{ width: 40, height: 40, borderRadius: 999, background: "linear-gradient(135deg, #D4AF37, #A8860C)", display: "flex", alignItems: "center", justifyContent: "center", border: "none", marginTop: 8, cursor: "pointer" }}>
          <Plus size={20} color="#0A0A0A" strokeWidth={2.5} />
        </button>
      </div>

{/* ── TOTAL PORTFOLIO VALUE CARD ─────────────────────── */}
      <div className="mx-5 mt-6" style={{ position: "relative" }}>
        <div style={{
          background: "linear-gradient(145deg, #1C1A00 0%, #1A1200 40%, #0D0C00 100%)",
          border: "1px solid rgba(212,175,55,0.35)",
          borderRadius: 20, padding: "18px 20px",
          position: "relative", overflow: "hidden",
          boxShadow: "0 8px 40px rgba(212,175,55,0.10), inset 0 1px 0 rgba(212,175,55,0.15)",
        }}>
          <RisingBubbles />
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.7), transparent)" }} />

          <div style={{ position: "relative", zIndex: 1 }}>

            {/* Row 1 — label + toggle */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <p style={{ fontFamily: "Inter", fontSize: 9, color: "rgba(212,175,55,0.6)", letterSpacing: 3 }}>
                TOTAL PORTFOLIO VALUE
              </p>
              <button
                onClick={() => setVisible((v) => !v)}
                style={{
                  background: "rgba(212,175,55,0.08)",
                  border: "1px solid rgba(212,175,55,0.2)",
                  borderRadius: 20, padding: "3px 9px",
                  display: "flex", alignItems: "center", gap: 4,
                  cursor: "pointer",
                }}
              >
                {visible
                  ? <Eye size={10} color="#D4AF37" />
                  : <EyeOff size={10} color="#D4AF37" />}
                <span style={{ fontFamily: "Inter", fontSize: 9, color: "#D4AF37", fontWeight: 600, letterSpacing: 0.5 }}>
                  {visible ? "HIDE" : "SHOW"}
                </span>
              </button>
            </div>

            {/* Row 2 — value + gain on same line */}
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 4 }}>
              <p
                className="font-display"
                style={{
                  fontSize: 30, color: "#D4AF37", fontWeight: 700, lineHeight: 1,
                  ...(visible ? {} : { filter: "blur(10px)", userSelect: "none", pointerEvents: "none", transition: "filter 0.3s ease" }),
                }}
              >
                {fmt(total)}
              </p>

              {/* Gain chip — inline right */}
              {totalPurchase > 0 && (
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: 4,
                  background: isPositive ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
                  border: `1px solid ${isPositive ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)"}`,
                  borderRadius: 999, padding: "3px 9px",
                  ...(visible ? {} : { filter: "blur(6px)", userSelect: "none", transition: "filter 0.3s ease" }),
                }}>
                  {isPositive
                    ? <ArrowUpRight size={10} color="#22C55E" />
                    : <TrendingDown size={10} color="#EF4444" />}
                  <span style={{ fontFamily: "Inter", fontSize: 10, color: isPositive ? "#22C55E" : "#EF4444", fontWeight: 600 }}>
                    {isPositive ? "+" : ""}{gainPct.toFixed(1)}%
                  </span>
                </div>
              )}

              {/* Fallback when no purchase value */}
              {totalPurchase === 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={10} color="#555555" />
                  <span style={{ fontFamily: "Inter", fontSize: 10, color: "#555555" }}>Updated just now</span>
                </div>
              )}
            </div>

            {/* Row 3 — timestamp + total gain (compact) */}
            {totalPurchase > 0 && (
              <div style={{
                display: "flex", alignItems: "center", gap: 8, marginBottom: 12,
                ...(visible ? {} : { filter: "blur(6px)", userSelect: "none", transition: "filter 0.3s ease" }),
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={10} color="#555555" />
                  <span style={{ fontFamily: "Inter", fontSize: 10, color: "#555555" }}>Updated just now</span>
                </div>
                <span style={{ color: "#333", fontSize: 10 }}>·</span>
                <span style={{ fontFamily: "Inter", fontSize: 10, color: isPositive ? "#22C55E" : "#EF4444", fontWeight: 500 }}>
                  {isPositive ? "+" : ""}{fmt(Math.abs(totalGain))} total {isPositive ? "gain" : "loss"}
                </span>
              </div>
            )}

            {!totalPurchase && <div style={{ marginBottom: 12 }} />}

            <div style={{ height: 1, background: "rgba(212,175,55,0.1)", marginBottom: 12 }} />

            {/* Row 4 — MMFs / I-REITs / Other — compact */}
            <div className="grid grid-cols-3 gap-2" style={{ marginBottom: total > 0 ? 10 : 0 }}>
              {[
                {
                  label: "MMFs", value: fmt(mmf), color: "#22C55E",
                  hint: mmfCount > 0 ? `${mmfCount} holding${mmfCount > 1 ? "s" : ""}` : "Etica · Old Mutual",
                  ...(visible ? {} : { filter: "blur(8px)", userSelect: "none", transition: "filter 0.3s ease" }),
                },
                {
                  label: "I-REITs", value: fmt(ireit), color: "#A884FF",
                  hint: ireitCount > 0 ? `${ireitCount} holding${ireitCount > 1 ? "s" : ""}` : "Vuka by Acorn",
                  ...(visible ? {} : { filter: "blur(8px)", userSelect: "none", transition: "filter 0.3s ease" }),
                },
                {
                  label: "OTHER", value: fmt(other), color: "#D4AF37",
                  hint: "Manual assets",
                  ...(visible ? {} : { filter: "blur(8px)", userSelect: "none", transition: "filter 0.3s ease" }),
                },
              ].map((p) => (
                <div key={p.label} style={{
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: 10, padding: "8px 6px",
                  border: "1px solid rgba(255,255,255,0.05)",
                  textAlign: "center",
                }}>
                  <p style={{ fontFamily: "Inter", fontSize: 8, color: "rgba(255,255,255,0.3)", letterSpacing: 1.5 }}>
                    {p.label}
                  </p>
                  <p style={{
                    fontFamily: "Inter", fontSize: 12, color: p.color, fontWeight: 700, margin: "3px 0 2px",
                    ...(visible ? {} : { filter: "blur(8px)", userSelect: "none", transition: "filter 0.3s ease" }),
                  }}>
                    {p.value}
                  </p>
                  <p style={{ fontFamily: "Inter", fontSize: 8, color: "rgba(255,255,255,0.18)" }}>
                    {p.hint}
                  </p>
                </div>
              ))}
            </div>

            {/* Row 5 — Allocation bar (only when assets exist) */}
            {total > 0 && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontFamily: "Inter", fontSize: 8, color: "rgba(255,255,255,0.25)", letterSpacing: 1.5 }}>
                    ALLOCATION
                  </span>
                  <span style={{ fontFamily: "Inter", fontSize: 8, color: "rgba(255,255,255,0.25)", letterSpacing: 1.5 }}>
                    {assets.length} ASSET{assets.length !== 1 ? "S" : ""}
                  </span>
                </div>
                <div style={{
                  height: 5, background: "rgba(255,255,255,0.06)",
                  borderRadius: 99, overflow: "hidden", display: "flex",
                }}>
                  {mmf > 0 && <div style={{ width: `${(mmf / total) * 100}%`, height: "100%", background: "#22C55E", opacity: 0.8 }} />}
                  {ireit > 0 && <div style={{ width: `${(ireit / total) * 100}%`, height: "100%", background: "#A884FF", opacity: 0.8 }} />}
                  {other > 0 && <div style={{ width: `${(other / total) * 100}%`, height: "100%", background: "#D4AF37", opacity: 0.8 }} />}
                </div>
                {/* Legend — inline horizontal */}
                <div style={{ display: "flex", gap: 10, marginTop: 5 }}>
                  {[
                    { color: "#22C55E", label: "MMFs", pct: Math.round((mmf / total) * 100) },
                    { color: "#A884FF", label: "I-REITs", pct: Math.round((ireit / total) * 100) },
                    { color: "#D4AF37", label: "Other", pct: Math.round((other / total) * 100) },
                  ].filter((l) => l.pct > 0).map((l) => (
                    <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: l.color }} />
                      <span style={{ fontFamily: "Inter", fontSize: 8, color: "rgba(255,255,255,0.3)" }}>
                        {l.label} {l.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
<PartnersSection theme={theme} />
     </div>
       );
      }

// ── Partners Section ─────────────────────────────────────────
function CategoryPill({ Icon, label, color, bg, border }: { Icon: any; label: string; color: string; bg: string; border: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, background: bg, border: `1px solid ${border}`, borderRadius: 999, padding: "6px 14px", alignSelf: "flex-start", marginBottom: 16 }}>
      <Icon size={14} color={color} />
      <span style={{ fontFamily: "Inter", fontSize: 10, color, letterSpacing: 2, fontWeight: 600 }}>{label}</span>
    </div>
  );
}

function ComingSoonBadge() {
  return <span style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", color: "#D4AF37", fontFamily: "Inter", fontSize: 9, fontWeight: 700, letterSpacing: 1, borderRadius: 999, padding: "3px 10px" }}>COMING SOON</span>;
}

function PartnerActionButton({ icon: Icon, label, showBadge, variant = "gold", onClick }: { icon: any; label: string; showBadge?: boolean; variant?: "gold" | "white"; onClick: () => void }) {
  const isGold = variant === "gold";
  return (
    <button onClick={onClick} style={{ width: "100%", height: 42, borderRadius: 10, background: "transparent", border: isGold ? "1px solid rgba(212,175,55,0.4)" : "1px solid rgba(255,255,255,0.1)", color: isGold ? "#D4AF37" : "#FFFFFF", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, position: "relative", padding: "0 14px" }}>
      <Icon size={14} color={isGold ? "#D4AF37" : "#FFFFFF"} />
      <span style={{ flex: 1, textAlign: "center" }}>{label}</span>
      {showBadge && <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "1px solid rgba(212,175,55,0.3)", color: "#D4AF37", fontFamily: "Inter", fontSize: 9, fontWeight: 700, borderRadius: 999, padding: "2px 8px", letterSpacing: 0.5 }}>COMING SOON</span>}
    </button>
  );
}

function PartnerCard({ bg, border, divider, avatarBg, avatarText, avatarColor, logoSrc, name, subtitle, stats, description, extra, partnerKey, onOpenDetail, onOpenWaitlist, theme }: any) {
  return (
    <div style={{ background: bg, border, borderRadius: 16, padding: 20, marginBottom: 12 }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center" style={{ gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: avatarBg, color: avatarColor, fontFamily: "Inter", fontWeight: 700, fontSize: avatarText.length > 2 ? 11 : 15, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
            {logoSrc ? <img src={logoSrc} alt={`${name} logo`} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : avatarText}
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 15, color: "#FFFFFF", fontWeight: 700 }}>{name}</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>{subtitle}</p>
          </div>
        </div>
        <ComingSoonBadge />
      </div>
      <div style={{ height: 1, background: divider, margin: "14px 0" }} />
      <div className="flex">
        {stats.map((s: any, i: number) => (
          <div key={s.label} style={{ flex: 1, textAlign: "center", borderLeft: i > 0 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
            <p style={{ fontFamily: "Inter", fontSize: 9, color: "#555555", letterSpacing: 1 }}>{s.label}</p>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: s.valueColor, fontWeight: 700, marginTop: 4 }}>{s.value}</p>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 12 }}>{description}</p>
      {extra}
      <div style={{ marginTop: 14 }}>
        <PartnerActionButton icon={UserPlus} label="Create Account" showBadge onClick={() => onOpenWaitlist(partnerKey, "create_account")} />
        <PartnerActionButton icon={TrendingUp} label="Invest Now" showBadge onClick={() => onOpenWaitlist(partnerKey, "invest_now")} />
        <PartnerActionButton icon={BookOpen} label="Explore More" variant="white" onClick={() => onOpenDetail(partnerKey)} />
      </div>
    </div>
  );
}

function PartnersSection({ theme }: { theme: ReturnType<typeof useTheme> }) {
  const [detailKey, setDetailKey] = useState<keyof typeof PARTNERS | null>(null);
  const [waitlist, setWaitlist]   = useState<{ key: keyof typeof PARTNERS; type: "create_account" | "invest_now" } | null>(null);
  const partner: PartnerInfo | null = detailKey ? PARTNERS[detailKey] : null;
  const waitlistPartner: PartnerInfo | null = waitlist ? PARTNERS[waitlist.key] : null;
  const openWaitlist = (key: keyof typeof PARTNERS, type: "create_account" | "invest_now") => setWaitlist({ key, type });

  return (
    <div className="px-5 mt-8">
      <div style={{ background: "linear-gradient(145deg, #1C1A00, #0D0C00)", border: "1px solid rgba(212,175,55,0.2)", borderRadius: 18, padding: 20, marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Target size={16} color="#D4AF37" />
          </div>
          <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 2 }}>INVESTMENT HUB</span>
        </div>
        <h2 className="font-display" style={{ fontSize: 20, color: "#FFFFFF", fontWeight: 700, marginBottom: 6 }}>Your Wealth, Working For You</h2>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.7 }}>MILIKI is building a fully integrated investment marketplace. Below are our regulated partners — stay connected and be first to invest when we launch.</p>
        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            { icon: TrendingUp, text: "Money Market Funds — Q3 2026", color: "#22C55E" },
            { icon: Building2,  text: "I-REITs — Q4 2026",            color: "#A884FF" },
            { icon: Banknote,   text: "Direct Investing — 2027",       color: "#D4AF37" },
          ].map(({ icon: Icon, text, color }) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={12} color={color} />
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>{text}</span>
            </div>
          ))}
        </div>
      </div>

      <CategoryPill Icon={TrendingUp} label="MONEY MARKET FUNDS" color="#22C55E" bg="rgba(34,197,94,0.1)" border="rgba(34,197,94,0.2)" />
      <PartnerCard bg="linear-gradient(135deg, #0A1A0A, #111111)" border="1px solid rgba(34,197,94,0.3)" divider="rgba(34,197,94,0.1)" avatarBg="#1A3A1A" avatarText="EC" avatarColor="#22C55E" logoSrc="/1782389024011.jpg" name="Etica Capital" subtitle="Money Market Fund" stats={[{ label: "ANNUAL RETURN", value: "10 - 12%", valueColor: "#22C55E" }, { label: "MIN. INVEST", value: "KES 100", valueColor: "#FFFFFF" }, { label: "RISK LEVEL", value: "Low", valueColor: "#22C55E" }]} description="CMA-licensed fund offering competitive returns on idle cash. Invest directly from your MILIKI savings goals." partnerKey="etica" onOpenDetail={setDetailKey} onOpenWaitlist={openWaitlist} theme={theme} />

      <div style={{ marginBottom: 24 }}>
        <PartnerCard bg="linear-gradient(135deg, #0A0A1A, #111111)" border="1px solid rgba(59,130,246,0.3)" divider="rgba(59,130,246,0.1)" avatarBg="#1A1A3A" avatarText="OM" avatarColor="#3B82F6" logoSrc="/1782389105336.jpg" name="Old Mutual" subtitle="Money Market Fund" stats={[{ label: "ANNUAL RETURN", value: "9 - 11%", valueColor: "#3B82F6" }, { label: "MIN. INVEST", value: "KES 1,000", valueColor: "#FFFFFF" }, { label: "RISK LEVEL", value: "Low", valueColor: "#3B82F6" }]} description="One of Kenya's most trusted financial institutions. Grow your savings with a proven MMF backed by decades of expertise." partnerKey="oldmutual" onOpenDetail={setDetailKey} onOpenWaitlist={openWaitlist} theme={theme} />
      </div>

      <CategoryPill Icon={Building2} label="REAL ESTATE — I-REITs" color="#A884FF" bg="rgba(168,132,255,0.1)" border="rgba(168,132,255,0.2)" />
      <div style={{ marginBottom: 24 }}>
        <PartnerCard bg="linear-gradient(135deg, #0F0A1A, #111111)" border="1px solid rgba(168,132,255,0.3)" divider="rgba(168,132,255,0.1)" avatarBg="#1A0F2E" avatarText="VK" avatarColor="#A884FF" logoSrc="/1782389049135.jpg" name="Vuka by Acorn" subtitle="Income REIT" stats={[{ label: "ANNUAL RETURN", value: "8 - 10%", valueColor: "#A884FF" }, { label: "MIN. INVEST", value: "KES 2,500", valueColor: "#FFFFFF" }, { label: "RISK LEVEL", value: "Medium", valueColor: "#F59E0B" }]} description="Own a piece of Qwetu and Qejani student residences across Nairobi. Real estate income without buying property."
          extra={<div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(168,132,255,0.06)", border: "1px solid rgba(168,132,255,0.15)", borderRadius: 8, padding: "10px 14px", marginTop: 10 }}><Landmark size={14} color="#A884FF" /><span style={{ fontFamily: "Inter", fontSize: 11, color: "#A884FF", lineHeight: 1.5 }}>Properties: Qwetu Residences and Qejani Residences — Nairobi</span></div>}
          partnerKey="vuka" onOpenDetail={setDetailKey} onOpenWaitlist={openWaitlist} theme={theme} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginTop: 8, paddingBottom: 80 }}>
        <ShieldCheck size={14} color="#333333" />
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", lineHeight: 1.6, marginTop: 8 }}>MILIKI connects you to CMA-regulated investment partners. All products are managed by licensed fund managers. MILIKI does not hold or manage your funds.</p>
      </div>

      <PartnerDetailModal open={!!partner} onClose={() => setDetailKey(null)} partner={partner} onJoinWaitlist={() => detailKey && openWaitlist(detailKey, "create_account")} />
      <WaitlistModal open={!!waitlistPartner} onClose={() => setWaitlist(null)} partner={waitlistPartner} interestType={waitlist?.type ?? "create_account"} />
    </div>
  );
}