import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { TermsModal } from "./auth/TermsModal";
import { PrivacyPolicyModal } from "./auth/PrivacyPolicyModal";
import { OtpVerification } from "./auth/OtpVerification";
import { ForgotPassword } from "./auth/ForgotPassword";
import { useRecordTermsAcceptance } from "@/hooks/useMilikiData";
import { BiometricSignIn } from "./auth/BiometricSignIn";
import { useTheme } from "@/hooks/useTheme";

type Mode = "landing" | "signup" | "signin" | "otp" | "forgot";

// ── Auth CSS animations ─────────────────────────────────────────
const AUTH_CSS = `
  @keyframes auth-fade-up {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes auth-crown-drop {
    0%   { opacity: 0; transform: translateY(-20px) scale(0.8); }
    60%  { transform: translateY(4px) scale(1.05); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes auth-shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  .auth-fade-up    { animation: auth-fade-up 0.4s ease both; }
  .auth-crown-drop { animation: auth-crown-drop 0.55s cubic-bezier(0.34,1.56,0.64,1) both; }
`;

// ── Themed style factories — no more static imports from BottomSheet ──
function useAuthStyles() {
  const th = useTheme();
  const isDay = th.mode === "day";

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    background: isDay ? "#FBF6EC" : "#1A1A1A",
    border: `1px solid ${isDay ? "rgba(139,105,20,0.30)" : "rgba(212,175,55,0.18)"}`,
    borderRadius: 12,
    padding: "13px 14px",
    fontFamily: "Inter",
    fontSize: 14,
    color: th.textPrimary,
    outline: "none",
    transition: "border-color 0.2s",
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: "Inter",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 1.2,
    color: th.textMuted,
    display: "block",
    marginBottom: 6,
    textTransform: "uppercase" as const,
  };

  const goldButton: React.CSSProperties = {
    width: "100%",
    background: "linear-gradient(135deg, #D4AF37, #A8860C)",
    color: "#0A0A0A",
    fontFamily: "Inter",
    fontWeight: 700,
    fontSize: 14,
    borderRadius: 12,
    padding: "15px 0",
    border: "none",
    cursor: "pointer",
    boxShadow: "0 4px 20px rgba(212,175,55,0.35)",
    transition: "opacity 0.2s ease",
  };

  const outlineButton: React.CSSProperties = {
    width: "100%",
    background: "transparent",
    border: `1.5px solid ${isDay ? "rgba(139,105,20,0.55)" : "#D4AF37"}`,
    color: isDay ? "#8B6914" : "#D4AF37",
    fontFamily: "Inter",
    fontWeight: 700,
    fontSize: 14,
    borderRadius: 12,
    padding: "15px 0",
    cursor: "pointer",
    transition: "all 0.2s ease",
  };

  return { th, isDay, inputStyle, labelStyle, goldButton, outlineButton };
}

