import { useState, useEffect, useRef } from "react";
import {
  Plus, ArrowUpRight, Clock, Wallet, Building2, Landmark,
  PieChart, Sparkles, TrendingUp, BarChart2, ShieldCheck,
  UserPlus, BookOpen, PlusCircle, MinusCircle, ChevronDown,
  ChevronUp, Target, Banknote, Pencil, Trash2, Check, X,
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

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-KE");

// ── Asset type config ─────────────────────────────────────────
const ASSET_CONFIG: Record<string, {
  icon: any; color: string; bg: string; border: string; gradient: string;
}> = {
  Savings: {
    icon: Wallet, color: "#22C55E",
    bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.25)",
    gradient: "linear-gradient(135deg, #0A1A0A, #111111)",
  },
  Stocks: {
    icon: TrendingUp, color: "#D4AF37",
    bg: "rgba(212,175,55,0.08)", border: "rgba(212,175,55,0.25)",
    gradient: "linear-gradient(135deg, #1A1200, #111111)",
  },
  Sacco: {
    icon: Building2, color: "#3B82F6",
    bg: "rgba(59,130,246,0.08)", border: "rgba(59,130,246,0.25)",
    gradient: "linear-gradient(135deg, #0A0A1A, #111111)",
  },
  "T-Bills": {
    icon: Landmark, color: "#F59E0B",
    bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.25)",
    gradient: "linear-gradient(135deg, #1A1100, #111111)",
  },
  Other: {
    icon: Sparkles, color: "#A884FF",
    bg: "rgba(168,132,255,0.08)", border: "rgba(168,132,255,0.25)",
    gradient: "linear-gradient(135deg, #0F0A1A, #111111)",
  },
};

// ── Rising bubbles animation ──────────────────────────────────
const BUBBLE_COLORS = [
  "rgba(212,175,55,0.18)",
  "rgba(34,197,94,0.12)",
  "rgba(168,132,255,0.12)",
  "rgba(59,130,246,0.10)",
  "rgba(245,158,11,0.12)",
];

function RisingBubbles() {
  const bubbles = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    left: `${8 + (i * 7.5) % 85}%`,
    size: 6 + (i * 3) % 14,
    delay: `${(i * 0.4) % 3}s`,
    duration: `${3 + (i * 0.5) % 3}s`,
    color: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
  }));

  return (
    <div style={{
      position: "absolute", inset: 0, overflow: "hidden",
      borderRadius: 20, pointerEvents: "none",
    }}>
      <style>{`
        @keyframes rise {
          0% { transform: translateY(0) scale(1); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 0.6; }
          100% { transform: translateY(-120px) scale(0.6); opacity: 0; }
        }
      `}</style>
      {bubbles.map((b) => (
        <div
          key={b.id}
          style={{
            position: "absolute",
            bottom: -10,
            left: b.left,
            width: b.size,
            height: b.size,
            borderRadius: "50%",
            background: b.color,
            animation: `rise ${b.duration} ${b.delay} ease-in-out infinite`,
          }}
        />
      ))}
    </div>
  );
}

