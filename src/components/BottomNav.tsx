import { Link, useRouterState } from "@tanstack/react-router";
import { House, Target, BarChart2, Briefcase, Sparkles, User, type LucideIcon } from "lucide-react";
import { FeedbackButton } from "./FeedbackButton";

const tabs: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/home", label: "Home", icon: House },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/projector", label: "Projector", icon: BarChart2 },
  { to: "/portfolio", label: "Portfolio", icon: Briefcase },
  { to: "/mali", label: "MILIKI AI", icon: Sparkles },
  { to: "/profile", label: "Profile", icon: User },
];

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <>
      <FeedbackButton />
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-50"
        style={{
          background: "#111111",
          borderTop: "1px solid rgba(212,175,55,0.15)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <ul className="flex items-stretch justify-around px-2 pt-2 pb-5">
          {tabs.map(({ to, label, icon: Icon }) => {
            const active = pathname === to;
            const color = active ? "#D4AF37" : "#8C8C8C";
            return (
              <li key={to} className="flex-1">
                <Link
                  to={to}
                  className="flex flex-col items-center gap-1 py-1"
                  style={{ color }}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                  <span className={`text-[10.5px] whitespace-nowrap ${active ? "font-bold" : "font-semibold"}`} style={{ fontFamily: "Inter" }}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}