import { useState, CSSProperties } from "react";
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';
import { useNavigate } from "@tanstack/react-router";
import {
  Crown, ArrowLeft, Eye, EyeOff,
  Mail, Lock, User, Smartphone,
  Shield, Zap, BarChart2, Target, Brain, TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { TermsModal } from "./auth/TermsModal";
import { PrivacyPolicyModal } from "./auth/PrivacyPolicyModal";
import { OtpVerification } from "./auth/OtpVerification";
import { ForgotPassword } from "./auth/ForgotPassword";
import { useRecordTermsAcceptance } from "@/hooks/useMilikiData";
import { BiometricSignIn } from "./auth/BiometricSignIn";
import { useTheme, Theme, NIGHT } from "@/hooks/useTheme";

/* ─────────────────────────────────────────────
   STATIC BRAND COLORS (non-theme, intentional)
───────────────────────────────────────────── */
const GREEN  = "#22C55E";
const BLUE   = "#3B82F6";
const PURPLE = "#A855F7";

/* ─────────────────────────────────────────────
   DYNAMIC STYLE FACTORIES
   Use these in any component that calls useTheme()
───────────────────────────────────────────── */
export const makeLabelStyle = (theme: Theme): CSSProperties => ({
  display: "block",
  fontFamily: "Inter, sans-serif",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: theme.textMuted,
  marginBottom: 6,
});

export const makeInputStyle = (isDay: boolean, theme: Theme): CSSProperties => ({
  width: "100%",
  /* Light mode: bright warm beige so inputs pop clearly off the white card.
     Night mode: classic translucent dark glass.                              */
  background: isDay ? "#F3EFE8" : "rgba(255,255,255,0.04)",
  border: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"}`,
  borderRadius: 12,
  padding: "13px 16px 13px 44px",
  color: theme.textPrimary,
  fontFamily: "Inter, sans-serif",
  fontSize: 14,
  outline: "none",
  boxSizing: "border-box",
  transition: "border 0.2s ease, box-shadow 0.2s ease",
});

export const makeGoldButton = (isDay: boolean, theme: Theme): CSSProperties => ({
  width: "100%",
  background: isDay
    ? "linear-gradient(135deg, #A8860C 0%, #8B6914 100%)"
    : "linear-gradient(135deg, #D4AF37 0%, #A8860C 100%)",
  border: "none",
  borderRadius: 14,
  padding: "15px 0",
  /* White text on dark-gold in cream; near-black text on bright gold in night */
  color: isDay ? "#FFFFFF" : "#0A0A05",
  fontFamily: "Inter, sans-serif",
  fontWeight: 700,
  fontSize: 15,
  cursor: "pointer",
  letterSpacing: "0.02em",
  /* Light: stronger, punchy shadow. Night: glowy, diffuse. */
  boxShadow: isDay
    ? "0 4px 16px rgba(139,105,20,0.25)"
    : "0 4px 28px rgba(212,175,55,0.15)",
  transition: "opacity 0.2s ease, transform 0.15s ease",
});

/* Solid card helper — the key upgrade for light mode.
   Replaces glassmorphism on cream, keeps glass in night. */
export const makeCardStyle = (isDay: boolean): CSSProperties => ({
  background: isDay ? "#FFFFFF" : "rgba(255,255,255,0.03)",
  backdropFilter: isDay ? "none" : "blur(12px)",
  WebkitBackdropFilter: isDay ? "none" : "blur(12px)",
  border: `1px solid ${isDay ? "rgba(0,0,0,0.04)" : "rgba(212,175,55,0.12)"}`,
  borderRadius: 24,
  padding: "24px 20px",
  boxShadow: isDay ? "0 4px 20px rgba(0,0,0,0.04)" : "none",
});

/* ─────────────────────────────────────────────
   LEGACY EXPORTS — dark-mode defaults for backward
   compat with OtpVerification, ForgotPassword, etc.
   TODO: Update those child files to use the make* factories above.
───────────────────────────────────────────── */
export const labelStyle: CSSProperties = makeLabelStyle(NIGHT);
export const inputStyle: CSSProperties = makeInputStyle(false, NIGHT);
export const goldButton: CSSProperties = makeGoldButton(false, NIGHT);

/* ─────────────────────────────────────────────
   KEYFRAMES  (unchanged — color tokens not used here)
───────────────────────────────────────────── */
const KEYFRAMES = `
@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(22px); }
  to   { opacity: 1; transform: translateY(0);    }
}
@keyframes crownPulse {
  0%, 100% { opacity: 0.5;  transform: scale(1);    }
  50%       { opacity: 0.85; transform: scale(1.1);  }
}
@keyframes stagger1 { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
@keyframes stagger2 { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
@keyframes stagger3 { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
@keyframes stagger4 { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
@keyframes pulseGlow {
  0%   { box-shadow: 0 4px 20px rgba(212,175,55,0.20), 0 0 10px rgba(212,175,55,0.15); }
  100% { box-shadow: 0 4px 32px rgba(212,175,55,0.55), 0 0 25px rgba(212,175,55,0.40); }
}
@keyframes borderPulse {
  0%   { border-color: rgba(212,175,55,0.35); }
  50%  { border-color: rgba(212,175,55,0.75); }
  100% { border-color: rgba(212,175,55,0.35); }
}
.cta-primary        { animation: pulseGlow   2.5s infinite alternate ease-in-out; }
.cta-primary:hover  { animation: none; opacity: 0.9; }
.cta-secondary      { animation: borderPulse 2s 2 ease-in-out; }
.cta-secondary:hover{ animation: none; background: rgba(212,175,55,0.06) !important; }
.biometric-wrapper button {
  width: 100% !important;
  background: rgba(212,175,55,0.05) !important;
  border: 1px solid rgba(212,175,55,0.35) !important;
  color: #D4AF37 !important;
  font-family: Inter, sans-serif !important;
  font-weight: 600 !important;
  font-size: 14px !important;
  border-radius: 14px !important;
  padding: 12px 0 !important;
  cursor: pointer !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  letter-spacing: 0.02em !important;
  transition: background 0.2s ease !important;
  box-sizing: border-box !important;
}
`;

type Mode = "landing" | "signup" | "signin" | "otp" | "forgot";

/* ─────────────────────────────────────────────
   ICON INPUT
───────────────────────────────────────────── */
function IconInput({
  icon, label, type = "text", placeholder, value, onChange, invalid = false,
}: {
  icon: React.ReactNode; label: string; type?: string;
  placeholder: string; value: string; onChange: (v: string) => void; invalid?: boolean;
}) {
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const [focused, setFocused] = useState(false);

  const defaultBorder = isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)";
  const borderColor   = invalid ? "#EF4444" : focused ? theme.gold : defaultBorder;
  const shadow        = focused && !invalid ? `0 0 0 3px ${theme.goldGlow}` : "none";

  /* Icon: gold-tinted in light mode for visibility; muted grey in night */
  const iconColor = focused ? theme.gold : (isDay ? theme.goldDim : theme.textMuted);

  const dynLabel = makeLabelStyle(theme);
  const dynInput = makeInputStyle(isDay, theme);

  return (
    <div>
      <label style={dynLabel}>{label}</label>
      <div style={{ position: "relative" }}>
        <span style={{
          position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
          color: iconColor,
          display: "flex", alignItems: "center",
          pointerEvents: "none", transition: "color 0.2s ease",
        }}>
          {icon}
        </span>
        <input
          style={{ ...dynInput, border: `1px solid ${borderColor}`, boxShadow: shadow }}
          type={type} placeholder={placeholder} value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PASSWORD FIELD
───────────────────────────────────────────── */
function PasswordField({
  label, placeholder, value, onChange, invalid = false,
}: {
  label: string; placeholder: string; value: string;
  onChange: (v: string) => void; invalid?: boolean;
}) {
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  const defaultBorder = isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)";
  const borderColor   = invalid ? "#EF4444" : focused ? theme.gold : defaultBorder;
  const shadow        = focused && !invalid ? `0 0 0 3px ${theme.goldGlow}` : "none";

  const iconColor = focused ? theme.gold : (isDay ? theme.goldDim : theme.textMuted);

  const dynLabel = makeLabelStyle(theme);
  const dynInput = makeInputStyle(isDay, theme);

  return (
    <div>
      <label style={dynLabel}>{label}</label>
      <div style={{ position: "relative" }}>
        <span style={{
          position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
          color: iconColor,
          display: "flex", alignItems: "center",
          pointerEvents: "none", transition: "color 0.2s ease",
        }}>
          <Lock size={16} />
        </span>
        <input
          style={{ ...dynInput, paddingRight: 48, border: `1px solid ${borderColor}`, boxShadow: shadow }}
          type={visible ? "text" : "password"} placeholder={placeholder} value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          style={{
            position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
            background: "transparent", border: "none", padding: 4,
            cursor: "pointer",
            color: visible ? theme.gold : (isDay ? theme.goldDim : theme.textMuted),
            display: "flex", alignItems: "center", transition: "color 0.2s ease",
          }}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SECURE BADGE (inside forms)
───────────────────────────────────────────── */
function SecureBadge() {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      gap: 6, marginTop: 16, paddingTop: 14,
      borderTop: `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)"}`,
    }}>
      <Lock size={11} color={theme.textMuted} />
      <span style={{
        fontFamily: "Inter, sans-serif", fontSize: 10,
        color: theme.textMuted, letterSpacing: "0.06em",
      }}>
        256-BIT ENCRYPTED · SECURE &amp; PRIVATE
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────
   INLINE FIELD ERROR
───────────────────────────────────────────── */
function FieldError({ message }: { message: string }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 5,
      marginTop: -6, paddingLeft: 2,
    }}>
      <span style={{
        fontFamily: "Inter, sans-serif", fontSize: 11,
        color: "#EF4444", fontWeight: 600, lineHeight: 1.4,
      }}>
        ⚠ {message}
      </span>
    </div>
  );
}

