// FIX: Replaced TanStack Router <Link> with plain <a> tags.
// TanStack Start with target:"cloudflare-module" SSR-renders every route on
// the Worker. Soft navigation via <Link> triggers a server SSR fetch per tab,
// which crashes before React mounts. Hard navigation via <a href> bypasses SSR
// and lets each route's HomeClientOnly-style guard handle mounting safely.
// useRouterState replaced with window.location.pathname for active tab detection.

import { useEffect, useState } from "react";
import { House, Target, BarChart2, Briefcase, Sparkles, User, type LucideIcon } from "lucide-react";
import { FeedbackButton } from "./FeedbackButton";

const tabs: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/home",      label: "Home",      icon: House     },
  { to: "/goals",     label: "Goals",     icon: Target    },
  { to: "/projector", label: "Projector", icon: BarChart2 },
  { to: "/portfolio", label: "Portfolio", icon: Briefcase },
  { to: "/mali",      label: "MILIKI AI", icon: Sparkles  },
  { to: "/profile",   label: "Profile",   icon: User      },
];

export function BottomNav() {
  // Read pathname client-side only to avoid SSR mismatch.
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname);
  }, []);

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
            const color  = active ? "#D4AF37" : "#555555";
            return (
              <li key={to} className="flex-1">
                <a
                  href={to}
                  className="flex flex-col items-center gap-1 py-1"
                  style={{ color, textDecoration: "none" }}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                  <span className="text-[10px] font-medium tracking-wide">{label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

