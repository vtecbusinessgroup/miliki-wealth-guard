import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { createElement } from "react";

export type ThemeMode = "day" | "night";

export interface Theme {
  mode: ThemeMode;
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  surfaceBg: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  gold: string;
  goldDim: string;
  goldGlow: string;
  heroGradient: string;
  heroGlow: string;
}

export const NIGHT: Theme = {
  mode: "night",
  pageBg: "#0A0A0A",
  cardBg: "linear-gradient(145deg, #1C1A00 0%, #1A1200 40%, #0D0C00 100%)",
  cardBorder: "rgba(212,175,55,0.35)",
  surfaceBg: "#111111",
  surfaceBorder: "rgba(212,175,55,0.12)",
  textPrimary: "#FFFFFF",
  textSecondary: "#CCCCCC",
  textMuted: "#A0A0A0",
  gold: "#D4AF37",
  goldDim: "rgba(212,175,55,0.7)",
  goldGlow: "rgba(212,175,55,0.15)",
  heroGradient: "linear-gradient(145deg, #1C1A00 0%, #1A1200 40%, #0D0C00 100%)",
  heroGlow: "0 4px 32px rgba(212,175,55,0.10), inset 0 1px 0 rgba(212,175,55,0.12)",
};

export const DAY: Theme = {
  mode: "day",
  pageBg: "#EDE0C4",
  cardBg: "linear-gradient(145deg, #2A2200 0%, #1E1800 50%, #141000 100%)",
  cardBorder: "rgba(212,175,55,0.6)",
  surfaceBg: "#E2D5B5",
  surfaceBorder: "rgba(168,134,12,0.25)",
  textPrimary: "#1A1400",
  textSecondary: "#2A2000",
  textMuted: "#6B5A2A",
  gold: "#8B6914",
  goldDim: "rgba(139,105,20,0.8)",
  goldGlow: "rgba(139,105,20,0.12)",
  heroGradient: "linear-gradient(145deg, #2A2200 0%, #1E1800 50%, #141000 100%)",
  heroGlow: "0 6px 40px rgba(139,105,20,0.20), inset 0 1px 0 rgba(212,175,55,0.2)",
};

const STORAGE_KEY = "miliki_theme_override";

// ─── Time-based mode ──────────────────────────────────────────────────────────
//
//   Day   → 07:00 – 18:59  (7:00 AM  to  6:59 PM)
//   Night → 19:00 – 06:59  (7:00 PM  to  6:59 AM)
//
//   Uses the device's LOCAL clock — completely independent of the OS
//   dark/light mode preference. A phone in OS dark-mode at noon still
//   receives day theme; a phone in OS light-mode at midnight gets night.

function getTimeBasedMode(): ThemeMode {
  const hour = new Date().getHours(); // 0-23, device local time
  return hour >= 7 && hour <= 18 ? "day" : "night";
}

// ─── Initial mode resolution ──────────────────────────────────────────────────
//
//   Priority order:
//     1. User's explicit manual override (stored in localStorage)  ← always wins
//     2. Device clock (time-based automatic)                       ← new default
//
//   Previously this fell back to hardcoded "day", which meant the night
//   SplashScreen background never showed regardless of the time.

function getInitialMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "day" || stored === "night") return stored;
  } catch {}
  // No manual override stored → determine from device clock
  return getTimeBasedMode();
}

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getInitialMode);

  const theme = mode === "day" ? DAY : NIGHT;

  // Persist page background on <html> so there's no flash on nav
  useEffect(() => {
    document.documentElement.style.background = theme.pageBg;
    document.body.style.background = theme.pageBg;
  }, [theme.pageBg]);

  // ── Automatic time-based switching ────────────────────────────────────────
  //
  //   Polls every 30 seconds. When the clock crosses 07:00 or 19:00 the
  //   theme flips automatically — no app restart needed.
  //
  //   Only fires when the user has NO manual override stored. If a user
  //   explicitly chose "night" in ProfileScreen, their choice is respected
  //   and the auto-switch stays silent until they clear the override.

  useEffect(() => {
    const id = setInterval(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
          // No manual preference → keep in sync with the clock
          const timeBased = getTimeBasedMode();
          setModeState(prev => (prev !== timeBased ? timeBased : prev));
        }
      } catch {
        // localStorage unavailable → always follow the clock
        const timeBased = getTimeBasedMode();
        setModeState(prev => (prev !== timeBased ? timeBased : prev));
      }
    }, 30_000); // 30-second poll — reliable across background, sleep, DST

    return () => clearInterval(id);
  }, []);

  const setMode = (next: ThemeMode) => {
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
    setModeState(next);
  };

  const toggleTheme = () => setMode(mode === "day" ? "night" : "day");

  return createElement(
    ThemeContext.Provider,
    { value: { theme, toggleTheme, setMode } },
    children,
  );
}

/** Use inside any screen — returns full theme object */
export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx.theme;
}

/** Use inside ProfileScreen to get the toggle + setter */
export function useThemeControls(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useThemeControls must be used inside <ThemeProvider>");
  return ctx;
}