// ── Kenyan phone utilities ────────────────────────────────────────────────────
// Supports both 07XX (Safaricom/Airtel/Telkom/Equitel) and
//              01XX (Safaricom home, Airtel) series.
// Returns E.164 "+254XXXXXXXXX" or null if the number is not valid Kenyan.

function normalisePhone(raw: string): string | null {
  if (!raw) return null;
  // Strip everything except digits and a possible leading +
  let cleaned = raw.replace(/[^0-9+]/g, "");

  // Already +254 E.164
  if (/^\+254[71][0-9]{8}$/.test(cleaned)) return cleaned;

  // 254XXXXXXXXX (no +)
  if (/^254[71][0-9]{8}$/.test(cleaned)) return "+" + cleaned;

  // Local 10-digit: 07XXXXXXXX or 01XXXXXXXX
  if (/^0[71][0-9]{8}$/.test(cleaned)) return "+254" + cleaned.slice(1);

  // 9-digit starting with 7 or 1 (user omitted leading 0)
  if (/^[71][0-9]{8}$/.test(cleaned)) return "+254" + cleaned;

  return null; // not a valid Kenyan number
}

function isValidKenyanPhone(raw: string): boolean {
  return normalisePhone(raw) !== null;
}

// Human-readable hint shown under the phone field
const PHONE_HINT = "Kenyan number: 07XX XXX XXX or 01XX XXX XXX";

