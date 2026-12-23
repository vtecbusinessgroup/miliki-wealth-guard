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

// ─── Default mode ─────────────────────────────────────────────────────────────
//
//   MILIKI opens in LIGHT (day) mode for everyone, at any hour of the day.
//   The only way it changes is when the user picks Dark themselves under
//   Profile → Settings → Appearance; that choice is remembered on the device.

function getInitialMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "day" || stored === "night") return stored;
  } catch {}
  return "day";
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
