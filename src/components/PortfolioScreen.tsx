import { useState } from "react";
import { toast } from "sonner";
import { Plus, ArrowUpRight, Clock, Wallet, Building2, Landmark, PieChart, Sparkles, TrendingUp, BarChart2, ShieldCheck } from "lucide-react";
import { BottomNav } from "./BottomNav";
import { useAssets, type Asset } from "@/hooks/useMilikiData";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { AssetModal } from "./modals/AssetModal";

const fmt = (n: number) => "KES " + Math.round(n).toLocaleString("en-KE");

const ICON_BY_TYPE: Record<string, any> = {
  Savings: Wallet,
  Stocks: TrendingUp,
  Sacco: Building2,
  "T-Bills": Landmark,
  Other: Sparkles,
};

export function PortfolioScreen() {
  useRequireAuth();
  const [modal, setModal] = useState(false);
  const { data: assets = [] } = useAssets();

  const total = assets.reduce((s, a) => s + Number(a.current_value), 0);
  const sumBy = (types: string[]) =>
    assets.filter((a) => types.includes(a.asset_type)).reduce((s, a) => s + Number(a.current_value), 0);

  const savings = sumBy(["Savings"]);
  const stocks = sumBy(["Stocks"]);
  const sacco = sumBy(["Sacco"]);
  const other = sumBy(["T-Bills", "Other"]);

  return (
    <div className="flex flex-col h-[100dvh] overflow-y-auto bg-background pb-20 animate-fade-in" style={{ paddingTop: 20 }}>
      <div className="flex items-start justify-between px-5 pt-2">
        <div>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", letterSpacing: 2 }}>KARIBU,</p>
          <h1 className="font-display" style={{ fontSize: 26, color: "#FFFFFF", fontWeight: 700, marginTop: 4 }}>My Portfolio</h1>
          <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 4 }}>Track everything you own.</p>
        </div>
        <button
          onClick={() => setModal(true)}
          style={{
            width: 40, height: 40, borderRadius: 999,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            display: "flex", alignItems: "center", justifyContent: "center", border: "none", marginTop: 8,
          }}
        >
          <Plus size={20} color="#0A0A0A" strokeWidth={2.5} />
        </button>
      </div>

      <div
        className="mx-5 mt-6"
        style={{ background: "linear-gradient(135deg, #1A1A0A, #0A0A0A)", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 20, padding: 24 }}
      >
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 3 }}>TOTAL PORTFOLIO VALUE</p>
        <p className="font-display" style={{ fontSize: 38, color: "#D4AF37", fontWeight: 700, marginTop: 8 }}>{fmt(total)}</p>
        <div className="flex items-center gap-3 mt-2">
          <div className="flex items-center gap-1">
            <ArrowUpRight size={12} color="#22C55E" strokeWidth={2} />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#22C55E", fontWeight: 500 }}>+0.0% overall</span>
          </div>
          <span style={{ color: "#333" }}>|</span>
          <div className="flex items-center gap-1">
            <Clock size={12} color="#555555" />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>Updated just now</span>
          </div>
        </div>
        <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "16px 0" }} />
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "SAVINGS", value: fmt(savings) },
            { label: "STOCKS", value: fmt(stocks) },
            { label: "SACCO", value: fmt(sacco) },
            { label: "OTHER", value: fmt(other) },
          ].map((p) => (
            <div key={p.label} className="text-center">
              <p style={{ fontFamily: "Inter", fontSize: 9, color: "#A0A0A0", letterSpacing: 2 }}>{p.label}</p>
              <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", fontWeight: 700, marginTop: 4 }}>{p.value}</p>
            </div>
          ))}
        </div>
      </div>

      {assets.length === 0 ? (
        <div className="px-5 mt-6">
          <div
            style={{
              background: "#111111", border: "1px dashed rgba(212,175,55,0.2)",
              borderRadius: 16, padding: 32, display: "flex", flexDirection: "column",
              alignItems: "center", textAlign: "center",
            }}
          >
            <PieChart size={40} color="#D4AF37" opacity={0.3} strokeWidth={1.5} className="miliki-slow-spin" />
            <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 12 }}>No assets tracked yet.</p>
            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#555555", marginTop: 6, maxWidth: 260, lineHeight: 1.6 }}>
              Add your savings accounts, stocks, Sacco contributions, or T-Bills to see your allocation breakdown.
            </p>
            <button
              onClick={() => setModal(true)}
              style={{
                marginTop: 16, background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 13,
                borderRadius: 12, padding: "10px 24px", border: "none",
              }}
            >
              Add Your First Asset
            </button>
          </div>
        </div>
      ) : (
        <div className="px-5 mt-6">
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginBottom: 12 }}>Your Assets</p>
          <div className="flex flex-col gap-3">
            {assets.map((a) => <AssetCard key={a.id} asset={a} />)}
          </div>
        </div>
      )}

      <div
        className="mx-5 mt-6"
        style={{ background: "linear-gradient(135deg, #0A0F1A, #0A0A0A)", border: "1px solid rgba(212,175,55,0.25)", borderRadius: 20, padding: 24 }}
      >
        <div className="flex items-center gap-2">
          <Sparkles size={16} color="#D4AF37" />
          <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 2, fontWeight: 500 }}>INVEST & GROW</p>
        </div>
        <h2 className="font-display" style={{ fontSize: 20, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}>
          Ready to Put Your Money to Work?
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 8 }}>
          MILIKI is partnering with licensed fund managers to help you invest directly from the app. Your goals. Your returns. Zero complexity.
        </p>
        <button
          onClick={() => toast("✦ Waitlist — Coming in Version 2")}
          style={{
            width: "100%", height: 48, border: "1px solid #D4AF37", borderRadius: 12,
            background: "transparent", color: "#D4AF37",
            fontFamily: "Inter", fontSize: 13, fontWeight: 700, marginTop: 16, cursor: "pointer",
          }}
        >
          Join the Waitlist
        </button>
      </div>

      <div className="px-5 mt-6" style={{ paddingBottom: 80 }}>
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", lineHeight: 1.5, textAlign: "center" }}>
          MILIKI is a financial tracking tool, not a fund manager. All investment products are provided by CMA-licensed partners.
        </p>
      </div>

      <AssetModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}

function AssetCard({ asset }: { asset: Asset }) {
  const Icon = ICON_BY_TYPE[asset.asset_type] ?? Sparkles;
  return (
    <div style={{ background: "#1A1A1A", border: "1px solid rgba(212,175,55,0.15)", borderRadius: 16, padding: 20 }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Icon size={18} color="#D4AF37" />
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: "#FFFFFF", fontWeight: 700 }}>{asset.name}</p>
            <p style={{ fontFamily: "Inter", fontSize: 10, color: "#A0A0A0", letterSpacing: 1, marginTop: 2 }}>
              {asset.asset_type.toUpperCase()} · Manual
            </p>
          </div>
        </div>
        <p className="font-display" style={{ fontSize: 18, color: "#D4AF37", fontWeight: 700 }}>{fmt(Number(asset.current_value))}</p>
      </div>
      {asset.notes && (
        <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 10 }}>{asset.notes}</p>
      )}
    </div>
  );
}