/* ─────────────────────────────────────────────
   SIGN UP FORM
───────────────────────────────────────────── */
function SignUpForm({ onSubmitted }: { onSubmitted: (email: string, fullName: string) => void }) {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const [fullName, setFullName] = useState("");
  const [email, setEmail]       = useState("");
  const [phone, setPhone]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [tried, setTried]       = useState(false);

  // ── Real-time duplicate state ──────────────────────────────
  const [emailTaken, setEmailTaken]     = useState(false);
  const [phoneTaken, setPhoneTaken]     = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [checkingPhone, setCheckingPhone] = useState(false);

  const recordTerms = useRecordTermsAcceptance();
  const cardStyle     = makeCardStyle(isDay);
  const dynGoldButton = makeGoldButton(isDay, theme);

  // ── Debounced email availability check ───────────────────
  const emailTimeout = useState<ReturnType<typeof setTimeout> | null>(null);
  const handleEmailChange = (val: string) => {
    setEmail(val);
    setEmailTaken(false);
    if (emailTimeout[0]) clearTimeout(emailTimeout[0]);
    const trimmed = val.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return;
    const t = setTimeout(async () => {
      setCheckingEmail(true);
      try {
        const { data } = await supabase.rpc("check_identifier_availability", {
          p_email: trimmed,
          p_phone: null,
        });
        setEmailTaken(data?.email_taken === true);
      } catch { /* silent */ }
      finally { setCheckingEmail(false); }
    }, 600);
    emailTimeout[1](t);
  };

  // ── Phone state ───────────────────────────────────────────
  const [phoneInvalid, setPhoneInvalid] = useState(false);

  // ── Debounced phone availability check ───────────────────
  const phoneTimeout = useState<ReturnType<typeof setTimeout> | null>(null);
  const handlePhoneChange = (val: string) => {
    setPhone(val);
    setPhoneTaken(false);
    setPhoneInvalid(false);
    if (phoneTimeout[0]) clearTimeout(phoneTimeout[0]);

    // Don't bother checking until something meaningful is typed
    if (val.replace(/[^0-9]/g, "").length < 9) return;

    const normalised = normalisePhone(val);
    if (!normalised) {
      // Show format error after a short pause so we're not annoying mid-type
      const t = setTimeout(() => setPhoneInvalid(true), 800);
      phoneTimeout[1](t);
      return;
    }

    const t = setTimeout(async () => {
      setCheckingPhone(true);
      try {
        const { data } = await supabase.rpc("check_identifier_availability", {
          p_email: null,
          p_phone: normalised,
        });
        setPhoneTaken(data?.phone_taken === true);
        setPhoneInvalid(data?.phone_invalid === true);
      } catch { /* silent */ }
      finally { setCheckingPhone(false); }
    }, 600);
    phoneTimeout[1](t);
  };

  // ── Submit ────────────────────────────────────────────────
  const submit = async () => {
    setTried(true);
    if (!fullName.trim())       return notify.warning("Enter your full name");
    if (!email.trim())          return notify.warning("Enter your email address");
    if (emailTaken)             return notify.warning("This email is already registered. Sign in instead.");
    if (phone && phoneInvalid)  return notify.warning("Enter a valid Kenyan number — 07XX or 01XX format.");
    if (phone && phoneTaken)    return notify.warning("This phone number is already registered.");
    if (password.length < 8)    return notify.warning("Password must be at least 8 characters");
    if (password !== confirm)   return notify.warning("Passwords don't match");

    setLoading(true);
    try {
      // ── Final server-side availability check before signup ──
      const { data: availability } = await supabase.rpc("check_identifier_availability", {
        p_email: email.trim(),
        p_phone: phone ? normalisePhone(phone) : null,   // null if empty or invalid — RPC handles it
      });

      if (availability?.email_taken) {
        setEmailTaken(true);
        notify.warning("This email is already registered. Please sign in.");
        setLoading(false);
        return;
      }
      if (availability?.phone_invalid) {
        setPhoneInvalid(true);
        notify.warning("Enter a valid Kenyan number — 07XX or 01XX format.");
        setLoading(false);
        return;
      }
      if (availability?.phone_taken) {
        setPhoneTaken(true);
        notify.warning("This phone number is already linked to another account.");
        setLoading(false);
        return;
      }

      // ── Normalise phone before storing ────────────────────
      const normalisedPhone = phone ? normalisePhone(phone) : null;

      // ── Supabase Auth signup ───────────────────────────────
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/home`,
          data: {
            full_name: fullName.trim(),
            phone:     normalisedPhone ?? "",
          },
        },
      });

      if (error) {
        // Handle Supabase Auth-level duplicate (auth.users table)
        if (
          error.message?.toLowerCase().includes("already registered") ||
          error.message?.toLowerCase().includes("user already exists")
        ) {
          setEmailTaken(true);
          notify.warning("An account with this email already exists. Sign in instead.");
          return;
        }
        throw error;
      }

      recordTerms.mutate();

      // MILIKI Security: Request Location on successful signup
      if (Capacitor.isNativePlatform()) {
        try {
          await Geolocation.requestPermissions();
        } catch (e) { /* Silent fallback if user denies */ }
      }

      onSubmitted(email.trim(), fullName.trim());

    } catch (e: any) {
      notify.warning(e.message ?? "Could not create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const isBlocked = loading || emailTaken || phoneTaken || phoneInvalid;

  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

        {/* Full Name */}
        <IconInput icon={<User size={16} />} label="Full Name"
          placeholder="e.g. John Doe" value={fullName} onChange={setFullName}
          invalid={tried && !fullName.trim()} />

        {/* Email + real-time feedback */}
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ position: "relative" }}>
            <IconInput icon={<Mail size={16} />} label="Email" type="email"
              placeholder="your@email.com" value={email} onChange={handleEmailChange}
              invalid={(tried && !email.trim()) || emailTaken} />
            {checkingEmail && (
              <span style={{
                position: "absolute", right: 14, top: 38,
                fontFamily: "Inter", fontSize: 10, color: theme.textMuted,
              }}>checking…</span>
            )}
          </div>
          {emailTaken && <FieldError message="Email already registered — sign in instead." />}
        </div>

        {/* Phone + real-time feedback */}
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ position: "relative" }}>
            <IconInput icon={<Smartphone size={16} />} label="Phone" type="tel"
              placeholder="07XX XXX XXX  or  01XX XXX XXX"
              value={phone} onChange={handlePhoneChange}
              invalid={phoneTaken || phoneInvalid} />
            {checkingPhone && (
              <span style={{
                position: "absolute", right: 14, top: 38,
                fontFamily: "Inter", fontSize: 10, color: theme.textMuted,
              }}>checking…</span>
            )}
          </div>
          {/* Format hint — shown when field has content but no error */}
          {phone && !phoneTaken && !phoneInvalid && !checkingPhone && (
            <span style={{
              fontFamily: "Inter", fontSize: 10, color: theme.textMuted,
              paddingLeft: 2,
            }}>
              ✓ Accepts Safaricom (07XX) &amp; Airtel/Telkom (01XX)
            </span>
          )}
          {phoneInvalid && <FieldError message="Invalid format. Use 07XX XXX XXX or 01XX XXX XXX." />}
          {phoneTaken   && <FieldError message="Phone number already linked to another account." />}
        </div>

        {/* Passwords */}
        <PasswordField label="Password" placeholder="Min 8 characters"
          value={password} onChange={setPassword} invalid={tried && password.length < 8} />
        <PasswordField label="Confirm Password" placeholder="Re-enter password"
          value={confirm} onChange={setConfirm} invalid={tried && confirm !== password} />

        {/* Submit */}
        <div style={{ marginTop: 4 }}>
          <button
            onClick={submit} disabled={isBlocked}
            style={{
              ...dynGoldButton,
              opacity: isBlocked ? 0.6 : 1,
              cursor: isBlocked ? "not-allowed" : "pointer",
            }}
            onMouseEnter={(e) => { if (!isBlocked) (e.currentTarget as HTMLButtonElement).style.opacity = "0.88"; }}
            onMouseLeave={(e) => { if (!isBlocked) (e.currentTarget as HTMLButtonElement).style.opacity = "1"; }}
          >
            {loading ? "Creating account…" : "Create My Account"}
          </button>
        </div>

        <SecureBadge />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SIGN IN FORM
───────────────────────────────────────────── */
function SignInForm({ onDone, onForgot }: { onDone: () => void; onForgot: () => void }) {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);

  const cardStyle = makeCardStyle(isDay);
  const dynGoldButton = makeGoldButton(isDay, theme);

  const submit = async () => {
    if (!email || !password) return notify.warning("Enter your email and password");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;

      // MILIKI Security: Request Location on successful login
      if (Capacitor.isNativePlatform()) {
        try {
          await Geolocation.requestPermissions();
        } catch (e) { /* Silent fallback if user denies */ }
      }

      notify.success("Welcome back!");
      onDone();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <IconInput icon={<Mail size={16} />} label="Email" type="email"
          placeholder="your@email.com" value={email} onChange={setEmail} />
        <PasswordField label="Password" placeholder="Your password"
          value={password} onChange={setPassword} />
        <div style={{ marginTop: 4, display: "flex", flexDirection: "column", gap: 10 }}>
          <button
            onClick={submit} disabled={loading}
            style={{ ...dynGoldButton, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}
            onMouseEnter={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.opacity = "0.88"; }}
            onMouseLeave={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.opacity = "1"; }}
          >
            {loading ? "Signing in…" : "Sign In"}
          </button>
          <div className="biometric-wrapper">
            <BiometricSignIn onDone={onDone} />
          </div>
          <button onClick={onForgot} style={{
            background: "transparent", border: "none", color: theme.gold,
            fontFamily: "Inter, sans-serif", fontSize: 13, fontWeight: 500,
            cursor: "pointer", textAlign: "center", paddingTop: 2, paddingBottom: 2,
            letterSpacing: "0.01em",
          }}>
            Forgot Password?
          </button>
        </div>
        <SecureBadge />
      </div>
    </div>
  );
}

// Inside SignInForm component
  const submit = async () => {
    if (!email || !password) return notify.warning("Enter your email and password");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;

      // CRITICAL FIX: Save credentials locally so Biometric sign in works even if you Sign Out.
      if (Capacitor.isNativePlatform()) {
        import('@capacitor/preferences').then(({ Preferences }) => {
          Preferences.set({ key: 'miliki_bio_email', value: email.trim() });
          Preferences.set({ key: 'miliki_bio_password', value: password });
        });
      }

      notify.success("Welcome back!");
      onDone();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not sign in");
    } finally {
      setLoading(false);
    }
  };

/* ─────────────────────────────────────────────
   TRUST BADGE ROW
───────────────────────────────────────────── */
function TrustBadges() {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const badges = [
    { icon: <Shield size={18} color={theme.gold} />, title: "256-bit",   sub: "ENCRYPTION" },
    { icon: <Lock   size={18} color={GREEN}       />, title: "Private",   sub: "YOUR DATA ONLY" },
    { icon: <Zap    size={18} color={BLUE}        />, title: "Real-time", sub: "LIVE SYNC" },
  ];

  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 24, marginTop: 4 }}>
      {badges.map((b, i) => (
        <div key={i} style={{
          flex: 1,
          /* Solid white in light; glass in night */
          background: isDay ? "#FFFFFF" : "rgba(255,255,255,0.03)",
          border: `1px solid ${isDay ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.06)"}`,
          boxShadow: isDay ? "0 4px 12px rgba(0,0,0,0.05)" : "none",
          borderRadius: 16,
          padding: "14px 8px",
          textAlign: "center",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
          animation: `stagger${i + 1} 0.5s cubic-bezier(0.22,1,0.36,1) ${0.1 + i * 0.08}s both`,
        }}>
          {b.icon}
          <span style={{
            fontFamily: "Inter, sans-serif", fontSize: 12,
            fontWeight: 700, color: theme.textPrimary, lineHeight: 1,
          }}>{b.title}</span>
          <span style={{
            fontFamily: "Inter, sans-serif", fontSize: 9,
            fontWeight: 600, color: theme.textMuted,
            letterSpacing: "0.07em", textTransform: "uppercase",
          }}>{b.sub}</span>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   VALUE PROPS LIST
───────────────────────────────────────────── */
function ValueProps() {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const props = [
    {
      icon: <BarChart2  size={20} color={GREEN}      />,
      title: "Wealth Snapshot",
      desc: "Live income, spending & savings.",
      anim: "stagger1", delay: "0.18s",
    },
    {
      icon: <Target     size={20} color={theme.gold} />,
      title: "Savings Goals",
      desc: "Milestones, progress & wins.",
      anim: "stagger2", delay: "0.26s",
    },
    {
      icon: <Brain      size={20} color={BLUE}       />,
      title: "MILIKI AI",
      desc: "Tailored wealth insights, always on.",
      anim: "stagger3", delay: "0.34s",
    },
    {
      icon: <TrendingUp size={20} color={PURPLE}     />,
      title: "Portfolio Tracker",
      desc: "Monitor every investment.",
      anim: "stagger4", delay: "0.42s",
    },
  ];

  return (
    <div style={{ marginTop: 24 }}>
      {/* Section label */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <div style={{ flex: 1, height: 1, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)" }} />
        <span style={{
          fontFamily: "Inter, sans-serif", fontSize: 9.5,
          fontWeight: 700, color: theme.textMuted,
          letterSpacing: "0.12em", textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}>WHAT YOU GET</span>
        <div style={{ flex: 1, height: 1, background: isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {props.map((p, i) => (
          <div key={i} style={{
            /* Solid white card in light; glass in night */
            background: isDay ? "#FFFFFF" : "rgba(255,255,255,0.02)",
            border: `1px solid ${isDay ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.04)"}`,
            boxShadow: isDay ? "0 2px 8px rgba(0,0,0,0.03)" : "none",
            borderRadius: 12,
            padding: "14px 16px",
            display: "flex", alignItems: "center", gap: 14,
            animation: `${p.anim} 0.5s cubic-bezier(0.22,1,0.36,1) ${p.delay} both`,
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10, flexShrink: 0,
              /* Warm beige tint on white card; glass on dark */
              background: isDay ? "#F3EFE8" : "rgba(255,255,255,0.04)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {p.icon}
            </div>
            <div>
              <div style={{
                fontFamily: "Inter, sans-serif", fontSize: 13,
                fontWeight: 700, color: theme.textPrimary, marginBottom: 2,
              }}>{p.title}</div>
              <div style={{
                fontFamily: "Inter, sans-serif", fontSize: 11,
                color: theme.textMuted, lineHeight: 1.4,
              }}>{p.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   CROWN HERO
───────────────────────────────────────────── */
function CrownHero({ title, subtitle }: { title: string; subtitle: string }) {
  const theme = useTheme();

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 28 }}>
      <div style={{ position: "relative", marginBottom: 16 }}>
        <div style={{
          position: "absolute", inset: -20, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(212,175,55,0.18) 0%, transparent 70%)",
          animation: "crownPulse 3s ease-in-out infinite",
        }} />
        <Crown
          style={{ width: 40, height: 40, color: theme.gold, position: "relative", zIndex: 1 }}
          strokeWidth={1.5}
        />
      </div>
      <h1 style={{
        fontFamily: "'Georgia', 'Times New Roman', serif",
        fontWeight: 700, fontSize: 28,
        color: theme.textPrimary, textAlign: "center",
        margin: 0, letterSpacing: "-0.01em", lineHeight: 1.15,
      }}>
        {title}
      </h1>
      <p style={{
        marginTop: 10,
        fontFamily: "Inter, sans-serif", fontSize: 13,
        color: theme.textSecondary, textAlign: "center", lineHeight: 1.6,
        maxWidth: 300,
      }}>
        {subtitle}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   BACK BUTTON
───────────────────────────────────────────── */
function BackButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  /* Solid white circle in light; translucent in night */
  const baseBg  = isDay ? "#FFFFFF"                  : "rgba(255,255,255,0.05)";
  const hoverBg = isDay ? "rgba(255,255,255,0.85)"   : "rgba(255,255,255,0.09)";
  const shadow  = isDay ? "0 2px 8px rgba(0,0,0,0.08)" : "none";

  return (
    <button
      onClick={onPress} aria-label="Back"
      style={{
        background: baseBg, border: isDay ? "1px solid rgba(0,0,0,0.06)" : "none",
        borderRadius: "50%", width: 38, height: 38,
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", marginBottom: 16, alignSelf: "flex-start",
        boxShadow: shadow,
        transition: "background 0.2s ease, box-shadow 0.2s ease",
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = hoverBg; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = baseBg; }}
    >
      <ArrowLeft size={18} color={theme.gold} />
    </button>
  );
}

/* ─────────────────────────────────────────────
   AUTH SCREEN — ROOT
───────────────────────────────────────────── */
export function AuthScreen() {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const navigate = useNavigate();
  const [mode, setMode]               = useState<Mode>("landing");
  const [termsOpen, setTermsOpen]     = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [animKey, setAnimKey]         = useState(0);
  const [pendingSignup, setPendingSignup] = useState<{ email: string; fullName: string } | null>(null);

  const changeMode = (next: Mode) => {
    setAnimKey((k) => k + 1);
    setMode(next);
  };

  /* Hero copy per mode */
  const heroData: Record<string, { title: string; subtitle: string }> = {
    landing: {
      title:    "Own Your Wealth.",
      subtitle: "Kenya's most advanced personal finance platform — built for how Kenyans earn, save, and invest.",
    },
    signup: { title: "Create Your Account", subtitle: "Start tracking your wealth in minutes." },
    signin: { title: "Welcome Back",        subtitle: "Sign in to continue your journey." },
  };

  const showHero = mode !== "otp" && mode !== "forgot";
  const showBack = mode !== "landing" && mode !== "otp" && mode !== "forgot";

  /* ── CTA button ── */
  const dynGoldButton = makeGoldButton(isDay, theme);


  /* ── Page background: rich radial gradient for night, warm cream for day ── */
  const pageBg = isDay
    ? theme.pageBg   // "#EDE0C4"
    : "radial-gradient(ellipse at top center, #1A1A00 0%, #0A0A05 60%, #050505 100%)";

  return (
    <>
      <style>{KEYFRAMES}</style>

      <div style={{
        minHeight: "100vh", background: pageBg,
        display: "flex", flexDirection: "column",
        overflowY: "auto", scrollBehavior: "smooth",
        padding: "64px 24px 48px", boxSizing: "border-box",
        transition: "background 0.3s ease",
      }}>
        <div
          key={animKey}
          style={{
            flex: 1, maxWidth: 420, width: "100%", alignSelf: "center",
            display: "flex", flexDirection: "column",
            animation: "fadeSlideUp 0.45s cubic-bezier(0.22,1,0.36,1) both",
          }}
        >
          {showBack && <BackButton onPress={() => changeMode("landing")} />}

          {showHero && (
            <CrownHero
              title={heroData[mode]?.title ?? ""}
              subtitle={heroData[mode]?.subtitle ?? ""}
            />
          )}

          {/* ── LANDING ── */}
          {mode === "landing" && (
            <div style={{ display: "flex", flexDirection: "column" }}>

              {/* Trust badges */}
              <TrustBadges />

              {/* CTAs — side-by-side psychological layout */}
              <div style={{ display: "flex", flexDirection: "row", gap: 10, width: "100%" }}>

                {/* Primary CTA */}
                <button
                  className="cta-primary"
                  onClick={() => setTermsOpen(true)}
                  style={{
                    ...dynGoldButton,
                    flex: 1,
                    height: 52,
                    fontSize: 13,
                    padding: "0 8px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 3,
                    lineHeight: 1.15,
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: 13, letterSpacing: "0.01em" }}>
                    Start 14-Day Premium Trial
                  </span>
                  <span style={{ fontSize: 9, opacity: 0.72, fontWeight: 400, letterSpacing: "0.02em" }}>
                    No credit card required
                  </span>
                </button>

                {/* Secondary CTA */}
                <button
                  className="cta-secondary"
                  onClick={() => changeMode("signin")}
                  style={{
                    flex: 1,
                    height: 52,
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: "Inter, sans-serif",
                    letterSpacing: "0.02em",
                    background: "transparent",
                    border: `1px solid ${theme.goldDim}`,
                    color: theme.gold,
                    borderRadius: 14,
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                  }}
                >
                  Sign In
                </button>

              </div>

              {/* Value props */}
              <ValueProps />

            </div>
          )}

          {/* ── SIGNUP ── */}
          {mode === "signup" && (
            <SignUpForm
              onSubmitted={(email, fullName) => {
                setPendingSignup({ email, fullName });
                setAnimKey((k) => k + 1);
                setMode("otp");
              }}
            />
          )}

          {/* ── SIGNIN ── */}
          {mode === "signin" && (
            <SignInForm
              onDone={() => navigate({ to: "/home" })}
              onForgot={() => changeMode("forgot")}
            />
          )}

          {/* ── OTP ── */}
          {mode === "otp" && pendingSignup && (
            <OtpVerification
              email={pendingSignup.email}
              fullName={pendingSignup.fullName}
              onBack={() => changeMode("signup")}
              onVerified={() => navigate({ to: "/home" })}
            />
          )}

          {/* ── FORGOT PASSWORD ── */}
          {mode === "forgot" && (
            <ForgotPassword onBack={() => changeMode("signin")} />
          )}

        </div>
      </div>

      {/* Modals */}
      <TermsModal
        open={termsOpen}
        onDecline={() => setTermsOpen(false)}
        onOpenPrivacy={() => { setTermsOpen(false); setPrivacyOpen(true); }}
        onAccept={() => { setTermsOpen(false); changeMode("signup"); }}
      />
      <PrivacyPolicyModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />
    </>
  );
}