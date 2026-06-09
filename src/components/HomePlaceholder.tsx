import { BottomNav } from "./BottomNav";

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

      <div className="card-premium mt-4">
        <p className="text-white font-semibold">Coming soon</p>
        <p className="text-text-secondary text-sm mt-1" style={{ lineHeight: 1.6 }}>
          Your dashboard, goals, projections and portfolio will live here.
        </p>
      </div>

      <BottomNav />
    </div>
  );
}
