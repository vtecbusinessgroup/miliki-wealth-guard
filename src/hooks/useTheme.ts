// This file exists so every existing screen that imports from "@/hooks/useTheme"
// continues to work without any changes. All logic lives in ThemeContext.tsx.
export type { ThemeMode, Theme } from "./ThemeContext";
export { useTheme, useThemeControl, ThemeProvider, NIGHT, DAY } from "./ThemeContext";
