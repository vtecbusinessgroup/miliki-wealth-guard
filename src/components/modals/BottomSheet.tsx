import { X } from "lucide-react";
import { type ReactNode } from "react";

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
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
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
          background: "#111111",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          borderTop: "1px solid rgba(212,175,55,0.2)",
          padding: "24px 20px",
          maxHeight: "85vh",
          overflowY: "auto",
          animation: "slide-up-modal 0.25s ease-out",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "transparent",
            border: "none",
            zIndex: 2,
          }}
        >
          <X size={20} color="#555555" />
        </button>
        <h2
          className="font-display"
          style={{ fontSize: 20, color: "#FFFFFF", fontWeight: 700, marginBottom: 16 }}
        >
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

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

export function Pill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: "0 0 auto",
        background: active ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "#1A1A1A",
        border: active ? "1px solid transparent" : "1px solid #2A2A2A",
        color: active ? "#0A0A0A" : "#A0A0A0",
        borderRadius: 999,
        padding: "6px 14px",
        fontFamily: "Inter",
        fontSize: 12,
        fontWeight: active ? 700 : 500,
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