export function PortfolioScreen() {
  useRequireAuth();
  const [modal, setModal] = useState(false);
  const { data: assets = [] } = useAssets();

  const total = assets.reduce((s, a) => s + Number(a.current_value), 0);

  // Only show MMFs, I-REITs, Other in portfolio card
  const mmf = assets
    .filter((a) => a.asset_type === "T-Bills")
    .reduce((s, a) => s + Number(a.current_value), 0);
  const ireit = assets
    .filter((a) => a.asset_type === "Sacco")
    .reduce((s, a) => s + Number(a.current_value), 0);
  const other = assets
    .filter((a) => ["Other", "Savings", "Stocks"].includes(a.asset_type))
    .reduce((s, a) => s + Number(a.current_value), 0);

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in"
      style={{ paddingTop: 20 }}
    >
      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-start justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>
            KARIBU,
          </p>
          <h1 className="font-display" style={{ fontSize: 26, color: "#FFFFFF", fontWeight: 700, marginTop: 4 }}>
            My Portfolio
          </h1>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 4 }}>
            Track everything you own.
          </p>
        </div>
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

      {/* ── Portfolio Value Card ────────────────────────── */}
      <div className="mx-5 mt-6" style={{ position: "relative" }}>
        <div style={{
          background: "linear-gradient(145deg, #1C1A00 0%, #1A1200 40%, #0D0C00 100%)",
          border: "1px solid rgba(212,175,55,0.35)",
          borderRadius: 20, padding: 24, position: "relative", overflow: "hidden",
          boxShadow: "0 8px 40px rgba(212,175,55,0.12), inset 0 1px 0 rgba(212,175,55,0.15)",
        }}>
          <RisingBubbles />

          {/* Shimmer top line */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 1,
            background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.7), transparent)",
          }} />

          <div style={{ position: "relative", zIndex: 1 }}>
            <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 3 }}>
              TOTAL PORTFOLIO VALUE
            </p>
            <p className="font-display" style={{ fontSize: 38, color: "#D4AF37", fontWeight: 700, marginTop: 8, lineHeight: 1.1 }}>
              {fmt(total)}
            </p>
            <div className="flex items-center gap-3 mt-2">
              <div className="flex items-center gap-1">
                <ArrowUpRight size={12} color="#22C55E" strokeWidth={2} />
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", fontWeight: 500 }}>
                  +0.0% overall
                </span>
              </div>
              <span style={{ color: "#333" }}>|</span>
              <div className="flex items-center gap-1">
                <Clock size={12} color="#555555" />
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>Updated just now</span>
              </div>
            </div>

            <div style={{ height: 1, background: "rgba(212,175,55,0.12)", margin: "16px 0" }} />

            {/* MMFs / I-REITs / Other only */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "MMFs", value: fmt(mmf), color: "#22C55E" },
                { label: "I-REITs", value: fmt(ireit), color: "#A884FF" },
                { label: "OTHER", value: fmt(other), color: "#D4AF37" },
              ].map((p) => (
                <div key={p.label} style={{
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: 12, padding: "10px 8px",
                  border: "1px solid rgba(255,255,255,0.05)",
                  textAlign: "center",
                }}>
                  <p style={{ fontFamily: "Inter", fontSize: 9, color: "rgba(255,255,255,0.35)", letterSpacing: 2 }}>
                    {p.label}
                  </p>
                  <p style={{ fontFamily: "Inter", fontSize: 13, color: p.color, fontWeight: 700, marginTop: 4 }}>
                    {p.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Assets ─────────────────────────────────────── */}
      {assets.length === 0 ? (
        <div className="px-5 mt-6">
          <div style={{
            background: "#111111",
            border: "1px dashed rgba(212,175,55,0.2)",
            borderRadius: 16, padding: 32,
            display: "flex", flexDirection: "column",
            alignItems: "center", textAlign: "center",
          }}>
            <PieChart size={40} color="#D4AF37" opacity={0.3} strokeWidth={1.5} />
            <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 12 }}>
              No assets tracked yet.
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 6, maxWidth: 260, lineHeight: 1.6 }}>
              Add your savings accounts, MMF holdings, SACCO contributions, or T-Bills to see your allocation breakdown.
            </p>
            <button
              onClick={() => setModal(true)}
              style={{
                marginTop: 16,
                background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 13,
                borderRadius: 12, padding: "10px 24px", border: "none", cursor: "pointer",
              }}
            >
              Add Your First Asset
            </button>
          </div>
        </div>
      ) : (
        <div className="px-5 mt-6">
          <p style={{ fontFamily: "Inter", fontSize: 11, letterSpacing: 1.5, color: "#A0A0A0", marginBottom: 12 }}>
            YOUR ASSETS
          </p>
          <div className="flex flex-col gap-3">
            {assets.map((a) => <AssetCard key={a.id} asset={a} />)}
          </div>
        </div>
      )}

      <PartnersSection />

      <AssetModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}

