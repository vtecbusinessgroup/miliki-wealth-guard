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

      <PartnersSection />

      <AssetModal open={modal} onClose={() => setModal(false)} />
      <BottomNav />
    </div>
  );
}

function CategoryPill({ Icon, label, color, bg, border }: { Icon: any; label: string; color: string; bg: string; border: string }) {
  return (
    <div className="flex items-center" style={{ gap: 6, background: bg, border: `1px solid ${border}`, borderRadius: 999, padding: "6px 14px", alignSelf: "flex-start", marginBottom: 16 }}>
      <Icon size={14} color={color} />
      <span style={{ fontFamily: "Inter", fontSize: 10, color, letterSpacing: 2, fontWeight: 600 }}>{label}</span>
    </div>
  );
}

function ComingSoonBadge() {
  return (
    <span style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.3)", color: "#D4AF37", fontFamily: "Inter", fontSize: 9, fontWeight: 700, letterSpacing: 1, borderRadius: 999, padding: "3px 10px" }}>
      COMING SOON
    </span>
  );
}

function PartnerCard({
  bg, border, divider, avatarBg, avatarText, avatarColor, name, subtitle,
  stats, description, extra, button, onAction,
}: {
  bg: string; border: string; divider: string;
  avatarBg: string; avatarText: string; avatarColor: string;
  name: string; subtitle: string;
  stats: { label: string; value: string; valueColor: string }[];
  description: string;
  extra?: React.ReactNode;
  button: { label: string; style: React.CSSProperties };
  onAction: () => void;
}) {
  return (
    <div style={{ background: bg, border, borderRadius: 16, padding: 20, marginBottom: 12 }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center" style={{ gap: 12 }}>
          <div className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: avatarBg, color: avatarColor, fontFamily: "Inter", fontWeight: 700, fontSize: avatarText.length > 2 ? 11 : 15 }}>
            {avatarText}
          </div>
          <div>
            <p style={{ fontFamily: "Inter", fontSize: 15, color: "#FFFFFF", fontWeight: 700 }}>{name}</p>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>{subtitle}</p>
          </div>
        </div>
        <ComingSoonBadge />
      </div>
      <div style={{ height: 1, background: divider, margin: "14px 0" }} />
      <div className="flex" style={{ gap: 0 }}>
        {stats.map((s, i) => (
          <div key={s.label} style={{ flex: 1, textAlign: "center", borderLeft: i > 0 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
            <p style={{ fontFamily: "Inter", fontSize: 9, color: "#555555", letterSpacing: 1 }}>{s.label}</p>
            <p style={{ fontFamily: "Inter", fontSize: 14, color: s.valueColor, fontWeight: 700, marginTop: 4 }}>{s.value}</p>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 12 }}>{description}</p>
      {extra}
      <button onClick={onAction} style={{ width: "100%", height: 42, borderRadius: 10, marginTop: 14, fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", ...button.style }}>
        {button.label}
      </button>
    </div>
  );
}

function PartnersSection() {
  return (
    <div className="px-5 mt-8">
      <h2 className="font-display" style={{ fontSize: 20, color: "#FFFFFF", fontWeight: 700, marginBottom: 4 }}>OUR TRUSTED PARTNERS</h2>
      <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginBottom: 20 }}>
        Regulated investment products available directly through MILIKI.
      </p>

      <CategoryPill Icon={TrendingUp} label="MONEY MARKET FUNDS" color="#22C55E" bg="rgba(34,197,94,0.1)" border="rgba(34,197,94,0.2)" />

      <PartnerCard
        bg="linear-gradient(135deg, #0A1A0A, #111111)"
        border="1px solid rgba(34,197,94,0.3)"
        divider="rgba(34,197,94,0.1)"
        avatarBg="#1A3A1A" avatarText="EC" avatarColor="#22C55E"
        name="Etica Capital" subtitle="Money Market Fund"
        stats={[
          { label: "ANNUAL RETURN", value: "10 - 12%", valueColor: "#22C55E" },
          { label: "MIN. INVEST", value: "KES 1,000", valueColor: "#FFFFFF" },
          { label: "RISK LEVEL", value: "Low", valueColor: "#22C55E" },
        ]}
        description="CMA-licensed fund offering competitive returns on idle cash. Invest directly from your MILIKI savings goals."
        button={{ label: "Join Waitlist", style: { background: "transparent", border: "1px solid #22C55E", color: "#22C55E" } }}
        onAction={() => toast("Etica Capital MMF — Coming in Version 2")}
      />

      <PartnerCard
        bg="linear-gradient(135deg, #0A0A1A, #111111)"
        border="1px solid rgba(59,130,246,0.3)"
        divider="rgba(59,130,246,0.1)"
        avatarBg="#1A1A3A" avatarText="OM" avatarColor="#3B82F6"
        name="Old Mutual" subtitle="Money Market Fund"
        stats={[
          { label: "ANNUAL RETURN", value: "9 - 11%", valueColor: "#3B82F6" },
          { label: "MIN. INVEST", value: "KES 1,000", valueColor: "#FFFFFF" },
          { label: "RISK LEVEL", value: "Low", valueColor: "#3B82F6" },
        ]}
        description="One of Kenya's most trusted financial institutions. Grow your savings with a proven MMF backed by decades of expertise."
        button={{ label: "Join Waitlist", style: { background: "transparent", border: "1px solid #3B82F6", color: "#3B82F6" } }}
        onAction={() => toast("Old Mutual MMF — Coming in Version 2")}
      />

      <div style={{ marginBottom: 24 }}>
        <PartnerCard
          bg="linear-gradient(135deg, #1A0A0A, #111111)"
          border="1px solid rgba(239,68,68,0.3)"
          divider="rgba(239,68,68,0.1)"
          avatarBg="#3A1A1A" avatarText="NC" avatarColor="#EF4444"
          name="Nabo Capital" subtitle="Money Market Fund"
          stats={[
            { label: "ANNUAL RETURN", value: "10 - 13%", valueColor: "#EF4444" },
            { label: "MIN. INVEST", value: "KES 5,000", valueColor: "#FFFFFF" },
            { label: "RISK LEVEL", value: "Low", valueColor: "#EF4444" },
          ]}
          description="Institutional-grade money market fund now accessible to retail investors. Higher minimums, stronger returns."
          button={{ label: "Join Waitlist", style: { background: "transparent", border: "1px solid #EF4444", color: "#EF4444" } }}
          onAction={() => toast("Nabo Capital MMF — Coming in Version 2")}
        />
      </div>

      <CategoryPill Icon={Building2} label="REAL ESTATE — I-REITs" color="#A884FF" bg="rgba(168,132,255,0.1)" border="rgba(168,132,255,0.2)" />

      <div style={{ marginBottom: 24 }}>
        <PartnerCard
          bg="linear-gradient(135deg, #0F0A1A, #111111)"
          border="1px solid rgba(168,132,255,0.3)"
          divider="rgba(168,132,255,0.1)"
          avatarBg="#1A0F2E" avatarText="VK" avatarColor="#A884FF"
          name="Vuka by Acorn" subtitle="Income REIT"
          stats={[
            { label: "ANNUAL RETURN", value: "8 - 10%", valueColor: "#A884FF" },
            { label: "MIN. INVEST", value: "KES 1,000", valueColor: "#FFFFFF" },
            { label: "RISK LEVEL", value: "Medium", valueColor: "#F59E0B" },
          ]}
          description="Own a piece of Qwetu and Qejani student residences across Nairobi. Real estate income without buying property."
          extra={
            <div className="flex items-center" style={{ gap: 8, background: "rgba(168,132,255,0.06)", border: "1px solid rgba(168,132,255,0.15)", borderRadius: 8, padding: "10px 14px", marginTop: 10 }}>
              <Landmark size={14} color="#A884FF" />
              <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A884FF", lineHeight: 1.5 }}>
                Properties: Qwetu Residences and Qejani Residences — Nairobi
              </span>
            </div>
          }
          button={{ label: "Join Waitlist", style: { background: "transparent", border: "1px solid #A884FF", color: "#A884FF" } }}
          onAction={() => toast("Vuka I-REIT — Coming in Version 2")}
        />
      </div>

      <CategoryPill Icon={BarChart2} label="STOCK MARKET" color="#D4AF37" bg="rgba(212,175,55,0.1)" border="rgba(212,175,55,0.2)" />

      <div style={{ marginBottom: 24 }}>
        <div style={{ background: "linear-gradient(135deg, #1A1200, #111111)", border: "2px solid rgba(212,175,55,0.4)", borderRadius: 16, padding: 20 }}>
          <div className="flex items-start justify-between">
            <div className="flex items-center" style={{ gap: 12 }}>
              <div className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg, #D4AF37, #A8860C)", color: "#0A0A0A", fontFamily: "Inter", fontWeight: 700, fontSize: 11 }}>NSE</div>
              <div>
                <p style={{ fontFamily: "Inter", fontSize: 15, color: "#FFFFFF", fontWeight: 700 }}>Nairobi Securities Exchange</p>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0", marginTop: 2 }}>Kenya's Stock Market</p>
              </div>
            </div>
            <ComingSoonBadge />
          </div>
          <div style={{ height: 1, background: "rgba(212,175,55,0.15)", margin: "14px 0" }} />
          <div className="flex">
            {[
              { label: "MARKET TYPE", value: "Equities", c: "#D4AF37" },
              { label: "LISTED COS", value: "60+", c: "#FFFFFF" },
              { label: "RISK LEVEL", value: "Variable", c: "#F59E0B" },
            ].map((s, i) => (
              <div key={s.label} style={{ flex: 1, textAlign: "center", borderLeft: i > 0 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                <p style={{ fontFamily: "Inter", fontSize: 9, color: "#555555", letterSpacing: 1 }}>{s.label}</p>
                <p style={{ fontFamily: "Inter", fontSize: 14, color: s.c, fontWeight: 700, marginTop: 4 }}>{s.value}</p>
              </div>
            ))}
          </div>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", lineHeight: 1.6, marginTop: 12 }}>
            Buy and sell shares in Kenya's leading companies — Safaricom, KCB, Equity Bank, and more. Build long-term wealth through the Nairobi stock market.
          </p>
          <div className="flex items-center" style={{ gap: 8, background: "rgba(212,175,55,0.05)", border: "1px solid rgba(212,175,55,0.1)", borderRadius: 8, padding: "10px 14px", marginTop: 10 }}>
            <TrendingUp size={14} color="#D4AF37" />
            <span style={{ fontFamily: "Inter", fontSize: 11, color: "#D4AF37", lineHeight: 1.5 }}>
              Featured: Safaricom · KCB Group · Equity Bank · EABL · Stanbic
            </span>
          </div>
          <button
            onClick={() => toast("NSE Stock Market — Coming in Version 2")}
            style={{ width: "100%", height: 42, borderRadius: 10, marginTop: 14, fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer", background: "linear-gradient(135deg, #D4AF37, #A8860C)", color: "#0A0A0A", border: "none" }}
          >
            Join Waitlist
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center text-center" style={{ marginTop: 8, paddingBottom: 80 }}>
        <ShieldCheck size={14} color="#333333" />
        <p style={{ fontFamily: "Inter", fontSize: 10, color: "#333333", lineHeight: 1.6, marginTop: 8 }}>
          MILIKI connects you to CMA-regulated investment partners. All products are managed by licensed fund managers. MILIKI does not hold or manage your funds.
        </p>
      </div>
    </div>
  );
}

function _AssetCardSpacer() { return null; }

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
