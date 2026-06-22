import { useState, useEffect } from "react";

export type ThemeMode = "day" | "night";

export interface Theme {
  mode: ThemeMode;
  // Backgrounds
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  surfaceBg: string;
  surfaceBorder: string;
  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  // Brand
  gold: string;
  goldDim: string;
  goldGlow: string;
  // Card hero gradient
  heroGradient: string;
  heroGlow: string;
}

const NIGHT: Theme = {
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

const DAY: Theme = {
  mode: "day",
  pageBg: "#F5F0E8",
  cardBg: "linear-gradient(145deg, #2A2200 0%, #1E1800 50%, #141000 100%)",
  cardBorder: "rgba(212,175,55,0.6)",
  surfaceBg: "#FFFFFF",
  surfaceBorder: "rgba(168,134,12,0.2)",
  textPrimary: "#1A1400",
  textSecondary: "#2A2000",
  textMuted: "#6B5A2A",
  gold: "#8B6914",
  goldDim: "rgba(139,105,20,0.8)",
  goldGlow: "rgba(139,105,20,0.12)",
  heroGradient: "linear-gradient(145deg, #2A2200 0%, #1E1800 50%, #141000 100%)",
  heroGlow: "0 6px 40px rgba(139,105,20,0.20), inset 0 1px 0 rgba(212,175,55,0.2)",
};

function getMode(): ThemeMode {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? "day" : "night";
}

export function useTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(() =>
    getMode() === "day" ? DAY : NIGHT
  );

  useEffect(() => {
    // Recheck every minute
    const interval = setInterval(() => {
      const mode = getMode();
      setTheme(mode === "day" ? DAY : NIGHT);
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  return theme;
}