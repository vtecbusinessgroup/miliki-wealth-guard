import { useState, CSSProperties } from "react";
import { ArrowLeft, KeyRound, MailCheck, Mail, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";
import {
  makeLabelStyle,
  makeInputStyle,
  makeGoldButton,
  makeCardStyle,
} from "@/components/AuthScreen";

/* ─────────────────────────────────────────────
   ForgotPassword
   Rendered inside AuthScreen when mode === "forgot".
   The parent already injects <style>{KEYFRAMES}</style>,
   so className="cta-primary" works here without extra CSS.
───────────────────────────────────────────── */
export function ForgotPassword({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const [email,   setEmail]   = useState("");
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);

  /* ── Shared style objects from AuthScreen factories ── */
  const cardStyle     = makeCardStyle(isDay);
  const dynLabel      = makeLabelStyle(theme);
  const dynInput      = makeInputStyle(isDay, theme);
  const dynGoldButton = makeGoldButton(isDay, theme);

  /* ── Input focus state ── */
  const defaultBorder = isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)";
  const borderColor   = focused ? theme.gold : defaultBorder;
  const inputShadow   = focused ? `0 0 0 3px ${theme.goldGlow}` : "none";
  const iconColor     = focused ? theme.gold : (isDay ? theme.goldDim : theme.textMuted);

  /* ── BackButton tokens (matches AuthScreen's BackButton exactly) ── */
  const backBg     = isDay ? "#FFFFFF"                     : "rgba(255,255,255,0.05)";
  const backHover  = isDay ? "rgba(255,255,255,0.85)"      : "rgba(255,255,255,0.09)";
  const backShadow = isDay ? "0 2px 8px rgba(0,0,0,0.08)" : "none";

  const send = async () => {
    if (!email.trim() || !email.includes("@"))
      return notify.warning("Enter a valid email");
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
    } catch (e: any) {
      notify.warning(e.message ?? "Could not send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>

      {/* ── BACK BUTTON — matches AuthScreen's BackButton ── */}
      <button
        onClick={onBack}
        aria-label="Back"
        style={{
          background: backBg,
          border: isDay ? "1px solid rgba(0,0,0,0.06)" : "none",
          borderRadius: "50%",
          width: 38, height: 38,
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer",
          marginBottom: 16,
          alignSelf: "flex-start",
          boxShadow: backShadow,
          transition: "background 0.2s ease",
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = backHover; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = backBg; }}
      >
        <ArrowLeft size={18} color={theme.gold} />
      </button>

      {/* ── FORM STATE ── */}
      {!sent ? (

        /* ── Solid white card (day) / glass card (night) — same as SignInForm ── */
        <div style={cardStyle}>

          {/* Key icon with pulsing gold aura — mirrors CrownHero */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}>
            <div style={{ position: "relative" }}>
              <div style={{
                position: "absolute", inset: -20, borderRadius: "50%",
                background: "radial-gradient(circle, rgba(212,175,55,0.18) 0%, transparent 70%)",
                animation: "crownPulse 3s ease-in-out infinite",
              }} />
              <KeyRound
                size={40}
                color={theme.gold}
                strokeWidth={1.5}
                style={{ position: "relative", zIndex: 1 }}
              />
            </div>
          </div>

          {/* Title */}
          <h2 style={{
            fontFamily: "'Georgia', 'Times New Roman', serif",
            fontSize: 22,
            fontWeight: 700,
            color: theme.textPrimary,
            textAlign: "center",
            margin: "16px 0 6px",
          }}>
            Reset Password
          </h2>

          {/* Subtitle */}
          <p style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 13,
            color: theme.textMuted,
            textAlign: "center",
            lineHeight: 1.6,
            margin: "0 0 20px",
          }}>
            Enter your email address and we will send you a password reset link.
          </p>

          {/* ── EMAIL INPUT — mirrors IconInput from AuthScreen ── */}
          <div style={{ marginBottom: 14 }}>
            <label style={dynLabel}>Email</label>
            <div style={{ position: "relative" }}>
              <span style={{
                position: "absolute", left: 14, top: "50%",
                transform: "translateY(-50%)",
                color: iconColor,
                display: "flex", alignItems: "center",
                pointerEvents: "none",
                transition: "color 0.2s ease",
              }}>
                <Mail size={16} />
              </span>
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={{
                  ...dynInput,
                  border: `1px solid ${borderColor}`,
                  boxShadow: inputShadow,
                }}
              />
            </div>
          </div>

          {/* ── GOLD CTA with pulseGlow (cta-primary class from AuthScreen KEYFRAMES) ── */}
          <button
            className="cta-primary"
            onClick={send}
            disabled={loading}
            style={{
              ...dynGoldButton,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? "not-allowed" : "pointer",
            }}
            onMouseEnter={(e) => {
              if (!loading)
                (e.currentTarget as HTMLButtonElement).style.opacity = "0.88";
            }}
            onMouseLeave={(e) => {
              if (!loading)
                (e.currentTarget as HTMLButtonElement).style.opacity = "1";
            }}
          >
            {loading ? "Sending…" : "Send Reset Link"}
          </button>

          {/* ── SECURE BADGE — mirrors SecureBadge from AuthScreen ── */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            gap: 6, marginTop: 16, paddingTop: 14,
            borderTop: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)"}`,
          }}>
            <Lock size={11} color={theme.textMuted} />
            <span style={{
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              color: theme.textMuted,
              letterSpacing: "0.06em",
            }}>
              256-BIT ENCRYPTED · SECURE &amp; PRIVATE
            </span>
          </div>

        </div>

      ) : (

        /* ── SUCCESS STATE — same card, green success glow ── */
        <div style={cardStyle}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>

            {/* MailCheck icon with green aura */}
            <div style={{ position: "relative", marginBottom: 4 }}>
              <div style={{
                position: "absolute", inset: -20, borderRadius: "50%",
                background: "radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 70%)",
                animation: "crownPulse 3s ease-in-out infinite",
              }} />
              <MailCheck
                size={40}
                color="#22C55E"
                strokeWidth={1.5}
                style={{ position: "relative", zIndex: 1 }}
              />
            </div>

            <h2 style={{
              fontFamily: "'Georgia', 'Times New Roman', serif",
              fontSize: 22,
              fontWeight: 700,
              color: theme.textPrimary,
              textAlign: "center",
              margin: "16px 0 8px",
            }}>
              Reset Link Sent
            </h2>

            <p style={{
              fontFamily: "Inter, sans-serif",
              fontSize: 13,
              color: theme.textMuted,
              textAlign: "center",
              lineHeight: 1.6,
              margin: 0,
            }}>
              We sent a password reset link to{" "}
              <span style={{ color: theme.gold, fontWeight: 600 }}>{email}</span>
              . Click the link in your email to set a new password.
            </p>

            {/* Back to Sign In */}
            <button
              onClick={onBack}
              style={{
                background: "transparent",
                border: "none",
                color: theme.gold,
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                fontWeight: 700,
                marginTop: 24,
                cursor: "pointer",
                letterSpacing: "0.01em",
              }}
            >
              Back to Sign In
            </button>

          </div>
        </div>

      )}
    </div>
  );
}
