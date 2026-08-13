import { useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@/hooks/useTheme";
import { TermsModal } from "./auth/TermsModal";
import { PrivacyPolicyModal } from "./auth/PrivacyPolicyModal";

const GREEN = "#22C55E";

export function LegalTrustBar() {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const [termsOpen,   setTermsOpen]   = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  /* ── Exact same tokens as AuthScreen ── */
  const trustBarBg     = isDay ? "#FFFFFF"                     : "rgba(255,255,255,0.02)";
  const trustBarBorder = isDay ? "rgba(0,0,0,0.04)"            : "rgba(255,255,255,0.04)";
  const trustBarShadow = isDay ? "0 4px 20px rgba(0,0,0,0.04)" : "none";
  const hairline       = isDay ? "rgba(0,0,0,0.06)"            : "rgba(255,255,255,0.05)";
  const agreeColor     = isDay ? theme.textMuted               : "rgba(255,255,255,0.35)";
  const iconRingBg     = isDay ? "#F3EFE8"                     : "rgba(255,255,255,0.10)";
  const iconRingBorder = isDay ? "rgba(0,0,0,0.08)"            : "rgba(255,255,255,0.14)";
  const goldDivider    = isDay ? "rgba(139,105,20,0.18)"       : "rgba(212,175,55,0.18)";
  const vtecGlow       = isDay ? "rgba(0,0,0,0.06)"            : "rgba(255,255,255,0.08)";
  const corporateBy    = isDay ? theme.textMuted               : "rgba(255,255,255,0.30)";

  return (
    <>
      {/* ── PREMIUM TRUST BAR ── */}
      <div style={{
        marginTop: 24,
        marginBottom: 16,
        padding: "16px 12px",
        background: trustBarBg,
        backdropFilter: isDay ? "none" : "blur(4px)",
        WebkitBackdropFilter: isDay ? "none" : "blur(4px)",
        borderRadius: 16,
        border: `1px solid ${trustBarBorder}`,
        boxShadow: trustBarShadow,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        boxSizing: "border-box",
      }}>

        {/* Top hairline divider */}
        <div style={{
          width: "80%", height: 1,
          background: hairline,
          marginBottom: 14,
        }} />

        {/* Agree text */}
        <p style={{
          margin: "0 0 8px",
          fontFamily: "Inter, sans-serif",
          fontSize: 10,
          color: agreeColor,
          letterSpacing: "0.02em",
          textAlign: "center",
        }}>
          By continuing, you agree to our
        </p>

        {/* Legal pill buttons */}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
          <button
            onClick={() => setTermsOpen(true)}
            style={{
              background: "rgba(212,175,55,0.08)",
              border: "1px solid rgba(212,175,55,0.18)",
              borderRadius: 8, padding: "4px 12px",
              color: theme.gold,
              fontFamily: "Inter, sans-serif", fontWeight: 600,
              fontSize: 11, cursor: "pointer", letterSpacing: "0.01em",
              transition: "background 0.2s ease",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(212,175,55,0.14)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(212,175,55,0.08)"; }}
          >
            Terms of Service
          </button>
          <button
            onClick={() => setPrivacyOpen(true)}
            style={{
              background: "rgba(34,197,94,0.08)",
              border: "1px solid rgba(34,197,94,0.18)",
              borderRadius: 8, padding: "4px 12px",
              color: GREEN,
              fontFamily: "Inter, sans-serif", fontWeight: 600,
              fontSize: 11, cursor: "pointer", letterSpacing: "0.01em",
              transition: "background 0.2s ease",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(34,197,94,0.14)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(34,197,94,0.08)"; }}
          >
            Privacy Policy
          </button>
        </div>

        {/* Branded icon row */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 18 }}>
          <div style={{
            width: 40, height: 40, borderRadius: "50%",
            background: iconRingBg,
            border: `1px solid ${iconRingBorder}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: `0 0 20px ${theme.goldGlow}`,
            flexShrink: 0,
          }}>
            <img src="/miliki-icon-512.png" alt="MILIKI"
              style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "contain" }} />
          </div>
          <div style={{ width: 1, height: 24, background: goldDivider }} />
          <div style={{
            width: 40, height: 40, borderRadius: "50%",
            background: iconRingBg,
            border: `1px solid ${iconRingBorder}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: `0 0 20px ${vtecGlow}`,
            flexShrink: 0,
          }}>
            <img src="/vtec-icon-512.png" alt="VTEC Business Group"
              style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "contain" }} />
          </div>
        </div>

        {/* Corporate name */}
        <p style={{ margin: "10px 0 0", fontFamily: "Inter, sans-serif", fontSize: 10 }}>
          <span style={{ color: theme.gold, fontWeight: 700, letterSpacing: "0.03em" }}>MILIKI</span>
          <span style={{ color: corporateBy, fontWeight: 400, letterSpacing: "0.04em" }}>
            {" "}by VTEC Business Group
          </span>
        </p>
      </div>

      {/* ── Modals via React Portal — escapes overflow:hidden entirely ── */}
      {createPortal(
        <TermsModal
          open={termsOpen}
          onDecline={() => setTermsOpen(false)}
          onOpenPrivacy={() => { setTermsOpen(false); setPrivacyOpen(true); }}
          onAccept={() => setTermsOpen(false)}
        />,
        document.body
      )}
      {createPortal(
        <PrivacyPolicyModal
          open={privacyOpen}
          onClose={() => setPrivacyOpen(false)}
        />,
        document.body
      )}
    </>
  );
}