// ── Asset Card — animated with actions ───────────────────────
function AssetCard({ asset }: { asset: Asset }) {
  const config = ASSET_CONFIG[asset.asset_type] ?? ASSET_CONFIG.Other;
  const Icon = config.icon;
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState<"add" | "withdraw" | null>(null);
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  // ── Edit state ───────────────────────────────────────
  const [editMode, setEditMode] = useState<"rename" | "delete" | null>(null);
  const [newName, setNewName] = useState(asset.name);
  const [editSaving, setEditSaving] = useState(false);

  const handleAction = async () => {
    const val = parseFloat(amount);
    if (!val || val <= 0) return notify.warning("Enter a valid amount");

    const current = Number(asset.current_value);
    const newValue = action === "add" ? current + val : Math.max(0, current - val);

    if (action === "withdraw" && val > current) {
      return notify.warning("Withdrawal exceeds current value");
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("assets")
        .update({ current_value: newValue })
        .eq("id", asset.id);
      if (error) throw error;
      notify.success(action === "add" ? "Funds added successfully" : "Withdrawal recorded");
      setAction(null);
      setAmount("");
      window.location.reload();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not update asset");
    } finally {
      setSaving(false);
    }
  };

  // ── Rename handler ───────────────────────────────────
  const handleRename = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return notify.warning("Name cannot be empty");
    if (trimmed === asset.name) { setEditMode(null); return; }
    setEditSaving(true);
    try {
      const { error } = await supabase
        .from("assets")
        .update({ name: trimmed })
        .eq("id", asset.id);
      if (error) throw error;
      notify.success("Asset renamed");
      window.location.reload();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not rename asset");
    } finally {
      setEditSaving(false);
    }
  };

  // ── Delete handler ───────────────────────────────────
  const handleDelete = async () => {
    setEditSaving(true);
    try {
      const { error } = await supabase
        .from("assets")
        .delete()
        .eq("id", asset.id);
      if (error) throw error;
      notify.success("Asset deleted");
      window.location.reload();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not delete asset");
    } finally {
      setEditSaving(false);
    }
  };

  // Determine which partner to link to based on asset type
  const partnerLink = asset.asset_type === "T-Bills"
    ? "MMF partners below (Etica Capital or Old Mutual)"
    : asset.asset_type === "Sacco"
    ? "I-REIT partner below (Vuka by Acorn)"
    : null;

  return (
    <div style={{
      background: config.gradient,
      border: `1px solid ${config.border}`,
      borderRadius: 18,
      overflow: "hidden",
      transition: "all 0.3s ease",
    }}>
      {/* Main row */}
      <div style={{ padding: 18 }}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div style={{
              width: 40, height: 40, borderRadius: "50%",
              background: config.bg,
              border: `1px solid ${config.border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon size={18} color={config.color} strokeWidth={1.75} />
            </div>
            <div>
              <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>
                {asset.name}
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 1, marginTop: 2 }}>
                {asset.asset_type.toUpperCase()} · Manual
              </p>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <p className="font-display" style={{ fontSize: 18, color: config.color, fontWeight: 700 }}>
              {fmt(Number(asset.current_value))}
            </p>
            <button
              onClick={() => {
                setExpanded(!expanded);
                setAction(null);
                setEditMode(null);
                setNewName(asset.name);
              }}
              style={{
                background: "none", border: "none",
                cursor: "pointer", padding: "4px 0",
                display: "flex", alignItems: "center", gap: 3,
                marginLeft: "auto",
              }}
            >
              <span style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0" }}>
                {expanded ? "Less" : "Manage"}
              </span>
              {expanded
                ? <ChevronUp size={12} color="#A0A0A0" />
                : <ChevronDown size={12} color="#A0A0A0" />}
            </button>
          </div>
        </div>

        {asset.notes && (
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 10 }}>
            {asset.notes}
          </p>
        )}

        {/* Purchase vs current gain */}
        {asset.purchase_value && Number(asset.purchase_value) > 0 && (
          <div style={{
            marginTop: 10, background: "rgba(255,255,255,0.03)",
            borderRadius: 8, padding: "8px 12px",
            display: "flex", justifyContent: "space-between",
          }}>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>Purchase value</span>
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#FFFFFF", fontWeight: 600 }}>
              {fmt(Number(asset.purchase_value))}
            </span>
          </div>
        )}
      </div>

      {/* Action buttons */}
      {expanded && (
        <div>
          <div style={{ height: 1, background: "rgba(255,255,255,0.05)" }} />

          {/* ── Three action buttons: Add Funds | Withdraw | Edit ── */}
          <div style={{ display: "flex" }}>
            <button
              onClick={() => { setAction(action === "add" ? null : "add"); setAmount(""); setEditMode(null); }}
              style={{
                flex: 1, padding: "12px 0",
                background: action === "add" ? `${config.bg}` : "transparent",
                border: "none",
                borderRight: "1px solid rgba(255,255,255,0.05)",
                color: config.color,
                fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <PlusCircle size={14} />
              Add Funds
            </button>
            <button
              onClick={() => { setAction(action === "withdraw" ? null : "withdraw"); setAmount(""); setEditMode(null); }}
              style={{
                flex: 1, padding: "12px 0",
                background: action === "withdraw" ? "rgba(239,68,68,0.08)" : "transparent",
                border: "none",
                borderRight: "1px solid rgba(255,255,255,0.05)",
                color: action === "withdraw" ? "#EF4444" : "#A0A0A0",
                fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <MinusCircle size={14} />
              Withdraw
            </button>
            <button
              onClick={() => {
                setAction(null);
                setAmount("");
                setEditMode(editMode ? null : "rename");
                setNewName(asset.name);
              }}
              style={{
                flex: 1, padding: "12px 0",
                background: editMode ? "rgba(212,175,55,0.08)" : "transparent",
                border: "none",
                color: editMode ? "#D4AF37" : "#A0A0A0",
                fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <Pencil size={14} />
              Edit
            </button>
          </div>

          {/* Partner link hint for investment types */}
          {partnerLink && !editMode && (
            <div style={{
              padding: "10px 16px",
              background: "rgba(255,255,255,0.02)",
              borderTop: "1px solid rgba(255,255,255,0.04)",
            }}>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", lineHeight: 1.5 }}>
                To invest in this asset type, explore our{" "}
                <span style={{ color: config.color }}>{partnerLink}</span>.
              </p>
            </div>
          )}

          {/* Amount input for add/withdraw */}
          {action && (
            <div style={{
              padding: "14px 16px",
              background: action === "add"
                ? `${config.bg}`
                : "rgba(239,68,68,0.04)",
              borderTop: "1px solid rgba(255,255,255,0.04)",
            }}>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginBottom: 10 }}>
                {action === "add"
                  ? "How much are you adding to this asset?"
                  : "How much are you withdrawing from this asset?"}
              </p>
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <span style={{
                    position: "absolute", left: 10, top: "50%",
                    transform: "translateY(-50%)",
                    fontFamily: "Inter", fontSize: 11,
                    color: action === "add" ? config.color : "#EF4444",
                    fontWeight: 600,
                  }}>KES</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    autoFocus
                    style={{
                      width: "100%",
                      background: "#1A1A1A",
                      border: `1px solid ${action === "add" ? config.border : "rgba(239,68,68,0.3)"}`,
                      borderRadius: 10,
                      padding: "10px 12px 10px 42px",
                      fontFamily: "Inter", fontSize: 13, color: "#FFFFFF",
                      outline: "none", boxSizing: "border-box",
                    }}
                  />
                </div>
                <button
                  onClick={handleAction}
                  disabled={saving}
                  style={{
                    background: action === "add"
                      ? `linear-gradient(135deg, ${config.color}, ${config.color}99)`
                      : "linear-gradient(135deg, #EF4444, #DC2626)",
                    border: "none", borderRadius: 10,
                    padding: "10px 18px",
                    fontFamily: "Inter", fontSize: 13, fontWeight: 700,
                    color: "#0A0A0A", cursor: saving ? "not-allowed" : "pointer",
                  }}
                >
                  {saving ? "..." : action === "add" ? "Add" : "Withdraw"}
                </button>
              </div>
            </div>
          )}

          {/* ── Edit panel: Rename + Delete ── */}
          {editMode && (
            <div style={{
              borderTop: "1px solid rgba(212,175,55,0.12)",
              background: "rgba(212,175,55,0.04)",
            }}>
              {/* Rename row */}
              <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 1.5, marginBottom: 10 }}>
                  RENAME ASSET
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    autoFocus={editMode === "rename"}
                    maxLength={50}
                    style={{
                      flex: 1,
                      background: "#1A1A1A",
                      border: "1px solid rgba(212,175,55,0.3)",
                      borderRadius: 10,
                      padding: "10px 12px",
                      fontFamily: "Inter", fontSize: 13, color: "#FFFFFF",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={handleRename}
                    disabled={editSaving}
                    style={{
                      background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                      border: "none", borderRadius: 10,
                      width: 42, height: 42, flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: editSaving ? "not-allowed" : "pointer",
                    }}
                  >
                    {editSaving ? (
                      <span style={{ fontFamily: "Inter", fontSize: 11, color: "#0A0A0A", fontWeight: 700 }}>...</span>
                    ) : (
                      <Check size={16} color="#0A0A0A" strokeWidth={2.5} />
                    )}
                  </button>
                </div>
              </div>

              {/* Delete row */}
              <div style={{ padding: "14px 16px" }}>
                <p style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(239,68,68,0.6)", letterSpacing: 1.5, marginBottom: 10 }}>
                  DELETE ASSET
                </p>
                {editMode !== "delete" ? (
                  <button
                    onClick={() => setEditMode("delete")}
                    style={{
                      width: "100%", height: 42, borderRadius: 10,
                      background: "transparent",
                      border: "1px solid rgba(239,68,68,0.3)",
                      color: "#EF4444",
                      fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                      cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    }}
                  >
                    <Trash2 size={14} />
                    Delete This Asset
                  </button>
                ) : (
                  <div>
                    <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 10, lineHeight: 1.5 }}>
                      This will permanently delete <span style={{ color: "#FFFFFF", fontWeight: 600 }}>{asset.name}</span>. This cannot be undone.
                    </p>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => setEditMode("rename")}
                        style={{
                          flex: 1, height: 42, borderRadius: 10,
                          background: "transparent",
                          border: "1px solid rgba(255,255,255,0.1)",
                          color: "#A0A0A0",
                          fontFamily: "Inter", fontSize: 12, fontWeight: 600,
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}
                      >
                        <X size={14} />
                        Cancel
                      </button>
                      <button
                        onClick={handleDelete}
                        disabled={editSaving}
                        style={{
                          flex: 1, height: 42, borderRadius: 10,
                          background: "linear-gradient(135deg, #EF4444, #DC2626)",
                          border: "none",
                          color: "#FFFFFF",
                          fontFamily: "Inter", fontSize: 12, fontWeight: 700,
                          cursor: editSaving ? "not-allowed" : "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}
                      >
                        <Trash2 size={14} />
                        {editSaving ? "Deleting..." : "Yes, Delete"}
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
function CategoryPill({ Icon, label, color, bg, border }: {
  Icon: any; label: string; color: string; bg: string; border: string;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6,
      background: bg, border: `1px solid ${border}`,
      borderRadius: 999, padding: "6px 14px",
      alignSelf: "flex-start", marginBottom: 16,
    }}>
      <Icon size={14} color={color} />
      <span style={{ fontFamily: "Inter", fontSize: 10, color, letterSpacing: 2, fontWeight: 600 }}>
        {label}
      </span>
    </div>
  );
}

function ComingSoonBadge() {
  return (
    <span style={{
      background: "rgba(212,175,55,0.1)",
      border: "1px solid rgba(212,175,55,0.3)",
      color: "#D4AF37", fontFamily: "Inter", fontSize: 9,
      fontWeight: 700, letterSpacing: 1, borderRadius: 999, padding: "3px 10px",
    }}>
      COMING SOON
    </span>
  );
}

function PartnerActionButton({
  icon: Icon, label, showBadge, variant = "gold", onClick,
}: {
  icon: any; label: string; showBadge?: boolean;
  variant?: "gold" | "white"; onClick: () => void;
}) {
  const isGold = variant === "gold";
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", height: 42, borderRadius: 10,
        background: "transparent",
        border: isGold ? "1px solid rgba(212,175,55,0.4)" : "1px solid rgba(255,255,255,0.1)",
        color: isGold ? "#D4AF37" : "#FFFFFF",
        fontFamily: "Inter", fontSize: 12, fontWeight: 700,
        cursor: "pointer", marginBottom: 8,
        display: "flex", alignItems: "center", justifyContent: "center",
        gap: 8, position: "relative", padding: "0 14px",
      }}
    >
      <Icon size={14} color={isGold ? "#D4AF37" : "#FFFFFF"} />
      <span style={{ flex: 1, textAlign: "center" }}>{label}</span>
      {showBadge && (
        <span style={{
          position: "absolute", right: 10, top: "50%",
          transform: "translateY(-50%)",
          background: "transparent",
          border: "1px solid rgba(212,175,55,0.3)",
          color: "#D4AF37", fontFamily: "Inter", fontSize: 9,
          fontWeight: 700, borderRadius: 999, padding: "2px 8px", letterSpacing: 0.5,
        }}>
          COMING SOON
        </span>
      )}
    </button>
  );
}

function PartnerCard({
  bg, border, divider, avatarBg, avatarText, avatarColor, logoSrc,
  name, subtitle, stats, description, extra,
  partnerKey, onOpenDetail, onOpenWaitlist,
}: {
  bg: string; border: string; divider: string;
  avatarBg: string; avatarText: string; avatarColor: string;
  logoSrc?: string;
  name: string; subtitle: string;
  stats: { label: string; value: string; valueColor: string }[];
  description: string;
  extra?: React.ReactNode;
  partnerKey: keyof typeof PARTNERS;
  onOpenDetail: (key: keyof typeof PARTNERS) => void;
  onOpenWaitlist: (key: keyof typeof PARTNERS, type: "create_account" | "invest_now") => void;
}) {
  return (
    <div style={{ background: bg, border, borderRadius: 16, padding: 20, marginBottom: 12 }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center" style={{ gap: 12 }}>
          <div style={{
            width: 44, height: 44, borderRadius: "50%",
            background: avatarBg, color: avatarColor,
            fontFamily: "Inter", fontWeight: 700,
            fontSize: avatarText.length > 2 ? 11 : 15,
            display: "flex", alignItems: "center", justifyContent: "center",
            overflow: "hidden", flexShrink: 0,
          }}>
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={`${name} logo`}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              avatarText
            )}
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 15, color: "#FFFFFF", fontWeight: 700 }}>
              {name}
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>
              {subtitle}
            </p>
          </div>
        </div>
        <ComingSoonBadge />
      </div>
      <div style={{ height: 1, background: divider, margin: "14px 0" }} />
      <div className="flex">
        {stats.map((s, i) => (
          <div key={s.label} style={{
            flex: 1, textAlign: "center",
            borderLeft: i > 0 ? "1px solid rgba(255,255,255,0.05)" : "none",
          }}>
            <p style={{ fontFamily: "Inter", fontSize: 9, color: "#555555", letterSpacing: 1 }}>
              {s.label}
            </p>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: s.valueColor, fontWeight: 700, marginTop: 4 }}>
              {s.value}
            </p>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 12 }}>
        {description}
      </p>
      {extra}
      <div style={{ marginTop: 14 }}>
        <PartnerActionButton
          icon={UserPlus} label="Create Account" showBadge
          onClick={() => onOpenWaitlist(partnerKey, "create_account")}
        />
        <PartnerActionButton
          icon={TrendingUp} label="Invest Now" showBadge
          onClick={() => onOpenWaitlist(partnerKey, "invest_now")}
        />
        <PartnerActionButton
          icon={BookOpen} label="Explore More" variant="white"
          onClick={() => onOpenDetail(partnerKey)}
        />
      </div>
    </div>
  );
}

function PartnersSection() {
  const [detailKey, setDetailKey] = useState<keyof typeof PARTNERS | null>(null);
  const [waitlist, setWaitlist] = useState<{
    key: keyof typeof PARTNERS; type: "create_account" | "invest_now";
  } | null>(null);

  const partner: PartnerInfo | null = detailKey ? PARTNERS[detailKey] : null;
  const waitlistPartner: PartnerInfo | null = waitlist ? PARTNERS[waitlist.key] : null;

  const openWaitlist = (key: keyof typeof PARTNERS, type: "create_account" | "invest_now") =>
    setWaitlist({ key, type });

  return (
    <div className="px-5 mt-8">
      {/* Section heading — refined and catchy */}
      <div style={{
        background: "linear-gradient(145deg, #1C1A00, #0D0C00)",
        border: "1px solid rgba(212,175,55,0.2)",
        borderRadius: 18, padding: 20, marginBottom: 24,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "rgba(212,175,55,0.12)",
            border: "1px solid rgba(212,175,55,0.2)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Target size={16} color="#D4AF37" />
          </div>
          <span style={{ fontFamily: "Inter", fontSize: 10, color: "rgba(212,175,55,0.6)", letterSpacing: 2 }}>
            INVESTMENT HUB
          </span>
        </div>
        <h2 className="font-display" style={{ fontSize: 20, color: "#FFFFFF", fontWeight: 700, marginBottom: 6 }}>
          Your Wealth, Working For You
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.7 }}>
          MILIKI is building a fully integrated investment marketplace. Below are our regulated partners — stay connected and be first to invest when we launch.
        </p>

        {/* Coming soon roadmap teaser */}
        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            { icon: TrendingUp, text: "Money Market Funds — Q3 2026", color: "#22C55E" },
            { icon: Building2, text: "I-REITs — Q4 2026", color: "#A884FF" },
            { icon: Banknote, text: "Direct Investing — 2027", color: "#D4AF37" },
          ].map(({ icon: Icon, text, color }) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 24, height: 24, borderRadius: "50%",
                background: `${color}15`,
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <Icon size={12} color={color} />
              </div>
              <span style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0" }}>{text}</span>
            </div>
          ))}
        </div>
      </div>

      <CategoryPill
        Icon={TrendingUp} label="MONEY MARKET FUNDS"
        color="#22C55E" bg="rgba(34,197,94,0.1)" border="rgba(34,197,94,0.2)"
      />

      <PartnerCard
        bg="linear-gradient(135deg, #0A1A0A, #111111)"
        border="1px solid rgba(34,197,94,0.3)"
        divider="rgba(34,197,94,0.1)"
        avatarBg="#1A3A1A" avatarText="EC" avatarColor="#22C55E"
        logoSrc="/1782389024011.jpg"
        name="Etica Capital" subtitle="Money Market Fund"
        stats={[
          { label: "ANNUAL RETURN", value: "10 - 12%", valueColor: "#22C55E" },
          { label: "MIN. INVEST", value: "KES 100", valueColor: "#FFFFFF" },
          { label: "RISK LEVEL", value: "Low", valueColor: "#22C55E" },
        ]}
        description="CMA-licensed fund offering competitive returns on idle cash. Invest directly from your MILIKI savings goals."
        partnerKey="etica"
        onOpenDetail={setDetailKey}
        onOpenWaitlist={openWaitlist}
      />

      <div style={{ marginBottom: 24 }}>
        <PartnerCard
          bg="linear-gradient(135deg, #0A0A1A, #111111)"
          border="1px solid rgba(59,130,246,0.3)"
          divider="rgba(59,130,246,0.1)"
          avatarBg="#1A1A3A" avatarText="OM" avatarColor="#3B82F6"
          logoSrc="/1782389105336.jpg"
          name="Old Mutual" subtitle="Money Market Fund"
          stats={[
            { label: "ANNUAL RETURN", value: "9 - 11%", valueColor: "#3B82F6" },
            { label: "MIN. INVEST", value: "KES 1,000", valueColor: "#FFFFFF" },
            { label: "RISK LEVEL", value: "Low", valueColor: "#3B82F6" },
          ]}
          description="One of Kenya's most trusted financial institutions. Grow your savings with a proven MMF backed by decades of expertise."
          partnerKey="oldmutual"
          onOpenDetail={setDetailKey}
          onOpenWaitlist={openWaitlist}
        />
      </div>

      <CategoryPill
        Icon={Building2} label="REAL ESTATE — I-REITs"
        color="#A884FF" bg="rgba(168,132,255,0.1)" border="rgba(168,132,255,0.2)"
      />

      <div style={{ marginBottom: 24 }}>
        <PartnerCard
          bg="linear-gradient(135deg, #0F0A1A, #111111)"
          border="1px solid rgba(168,132,255,0.3)"
          divider="rgba(168,132,255,0.1)"
          avatarBg="#1A0F2E" avatarText="VK" avatarColor="#A884FF"
          logoSrc="/1782389049135.jpg"
          name="Vuka by Acorn" subtitle="Income REIT"
          stats={[
            { label: "ANNUAL RETURN", value: "8 - 10%", valueColor: "#A884FF" },
            { label: "MIN. INVEST", value: "KES 2,500", valueColor: "#FFFFFF" },
            { label: "RISK LEVEL", value: "Medium", valueColor: "#F59E0B" },
          ]}
          description="Own a piece of Qwetu and Qejani student residences across Nairobi. Real estate income without buying property."
          extra={
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              background: "rgba(168,132,255,0.06)",
              border: "1px solid rgba(168,132,255,0.15)",
              borderRadius: 8, padding: "10px 14px", marginTop: 10,
            }}>
              <Landmark size={14} color="#A884FF" />
              <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A884FF", lineHeight: 1.5 }}>
                Properties: Qwetu Residences and Qejani Residences — Nairobi
              </span>
            </div>
          }
          partnerKey="vuka"
          onOpenDetail={setDetailKey}
          onOpenWaitlist={openWaitlist}
        />
      </div>

      {/* Regulatory footer */}
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        textAlign: "center", marginTop: 8, paddingBottom: 80,
      }}>
        <ShieldCheck size={14} color="#333333" />
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", lineHeight: 1.6, marginTop: 8 }}>
          MILIKI connects you to CMA-regulated investment partners. All products are managed by licensed fund managers. MILIKI does not hold or manage your funds.
        </p>
      </div>

      <PartnerDetailModal
        open={!!partner}
        onClose={() => setDetailKey(null)}
        partner={partner}
        onJoinWaitlist={() => detailKey && openWaitlist(detailKey, "create_account")}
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
