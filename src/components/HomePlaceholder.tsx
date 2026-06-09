import { BottomNav } from "./BottomNav";
import { TrendingUp, Target, BarChart2, Briefcase } from "lucide-react";

const previewCards = [
  { icon: TrendingUp, label: "Track Income" },
  { icon: Target, label: "Savings Goals" },
  { icon: BarChart2, label: "Wealth Projector" },
  { icon: Briefcase, label: "Portfolio" },
];

export function HomePlaceholder({ title }: { title: string }) {
  return (
    <div className="flex flex-col min-h-screen bg-background px-6 pt-16 pb-28">
      <p className="text-text-secondary text-xs tracking-[3px] uppercase">Karibu</p>
      <h1 className="font-display font-bold text-white mt-2" style={{ fontSize: 32 }}>
        {title}
      </h1>

      <div className="card-premium mt-8">
        <p className="text-text-secondary text-xs tracking-widest uppercase">Total Wealth</p>
        <p
          className="mt-2 font-bold text-gold-gradient"
          style={{ fontSize: 32, fontFamily: "Inter" }}
        >
          KES 0
        </p>
        <p className="text-text-muted text-xs mt-2">
          Connect your accounts to begin tracking.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-6">
        {previewCards.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex flex-col gap-2"
            style={{
              background: "#1A1A1A",
              border: "1px solid rgba(212,175,55,0.15)",
              borderRadius: 12,
              padding: 16,
            }}
          >
            <Icon className="text-gold" style={{ width: 24, height: 24 }} strokeWidth={1.5} />
            <p className="text-white font-bold" style={{ fontSize: 13 }}>
              {label}
            </p>
            <p className="text-text-secondary" style={{ fontSize: 11 }}>
              Coming in Phase 2
            </p>
          </div>
        ))}
      </div>

      <BottomNav />
    </div>
  );
}