// ── Password field ──────────────────────────────────────────────
function PasswordField({
  label, placeholder, value, onChange,
}: {
  label: string; placeholder: string; value: string; onChange: (v: string) => void;
}) {
  const { inputStyle, labelStyle, th, isDay } = useAuthStyles();
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div style={{ position: "relative" }}>
        <input
          style={{ ...inputStyle, paddingRight: 48 }}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          style={{
            position: "absolute", right: 12, top: "50%",
            transform: "translateY(-50%)",
            background: "transparent", border: "none", padding: 4,
            cursor: "pointer",
            color: visible ? th.gold : th.textMuted,
            display: "flex", alignItems: "center",
            transition: "color 0.2s ease",
          }}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

// ── Main AuthScreen ─────────────────────────────────────────────
export function AuthScreen() {
  const navigate = useNavigate();
  const { th, isDay, goldButton, outlineButton } = useAuthStyles();
  const [mode, setMode] = useState<Mode>("landing");
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [pendingSignup, setPendingSignup] = useState<{
    email: string; fullName: string;
  } | null>(null);

  const textPrimary = th.textPrimary;
  const textMuted   = th.textMuted;
  const textSub     = isDay ? "#7A6030" : "#A0A0A0";
  const divider     = isDay ? "rgba(139,105,20,0.18)" : "rgba(212,175,55,0.15)";
  const gold        = th.gold;

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      minHeight: "100dvh",
      background: th.pageBg,
      padding: "64px 24px 40px",
    }}>
      <style>{AUTH_CSS}</style>

      {/* Back button */}
      {mode !== "landing" && mode !== "otp" && mode !== "forgot" && (
        <button
          onClick={() => setMode("landing")}
          aria-label="Back"
          className="auth-fade-up"
          style={{
            background: "transparent", border: "none",
            marginBottom: 12, alignSelf: "flex-start", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6,
          }}
        >
          <ArrowLeft size={22} color={gold} />
          <span style={{ fontFamily: "Inter", fontSize: 13, color: gold, fontWeight: 600 }}>Back</span>
        </button>
      )}

      {/* Brand header */}
      {mode !== "otp" && mode !== "forgot" && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          {/* Crown with animated glow ring */}
          <div className="auth-crown-drop" style={{ position: "relative", marginBottom: 16 }}>
            <div style={{
              position: "absolute", inset: -8, borderRadius: "50%",
              background: `radial-gradient(circle, ${gold}30 0%, transparent 70%)`,
            }} />
            <Crown
              size={44} strokeWidth={1.5}
              color={gold}
              style={{ position: "relative", zIndex: 1 }}
            />
          </div>

          {/* Title with shimmer on landing */}
          <h1
            className="font-display auth-fade-up"
            style={{
              fontSize: 26, fontWeight: 800, marginBottom: 8,
              animationDelay: "0.1s",
              ...(mode === "landing" ? {
                background: `linear-gradient(90deg, ${textPrimary} 0%, ${gold} 40%, ${textPrimary} 80%)`,
                backgroundSize: "200% auto",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                animation: "auth-shimmer 3.5s linear infinite, auth-fade-up 0.4s ease both 0.1s",
              } : { color: textPrimary }),
            }}
          >
            {mode === "landing" && "Welcome to MILIKI"}
            {mode === "signup" && "Create Your Account"}
            {mode === "signin" && "Welcome Back"}
          </h1>
          <p className="auth-fade-up" style={{ fontSize: 13, color: textSub, animationDelay: "0.18s", fontFamily: "Inter", lineHeight: 1.6 }}>
            {mode === "landing" && "Your financial co-pilot is ready."}
            {mode === "signup" && "Start tracking your wealth in minutes."}
            {mode === "signin" && "Sign in to continue your journey."}
          </p>
        </div>
      )}

      {/* Content area */}
      <div style={{ flex: 1, width: "100%", maxWidth: 380, alignSelf: "center", marginTop: 32 }}>

        {/* ── Landing ── */}
        {mode === "landing" && (
          <div className="flex flex-col auth-fade-up" style={{ gap: 12, animationDelay: "0.22s" }}>
            <button onClick={() => setTermsOpen(true)} style={goldButton}>
              Create Account
            </button>
            <button onClick={() => setMode("signin")} style={outlineButton}>
              I Already Have an Account
            </button>

            {/* Divider */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "4px 0" }}>
              <div style={{ flex: 1, height: 1, background: divider }} />
              <span style={{ fontFamily: "Inter", fontSize: 10, color: textMuted, letterSpacing: 1 }}>SECURE & PRIVATE</span>
              <div style={{ flex: 1, height: 1, background: divider }} />
            </div>

            {/* Trust badges */}
            <div style={{ display: "flex", justifyContent: "center", gap: 20 }}>
              {["🔒 Encrypted", "🇰🇪 Built for Kenya", "✦ MILIKI Rank"].map((b) => (
                <span key={b} style={{ fontFamily: "Inter", fontSize: 10, color: textSub, fontWeight: 500 }}>{b}</span>
              ))}
            </div>

            {/* Legal */}
            <div style={{ textAlign: "center", marginTop: 4 }}>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: textSub, lineHeight: 1.6 }}>
                By continuing, you agree to our
              </p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 4 }}>
                <button onClick={() => setTermsOpen(true)} style={{ background: "none", border: "none", padding: 0, fontFamily: "Inter", fontSize: 11, color: gold, fontWeight: 600, cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3 }}>
                  Terms of Service
                </button>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: textSub }}>and</span>
                <button onClick={() => setPrivacyOpen(true)} style={{ background: "none", border: "none", padding: 0, fontFamily: "Inter", fontSize: 11, color: "#22C55E", fontWeight: 600, cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3 }}>
                  Privacy Policy
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === "signup" && (
          <SignUpForm
            onSubmitted={(email, fullName) => {
              setPendingSignup({ email, fullName });
              setMode("otp");
            }}
          />
        )}
        {mode === "signin" && (
          <SignInForm
            onDone={() => navigate({ to: "/home" })}
            onForgot={() => setMode("forgot")}
          />
        )}
        {mode === "otp" && pendingSignup && (
          <OtpVerification
            email={pendingSignup.email}
            fullName={pendingSignup.fullName}
            onBack={() => setMode("signup")}
            onVerified={() => navigate({ to: "/home" })}
          />
        )}
        {mode === "forgot" && (
          <ForgotPassword onBack={() => setMode("signin")} />
        )}
      </div>

      <TermsModal
        open={termsOpen}
        onDecline={() => setTermsOpen(false)}
        onOpenPrivacy={() => { setTermsOpen(false); setPrivacyOpen(true); }}
        onAccept={() => { setTermsOpen(false); setMode("signup"); }}
      />
      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}

