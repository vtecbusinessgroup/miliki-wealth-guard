import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { inputStyle, labelStyle, goldButton } from "./modals/BottomSheet";

type Mode = "landing" | "signup" | "signin";

export function AuthScreen() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("landing");

  return (
    <div className="flex flex-col min-h-screen bg-background px-6 pt-16 pb-10 animate-soft-fade-in">
      {mode !== "landing" && (
        <button
          onClick={() => setMode("landing")}
          aria-label="Back"
          style={{ background: "transparent", border: "none", marginBottom: 12, alignSelf: "flex-start" }}
        >
          <ArrowLeft size={22} color="#D4AF37" />
        </button>
      )}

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

      <div style={{ flex: 1, width: "100%", maxWidth: 380, alignSelf: "center", marginTop: 32 }}>
        {mode === "landing" && (
          <div className="flex flex-col gap-3">
            <button onClick={() => setMode("signup")} style={goldButton}>
              Create Account
            </button>
            <button
              onClick={() => setMode("signin")}
              style={{
                width: "100%",
                background: "transparent",
                border: "1px solid #D4AF37",
                color: "#D4AF37",
                fontFamily: "Inter",
                fontWeight: 700,
                fontSize: 14,
                borderRadius: 12,
                padding: "14px 0",
                cursor: "pointer",
              }}
            >
              I Already Have an Account
            </button>
            <p className="text-center mt-3 text-text-muted px-4" style={{ fontSize: 11, lineHeight: 1.5 }}>
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        )}

        {mode === "signup" && <SignUpForm onDone={() => navigate({ to: "/home" })} />}
        {mode === "signin" && <SignInForm onDone={() => navigate({ to: "/home" })} />}
      </div>
    </div>
  );
}

function SignUpForm({ onDone }: { onDone: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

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
      notify.success(`✉️ Check your inbox at ${email.trim()} to confirm your account before signing in.`);
      onDone();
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
      <div>
        <label style={labelStyle}>Password</label>
        <input style={inputStyle} type="password" placeholder="Min 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Confirm Password</label>
        <input style={inputStyle} type="password" placeholder="Re-enter password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <button onClick={submit} disabled={loading} style={goldButton}>
        {loading ? "Creating..." : "Create My Account"}
      </button>
    </div>
  );
}

function SignInForm({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email || !password) return notify.warning("Enter your email and password");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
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
      <div>
        <label style={labelStyle}>Password</label>
        <input style={inputStyle} type="password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <button onClick={submit} disabled={loading} style={goldButton}>
        {loading ? "Signing in..." : "Sign In"}
      </button>
      <button
        onClick={() => notify.comingSoon("Password Reset")}
        style={{
          background: "transparent",
          border: "none",
          color: "#D4AF37",
          fontFamily: "Inter",
          fontSize: 13,
          marginTop: 4,
          cursor: "pointer",
        }}
      >
        Forgot Password?
      </button>
    </div>
  );
}
