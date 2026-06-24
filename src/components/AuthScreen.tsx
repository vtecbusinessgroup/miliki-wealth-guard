import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { inputStyle, labelStyle, goldButton } from "./modals/BottomSheet";
import { TermsModal } from "./auth/TermsModal";
import { PrivacyPolicyModal } from "./auth/PrivacyPolicyModal";
import { OtpVerification } from "./auth/OtpVerification";
import { ForgotPassword } from "./auth/ForgotPassword";
import { useRecordTermsAcceptance } from "@/hooks/useMilikiData";
import { BiometricSignIn } from "./auth/BiometricSignIn";

type Mode = "landing" | "signup" | "signin" | "otp" | "forgot";

function PasswordField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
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
            color: visible ? "#D4AF37" : "#555555",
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

export function AuthScreen() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("landing");
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [pendingSignup, setPendingSignup] = useState<{
    email: string; fullName: string;
  } | null>(null);

  return (
    <div className="flex flex-col min-h-screen bg-background px-6 pt-16 pb-10 animate-soft-fade-in">
      {mode !== "landing" && mode !== "otp" && mode !== "forgot" && (
        <button
          onClick={() => setMode("landing")}
          aria-label="Back"
          style={{
            background: "transparent", border: "none",
            marginBottom: 12, alignSelf: "flex-start", cursor: "pointer",
          }}
        >
          <ArrowLeft size={22} color="#D4AF37" />
        </button>
      )}

      {mode !== "otp" && mode !== "forgot" && (
        <div className="flex flex-col items-center">
          <Crown className="w-10 h-10 text-gold mb-4" strokeWidth={1.5} />
          <h1 className="font-display font-bold text-white text-center" style={{ fontSize: 26 }}>
            {mode === "landing" && "Welcome to MILIKI"}
            {mode === "signup" && "Create Your Account"}
            {mode === "signin" && "Welcome Back"}
          </h1>
          <p className="mt-2 text-text-secondary text-center" style={{ fontSize: 13 }}>
            {mode === "landing" && "Your financial co-pilot is ready."}
            {mode === "signup" && "Start tracking your wealth in minutes."}
            {mode === "signin" && "Sign in to continue your journey."}
          </p>
        </div>
      )}

      <div style={{
        flex: 1, width: "100%", maxWidth: 380,
        alignSelf: "center", marginTop: 32,
      }}>
        {mode === "landing" && (
          <div className="flex flex-col gap-3">
            <button onClick={() => setTermsOpen(true)} style={goldButton}>
              Create Account
            </button>
            <button
              onClick={() => setMode("signin")}
              style={{
                width: "100%", background: "transparent",
                border: "1px solid #D4AF37", color: "#D4AF37",
                fontFamily: "Inter", fontWeight: 700, fontSize: 14,
                borderRadius: 12, padding: "14px 0", cursor: "pointer",
              }}
            >
              I Already Have an Account
            </button>

            {/* Legal links */}
            <div style={{ textAlign: "center", marginTop: 8 }}>
              <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", lineHeight: 1.6 }}>
                By continuing, you agree to our
              </p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 4 }}>
                <button
                  onClick={() => setTermsOpen(true)}
                  style={{
                    background: "none", border: "none", padding: 0,
                    fontFamily: "Inter", fontSize: 11, color: "#D4AF37",
                    fontWeight: 600, cursor: "pointer",
                    textDecoration: "underline", textUnderlineOffset: 3,
                  }}
                >
                  Terms of Service
                </button>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>
                  and
                </span>
                <button
                  onClick={() => setPrivacyOpen(true)}
                  style={{
                    background: "none", border: "none", padding: 0,
                    fontFamily: "Inter", fontSize: 11, color: "#22C55E",
                    fontWeight: 600, cursor: "pointer",
                    textDecoration: "underline", textUnderlineOffset: 3,
                  }}
                >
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
        onOpenPrivacy={() => {
          setTermsOpen(false);
          setPrivacyOpen(true);
        }}
        onAccept={() => {
          setTermsOpen(false);
          setMode("signup");
        }}
      />

      <PrivacyPolicyModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />
    </div>
  );
}

function SignUpForm({
  onSubmitted,
}: {
  onSubmitted: (email: string, fullName: string) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const recordTerms = useRecordTermsAcceptance();

  const submit = async () => {
    if (!fullName.trim()) return notify.warning("Enter your full name");
    if (!email.trim()) return notify.warning("Enter your email");
    if (password.length < 8) return notify.warning("Password must be at least 8 characters");
    if (password !== confirm) return notify.warning("Passwords don't match");

    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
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
    <div className="flex flex-col" style={{ gap: 12 }}>
      <div>
        <label style={labelStyle}>Full Name</label>
        <input style={inputStyle} placeholder="e.g. Kevin Inyangala" value={fullName} onChange={(e) => setFullName(e.target.value)} />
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
      <button
        onClick={submit} disabled={loading}
        style={{ ...goldButton, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}
      >
        {loading ? "Creating account..." : "Create My Account"}
      </button>
    </div>
  );
}

function SignInForm({ onDone, onForgot }: { onDone: () => void; onForgot: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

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
    <div className="flex flex-col" style={{ gap: 12 }}>
      <div>
        <label style={labelStyle}>Email</label>
        <input style={inputStyle} type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Your password" value={password} onChange={setPassword} />
      <button
        onClick={submit} disabled={loading}
        style={{ ...goldButton, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}
      >
        {loading ? "Signing in..." : "Sign In"}
      </button>
      <BiometricSignIn onDone={onDone} />
      <button
        onClick={onForgot}
        style={{ background: "transparent", border: "none", color: "#D4AF37", fontFamily: "Inter", fontSize: 13, marginTop: 4, cursor: "pointer" }}
      >
        Forgot Password?
      </button>
    </div>
  );
}