// ── Sign Up Form ────────────────────────────────────────────────
function SignUpForm({ onSubmitted }: { onSubmitted: (email: string, fullName: string) => void }) {
  const { inputStyle, labelStyle, goldButton } = useAuthStyles();
  const [fullName, setFullName] = useState("");
  const [email, setEmail]       = useState("");
  const [phone, setPhone]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const recordTerms = useRecordTermsAcceptance();

  const submit = async () => {
    if (!fullName.trim()) return notify.warning("Enter your full name");
    if (!email.trim())    return notify.warning("Enter your email");
    if (password.length < 8) return notify.warning("Password must be at least 8 characters");
    if (password !== confirm)  return notify.warning("Passwords don't match");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(), password,
        options: {
          emailRedirectTo: `${window.location.origin}/home`,
          data: { full_name: fullName.trim(), phone: phone.trim() },
        },
      });
      if (error) throw error;
      recordTerms.mutate();
      onSubmitted(email.trim(), fullName.trim());
    } catch (e: any) {
      notify.warning(e.message ?? "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col auth-fade-up" style={{ gap: 12 }}>
      <div>
        <label style={labelStyle}>Full Name</label>
        <input style={inputStyle} placeholder="e.g. John Doe" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Email</label>
        <input style={inputStyle} type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Phone</label>
        <input style={inputStyle} type="tel" placeholder="+254 7XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Min 8 characters" value={password} onChange={setPassword} />
      <PasswordField label="Confirm Password" placeholder="Re-enter password" value={confirm} onChange={setConfirm} />
      <button onClick={submit} disabled={loading} style={{ ...goldButton, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
        {loading ? "Creating account…" : "Create My Account"}
      </button>
    </div>
  );
}

// ── Sign In Form ────────────────────────────────────────────────
function SignInForm({ onDone, onForgot }: { onDone: () => void; onForgot: () => void }) {
  const { inputStyle, labelStyle, goldButton, th } = useAuthStyles();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);

  const submit = async () => {
    if (!email || !password) return notify.warning("Enter your email and password");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      notify.success("Welcome back!");
      onDone();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col auth-fade-up" style={{ gap: 12 }}>
      <div>
        <label style={labelStyle}>Email</label>
        <input style={inputStyle} type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Your password" value={password} onChange={setPassword} />
      <button onClick={submit} disabled={loading} style={{ ...goldButton, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
        {loading ? "Signing in…" : "Sign In"}
      </button>
      <BiometricSignIn onDone={onDone} />
      <button
        onClick={onForgot}
        style={{ background: "transparent", border: "none", color: th.gold, fontFamily: "Inter", fontSize: 13, marginTop: 4, cursor: "pointer", fontWeight: 600 }}
      >
        Forgot Password?
      </button>
    </div>
  );
}
