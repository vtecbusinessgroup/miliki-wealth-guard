import { X } from "lucide-react";
import { type ReactNode } from "react";
import { useTheme } from "@/hooks/useTheme";

// ── Theme-aware BottomSheet ─────────────────────────────────────
// Reads isDay from useTheme so the sheet background, border, title,
// close button, and all exported style helpers are always in sync
// with the app-wide day/night toggle.

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const th   = useTheme();
  const isDay = th.mode === "day";

  // ── Background colours ──────────────────────────────────────
  // Day  → deep warm cream,  matching the Home tab page background
  // Night → near-black,  matching the existing dark UI
  const sheetBg     = isDay ? "#EDE0C4" : "#111111";
  const borderColor = isDay ? "rgba(168,134,12,0.30)" : "rgba(212,175,55,0.20)";
  const titleColor  = th.textPrimary;
  const closeColor  = isDay ? "#8B6914" : "#555555";
  const overlayBg   = isDay ? "rgba(80,60,10,0.35)" : "rgba(0,0,0,0.60)";

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: overlayBg,
        zIndex: 110,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        animation: "soft-fade-in 0.2s ease-out",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 430,
          background: sheetBg,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          borderTop: `1.5px solid ${borderColor}`,
          borderLeft: `1px solid ${borderColor}`,
          borderRight: `1px solid ${borderColor}`,
          padding: "24px 20px",
          maxHeight: "85vh",
          overflowY: "auto",
          animation: "slide-up-modal 0.25s ease-out",
          position: "relative",
          // Subtle inner shadow on day mode to feel premium
          boxShadow: isDay
            ? "0 -8px 40px rgba(139,105,20,0.12), inset 0 1px 0 rgba(255,255,255,0.4)"
            : "0 -8px 40px rgba(0,0,0,0.5)",
        }}
      >
        {/* ── Drag handle ──────────────────────────────────── */}
        <div style={{
          width: 36, height: 4, borderRadius: 999,
          background: isDay ? "rgba(139,105,20,0.25)" : "rgba(255,255,255,0.15)",
          margin: "-8px auto 18px",
        }} />

        {/* ── Close button ─────────────────────────────────── */}
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 20,
            right: 16,
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: isDay ? "rgba(139,105,20,0.10)" : "rgba(255,255,255,0.06)",
            border: `1px solid ${isDay ? "rgba(139,105,20,0.20)" : "rgba(255,255,255,0.08)"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "background 0.15s ease",
          }}
        >
          <X size={16} color={closeColor} />
        </button>

        {/* ── Title ────────────────────────────────────────── */}
        <h2
          className="font-display"
          style={{
            fontSize: 20,
            color: titleColor,
            fontWeight: 700,
            marginBottom: 16,
            paddingRight: 40,  // keep clear of close button
          }}
        >
          {title}
        </h2>

        {children}
      </div>
    </div>
  );
}

// ── Exported style helpers — now theme-aware via factory fn ────
// Usage in modals: const { inputStyle, labelStyle } = useSheetStyles();

export function useSheetStyles() {
  const th    = useTheme();
  const isDay = th.mode === "day";

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    background: isDay ? "#FBF6EC" : "#1A1A1A",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.28)" : "#2A2A2A"}`,
    borderRadius: 12,
    padding: "12px 14px",
    color: th.textPrimary,
    fontFamily: "Inter",
    fontSize: 14,
    outline: "none",
    transition: "border-color 0.2s",
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: "Inter",
    fontSize: 12,
    color: th.textMuted,
    marginBottom: 6,
    display: "block",
    fontWeight: 600,
    letterSpacing: 0.3,
  };

  const surfaceStyle: React.CSSProperties = {
    background: isDay ? "#E8DEC8" : "#1A1A1A",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.22)" : "#2A2A2A"}`,
    borderRadius: 14,
    padding: "14px",
  };

  const goldButton: React.CSSProperties = {
    width: "100%",
    background: "linear-gradient(135deg, #D4AF37, #A8860C)",
    color: "#0A0A0A",
    fontFamily: "Inter",
    fontWeight: 700,
    fontSize: 14,
    borderRadius: 12,
    padding: "14px 0",
    border: "none",
    marginTop: 8,
    cursor: "pointer",
    boxShadow: "0 4px 16px rgba(212,175,55,0.35)",
  };

  return { inputStyle, labelStyle, surfaceStyle, goldButton };
}

// ── Legacy static exports (kept for backward compat) ──────────
// These still work in files that haven't been updated yet.
// They always render in dark mode — update callers to useSheetStyles().
export const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "#1A1A1A",
  border: "1px solid #2A2A2A",
  borderRadius: 12,
  padding: "12px 14px",
  color: "#FFFFFF",
  fontFamily: "Inter",
  fontSize: 14,
  outline: "none",
};

export const labelStyle: React.CSSProperties = {
  fontFamily: "Inter",
  fontSize: 12,
  color: "#A0A0A0",
  marginBottom: 6,
  display: "block",
};

export const goldButton: React.CSSProperties = {
  width: "100%",
  background: "linear-gradient(135deg, #D4AF37, #A8860C)",
  color: "#0A0A0A",
  fontFamily: "Inter",
  fontWeight: 700,
  fontSize: 14,
  borderRadius: 12,
  padding: "14px 0",
  border: "none",
  marginTop: 8,
  cursor: "pointer",
};

// ── Pill components — now theme-aware ─────────────────────────
export function Pill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  const th    = useTheme();
  const isDay = th.mode === "day";

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: "0 0 auto",
        background: active
          ? "linear-gradient(135deg, #D4AF37, #A8860C)"
          : (isDay ? "#E2D5B5" : "#1A1A1A"),
        border: active
          ? "1px solid transparent"
          : `1px solid ${isDay ? "rgba(139,105,20,0.22)" : "#2A2A2A"}`,
        color: active ? "#0A0A0A" : th.textMuted,
        borderRadius: 999,
        padding: "6px 14px",
        fontFamily: "Inter",
        fontSize: 12,
        fontWeight: active ? 700 : 500,
        transition: "all 0.15s ease",
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

export function PillRow({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div
      className="flex overflow-x-auto hide-scrollbar"
      style={{ gap: 8, paddingBottom: 4 }}
    >
      {options.map((o) => (
        <Pill key={o} label={o} active={o === value} onClick={() => onChange(o)} />
      ))}
    </div>
  );
}
