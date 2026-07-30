import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Crown, ArrowLeft, Eye, EyeOff, TrendingUp, Shield, Zap } from "lucide-react";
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

// ── Premium Auth CSS ────────────────────────────────────────────
const AUTH_CSS = `
  @keyframes a-fade-up {
    from { opacity:0; transform:translateY(22px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes a-fade-in {
    from { opacity:0; }
    to   { opacity:1; }
  }
  @keyframes a-crown {
    0%   { opacity:0; transform:translateY(-24px) scale(0.75) rotate(-8deg); }
    65%  { transform:translateY(5px) scale(1.08) rotate(2deg); }
    100% { opacity:1; transform:translateY(0) scale(1) rotate(0deg); }
  }
  @keyframes a-shimmer {
    0%   { background-position:-220% center; }
    100% { background-position:220% center; }
  }
  @keyframes a-glow-pulse {
    0%,100% { opacity:0.35; transform:scale(0.95); }
    50%      { opacity:0.65; transform:scale(1.05); }
  }
  @keyframes a-stat-count {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes a-ticker {
    0%   { transform:translateX(0); }
    100% { transform:translateX(-50%); }
  }
  @keyframes a-slide-in {
    from { opacity:0; transform:translateX(28px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes a-underline {
    from { transform:scaleX(0); }
    to   { transform:scaleX(1); }
  }

  .a-fade-up  { animation: a-fade-up 0.55s cubic-bezier(0.22,1,0.36,1) both; }
  .a-fade-in  { animation: a-fade-in 0.45s ease both; }
  .a-crown    { animation: a-crown 0.65s cubic-bezier(0.34,1.56,0.64,1) both; }
  .a-slide-in { animation: a-slide-in 0.45s cubic-bezier(0.22,1,0.36,1) both; }

  .auth-input:focus {
    border-color: #D4AF37 !important;
    box-shadow: 0 0 0 3px rgba(212,175,55,0.15) !important;
  }
  .auth-btn-gold:active  { opacity:0.88; transform:scale(0.98); }
  .auth-btn-ghost:active { opacity:0.75; transform:scale(0.98); }
  .auth-feature-card:hover { transform:translateY(-2px); box-shadow:0 8px 24px rgba(212,175,55,0.18) !important; }
`;

// ── Themed style factory ────────────────────────────────────────
function useAuthStyles() {
  const th    = useTheme();
  const isDay = th.mode === "day";

  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box",
    background:  isDay ? "#FBF6EC" : "#141414",
    border: `1.5px solid ${isDay ? "rgba(139,105,20,0.28)" : "rgba(212,175,55,0.16)"}`,
    borderRadius: 14, padding: "14px 16px",
    fontFamily: "Inter", fontSize: 14,
    color: th.textPrimary, outline: "none",
    transition: "border-color 0.2s, box-shadow 0.2s",
  };
  const labelStyle: React.CSSProperties = {
    fontFamily: "Inter", fontSize: 10, fontWeight: 700,
    letterSpacing: 1.5, color: th.textMuted,
    display: "block", marginBottom: 7,
    textTransform: "uppercase" as const,
  };
  const goldButton: React.CSSProperties = {
    width: "100%", height: 54,
    background: "linear-gradient(135deg,#D4AF37,#A8860C)",
    color: "#0A0A0A", fontFamily: "Inter", fontWeight: 800,
    fontSize: 15, borderRadius: 14, border: "none",
    cursor: "pointer", letterSpacing: 0.3,
    boxShadow: "0 6px 24px rgba(212,175,55,0.40)",
    transition: "opacity 0.15s, transform 0.15s",
  };
  const ghostButton: React.CSSProperties = {
    width: "100%", height: 54,
    background: isDay ? "rgba(139,105,20,0.07)" : "rgba(212,175,55,0.06)",
    color: isDay ? "#8B6914" : "#D4AF37",
    fontFamily: "Inter", fontWeight: 700, fontSize: 15,
    borderRadius: 14,
    border: `1.5px solid ${isDay ? "rgba(139,105,20,0.30)" : "rgba(212,175,55,0.25)"}`,
    cursor: "pointer",
    transition: "opacity 0.15s, transform 0.15s",
  };
  return { th, isDay, inputStyle, labelStyle, goldButton, ghostButton };
}

// ── Password field ──────────────────────────────────────────────
function PasswordField({ label, placeholder, value, onChange }: {
  label:string; placeholder:string; value:string; onChange:(v:string)=>void;
}) {
  const { inputStyle, labelStyle, th } = useAuthStyles();
  const [vis, setVis] = useState(false);
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div style={{ position:"relative" }}>
        <input className="auth-input" style={{ ...inputStyle, paddingRight:48 }}
          type={vis?"text":"password"} placeholder={placeholder}
          value={value} onChange={e=>onChange(e.target.value)} />
        <button type="button" onClick={()=>setVis(v=>!v)}
          style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)",
            background:"transparent", border:"none", padding:4, cursor:"pointer",
            color: vis ? th.gold : th.textMuted, display:"flex", alignItems:"center" }}>
          {vis ? <EyeOff size={17}/> : <Eye size={17}/>}
        </button>
      </div>
    </div>
  );
}

// ── Animated ticker strip ───────────────────────────────────────
const TICKER_ITEMS = [
  "💰 Wealth Score", "📊 Budget Tracker", "🎯 Savings Goals",
  "📈 Portfolio", "🤖 MILIKI AI", "🔒 Bank-level Security",
  "🇰🇪 Built for Kenya", "💸 M-Pesa Sync", "📄 Financial Reports",
];
function TickerStrip({ isDay }: { isDay:boolean }) {
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div style={{ overflow:"hidden", position:"relative", width:"100%",
      background: isDay ? "rgba(139,105,20,0.07)" : "rgba(212,175,55,0.06)",
      borderTop: `1px solid ${isDay?"rgba(139,105,20,0.14)":"rgba(212,175,55,0.10)"}`,
      borderBottom: `1px solid ${isDay?"rgba(139,105,20,0.14)":"rgba(212,175,55,0.10)"}`,
      padding: "9px 0",
    }}>
      <div style={{ display:"flex", gap:28, width:"max-content",
        animation:"a-ticker 28s linear infinite" }}>
        {items.map((item,i) => (
          <span key={i} style={{ fontFamily:"Inter", fontSize:11, fontWeight:600,
            color: isDay?"#8B6914":"#A8860C", whiteSpace:"nowrap", letterSpacing:0.3 }}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Feature stat cards ──────────────────────────────────────────
const STATS = [
  { icon: TrendingUp, value:"KES 4.2M", label:"Wealth tracked", delay:"0.35s" },
  { icon: Shield,     value:"256-bit", label:"Encryption",       delay:"0.42s" },
  { icon: Zap,        value:"Real-time",label:"Live sync",       delay:"0.49s" },
];
function StatCards({ isDay, gold }: { isDay:boolean; gold:string }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, margin:"20px 0" }}>
      {STATS.map(({ icon:Icon, value, label, delay }) => (
        <div key={label} className="auth-feature-card a-fade-up"
          style={{ animationDelay:delay,
            background: isDay ? "rgba(255,251,240,0.80)" : "rgba(20,16,0,0.70)",
            border:`1px solid ${isDay?"rgba(139,105,20,0.22)":"rgba(212,175,55,0.18)"}`,
            borderRadius:14, padding:"14px 10px", textAlign:"center",
            backdropFilter:"blur(8px)", transition:"transform 0.2s, box-shadow 0.2s",
            boxShadow: isDay ? "0 2px 12px rgba(139,105,20,0.10)" : "0 2px 12px rgba(0,0,0,0.3)",
          }}>
          <Icon size={18} color={gold} strokeWidth={1.75} style={{ margin:"0 auto 6px" }} />
          <p style={{ fontFamily:"Inter", fontSize:13, fontWeight:800,
            color: isDay?"#1A1200":"#FFFFFF", lineHeight:1 }}>{value}</p>
          <p style={{ fontFamily:"Inter", fontSize:9, color: isDay?"#8B6914":"#A0A0A0",
            marginTop:3, fontWeight:600, letterSpacing:0.5, textTransform:"uppercase" as const }}>{label}</p>
        </div>
      ))}
    </div>
  );
}

// ── Main AuthScreen ─────────────────────────────────────────────
export function AuthScreen() {
  const navigate  = useNavigate();
  const { th, isDay, goldButton, ghostButton } = useAuthStyles();
  const [mode, setMode]           = useState<Mode>("landing");
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [mounted, setMounted]     = useState(false);
  const [pendingSignup, setPendingSignup] = useState<{ email:string; fullName:string }|null>(null);

  useEffect(() => { const t = setTimeout(()=>setMounted(true), 60); return ()=>clearTimeout(t); }, []);

  const gold     = th.gold;
  const textPri  = th.textPrimary;
  const textMut  = th.textMuted;
  const textSub  = isDay ? "#7A6030" : "#888888";
  const divider  = isDay ? "rgba(139,105,20,0.15)" : "rgba(212,175,55,0.12)";
  const pageBg   = isDay ? th.pageBg : "#0A0A0A";

  // Forms / sub-screens
  if (mode === "otp" && pendingSignup) {
    return (
      <div style={{ minHeight:"100dvh", background:pageBg, padding:"0 0 40px" }}>
        <style>{AUTH_CSS}</style>
        <OtpVerification email={pendingSignup.email} fullName={pendingSignup.fullName}
          onBack={()=>setMode("signup")} onVerified={()=>navigate({ to:"/home" })} />
      </div>
    );
  }
  if (mode === "forgot") {
    return (
      <div style={{ minHeight:"100dvh", background:pageBg, padding:"0 0 40px" }}>
        <style>{AUTH_CSS}</style>
        <ForgotPassword onBack={()=>setMode("signin")} />
      </div>
    );
  }

  const isForm = mode === "signup" || mode === "signin";

  return (
    <div style={{ display:"flex", flexDirection:"column", minHeight:"100dvh", background:pageBg, overflowX:"hidden" }}>
      <style>{AUTH_CSS}</style>

      {/* ── TOP HERO — only on landing ─────────────────────── */}
      {mode === "landing" && (
        <div style={{
          position:"relative", overflow:"hidden",
          background: isDay
            ? "linear-gradient(170deg,#2A2000 0%,#1A1400 55%,#EDE0C4 100%)"
            : "linear-gradient(170deg,#1A1400 0%,#0A0A0A 60%)",
          minHeight: 340, display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center",
          padding:"52px 24px 36px",
        }}>
          {/* Ambient glow orb */}
          <div style={{
            position:"absolute", top:-60, left:"50%", transform:"translateX(-50%)",
            width:320, height:320, borderRadius:"50%",
            background:"radial-gradient(circle,rgba(212,175,55,0.22) 0%,transparent 70%)",
            animation:"a-glow-pulse 4s ease-in-out infinite",
            pointerEvents:"none",
          }} />

          {/* Crown */}
          {mounted && (
            <div className="a-crown" style={{ position:"relative", marginBottom:20 }}>
              {/* Halo ring */}
              <div style={{
                position:"absolute", inset:-14, borderRadius:"50%",
                border:"1px solid rgba(212,175,55,0.25)",
                animation:"a-glow-pulse 3s ease-in-out infinite",
              }} />
              <div style={{
                width:72, height:72, borderRadius:"50%",
                background:"linear-gradient(135deg,rgba(212,175,55,0.18),rgba(212,175,55,0.05))",
                border:"1.5px solid rgba(212,175,55,0.40)",
                display:"flex", alignItems:"center", justifyContent:"center",
                boxShadow:"0 8px 32px rgba(212,175,55,0.25)",
              }}>
                <Crown size={34} color="#D4AF37" strokeWidth={1.5} />
              </div>
            </div>
          )}

          {/* Headline */}
          {mounted && (
            <div className="a-fade-up" style={{ animationDelay:"0.12s", textAlign:"center" }}>
              <h1 className="font-display" style={{
                fontSize:32, fontWeight:900, lineHeight:1.1,
                color:"#FFFFFF", letterSpacing:-0.8, marginBottom:8,
              }}>
                Own Your{" "}
                <span style={{
                  background:"linear-gradient(90deg,#D4AF37 0%,#FFF3A0 45%,#D4AF37 80%)",
                  backgroundSize:"200% auto",
                  WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
                  backgroundClip:"text",
                  animation:"a-shimmer 3s linear infinite",
                }}>
                  Wealth.
                </span>
              </h1>
              <p style={{ fontFamily:"Inter", fontSize:14, color:"rgba(255,255,255,0.65)", lineHeight:1.6, maxWidth:280, margin:"0 auto" }}>
                Kenya's most advanced personal finance co-pilot. Built for how Kenyans actually earn, save, and invest.
              </p>
            </div>
          )}

          {/* Stat cards */}
          {mounted && <StatCards isDay={false} gold="#D4AF37" />}
        </div>
      )}

      {/* ── TICKER STRIP — landing only ────────────────────── */}
      {mode === "landing" && mounted && <TickerStrip isDay={isDay} />}

      {/* ── FORM HEADER — signup / signin ──────────────────── */}
      {isForm && (
        <div style={{ padding:"20px 24px 0" }}>
          <button onClick={()=>setMode("landing")} aria-label="Back"
            style={{ display:"flex", alignItems:"center", gap:6,
              background:"transparent", border:"none", cursor:"pointer", marginBottom:20 }}>
            <ArrowLeft size={20} color={gold} />
            <span style={{ fontFamily:"Inter", fontSize:13, color:gold, fontWeight:600 }}>Back</span>
          </button>
          <div style={{ display:"flex", alignItems:"center", gap:12 }} className="a-fade-up">
            <div style={{ width:40, height:40, borderRadius:12,
              background:"linear-gradient(135deg,rgba(212,175,55,0.18),rgba(212,175,55,0.06))",
              border:`1px solid rgba(212,175,55,0.30)`,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Crown size={20} color={gold} strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="font-display" style={{ fontSize:22, fontWeight:800, color:textPri, letterSpacing:-0.4 }}>
                {mode==="signup" ? "Create Account" : "Welcome Back"}
              </h2>
              <p style={{ fontFamily:"Inter", fontSize:12, color:textSub, marginTop:1 }}>
                {mode==="signup" ? "Start your wealth journey in minutes." : "Sign in to continue your journey."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT AREA ──────────────────────────────── */}
      <div style={{ flex:1, padding:"24px 24px 40px", maxWidth:440, width:"100%", alignSelf:"center", boxSizing:"border-box" }}>

        {/* ── LANDING CTA ─────────────────────────────── */}
        {mode === "landing" && mounted && (
          <div className="a-fade-up" style={{ animationDelay:"0.55s" }}>

            {/* Feature pill row */}
            <div style={{ display:"flex", gap:8, justifyContent:"center", marginBottom:24, flexWrap:"wrap" as const }}>
              {["🔒 Encrypted","🇰🇪 Built for Kenya","⚡ Real-time"].map(f => (
                <span key={f} style={{
                  fontFamily:"Inter", fontSize:10, fontWeight:700,
                  color: isDay?"#8B6914":"#A8860C",
                  background: isDay?"rgba(139,105,20,0.08)":"rgba(212,175,55,0.07)",
                  border:`1px solid ${isDay?"rgba(139,105,20,0.18)":"rgba(212,175,55,0.15)"}`,
                  borderRadius:999, padding:"4px 10px", letterSpacing:0.5,
                }}>{f}</span>
              ))}
            </div>

            {/* CTAs */}
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <button className="auth-btn-gold" onClick={()=>setTermsOpen(true)} style={goldButton}>
                Get Started — It's Free
              </button>
              <button className="auth-btn-ghost" onClick={()=>setMode("signin")} style={ghostButton}>
                I Already Have an Account
              </button>
            </div>

            {/* Divider */}
            <div style={{ display:"flex", alignItems:"center", gap:12, margin:"20px 0" }}>
              <div style={{ flex:1, height:1, background:divider }} />
              <span style={{ fontFamily:"Inter", fontSize:9, color:textMut, letterSpacing:2, fontWeight:700 }}>MILIKI FEATURES</span>
              <div style={{ flex:1, height:1, background:divider }} />
            </div>

            {/* Feature rows */}
            {[
              { emoji:"📊", title:"Wealth Snapshot", sub:"Income, spending & savings at a glance" },
              { emoji:"🎯", title:"Savings Goals",   sub:"Set goals and track progress in real-time" },
              { emoji:"🤖", title:"MILIKI AI",        sub:"Your personal AI financial advisor" },
              { emoji:"📈", title:"Portfolio Tracker",sub:"Track investments across all assets" },
            ].map(({ emoji, title, sub }, i) => (
              <div key={title} className="a-fade-up"
                style={{ animationDelay:`${0.6 + i*0.07}s`,
                  display:"flex", alignItems:"center", gap:14,
                  padding:"13px 16px", marginBottom:8,
                  background: isDay?"rgba(255,251,240,0.60)":"rgba(20,16,0,0.50)",
                  border:`1px solid ${isDay?"rgba(139,105,20,0.16)":"rgba(212,175,55,0.12)"}`,
                  borderRadius:14,
                  backdropFilter:"blur(8px)",
                }}>
                <span style={{ fontSize:22, flexShrink:0 }}>{emoji}</span>
                <div>
                  <p style={{ fontFamily:"Inter", fontSize:13, fontWeight:700, color:textPri }}>{title}</p>
                  <p style={{ fontFamily:"Inter", fontSize:11, color:textSub, marginTop:1 }}>{sub}</p>
                </div>
              </div>
            ))}

            {/* Legal */}
            <div style={{ textAlign:"center", marginTop:20 }}>
              <p style={{ fontFamily:"Inter", fontSize:11, color:textSub, lineHeight:1.7 }}>
                By continuing, you agree to our{" "}
                <button onClick={()=>setTermsOpen(true)} style={{ background:"none", border:"none", padding:0, fontFamily:"Inter", fontSize:11, color:gold, fontWeight:700, cursor:"pointer", textDecoration:"underline", textUnderlineOffset:3 }}>Terms of Service</button>
                {" "}and{" "}
                <button onClick={()=>setPrivacyOpen(true)} style={{ background:"none", border:"none", padding:0, fontFamily:"Inter", fontSize:11, color:"#22C55E", fontWeight:700, cursor:"pointer", textDecoration:"underline", textUnderlineOffset:3 }}>Privacy Policy</button>
              </p>
            </div>
          </div>
        )}

        {/* ── SIGN UP FORM ─────────────────────────────── */}
        {mode === "signup" && (
          <SignUpForm
            onSubmitted={(email, fullName) => { setPendingSignup({ email, fullName }); setMode("otp"); }}
          />
        )}

        {/* ── SIGN IN FORM ─────────────────────────────── */}
        {mode === "signin" && (
          <SignInForm onDone={()=>navigate({ to:"/home" })} onForgot={()=>setMode("forgot")} />
        )}
      </div>

      {/* Bottom brand stamp */}
      {mode === "landing" && (
        <div className="a-fade-in" style={{ textAlign:"center", padding:"0 0 24px" }}>
          <p style={{ fontFamily:"Inter", fontSize:10, color:textMut, letterSpacing:1.5, fontWeight:600 }}>
            MILIKI · BY VTEC BUSINESS GROUP
          </p>
        </div>
      )}

      <TermsModal open={termsOpen} onDecline={()=>setTermsOpen(false)}
        onOpenPrivacy={()=>{ setTermsOpen(false); setPrivacyOpen(true); }}
        onAccept={()=>{ setTermsOpen(false); setMode("signup"); }} />
      <PrivacyPolicyModal open={privacyOpen} onClose={()=>setPrivacyOpen(false)} />
    </div>
  );
}

// ── Sign Up Form ────────────────────────────────────────────────
function SignUpForm({ onSubmitted }: { onSubmitted:(email:string, fullName:string)=>void }) {
  const { inputStyle, labelStyle, goldButton } = useAuthStyles();
  const [fullName, setFullName] = useState("");
  const [email,    setEmail]    = useState("");
  const [phone,    setPhone]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [loading,  setLoading]  = useState(false);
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
        options: { emailRedirectTo:`${window.location.origin}/home`, data:{ full_name:fullName.trim(), phone:phone.trim() } },
      });
      if (error) throw error;
      recordTerms.mutate();
      onSubmitted(email.trim(), fullName.trim());
    } catch (e:any) { notify.warning(e.message ?? "Could not create account"); }
    finally { setLoading(false); }
  };

  return (
    <div className="a-slide-in flex flex-col" style={{ gap:14 }}>
      <div>
        <label style={labelStyle}>Full Name</label>
        <input className="auth-input" style={inputStyle} placeholder="e.g. Kevin Inyangala"
          value={fullName} onChange={e=>setFullName(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Email</label>
        <input className="auth-input" style={inputStyle} type="email" placeholder="your@email.com"
          value={email} onChange={e=>setEmail(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Phone (optional)</label>
        <input className="auth-input" style={inputStyle} type="tel" placeholder="+254 7XX XXX XXX"
          value={phone} onChange={e=>setPhone(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Min 8 characters" value={password} onChange={setPassword} />
      <PasswordField label="Confirm Password" placeholder="Re-enter password" value={confirm} onChange={setConfirm} />
      <button className="auth-btn-gold" onClick={submit} disabled={loading}
        style={{ ...goldButton, opacity:loading?0.72:1, cursor:loading?"not-allowed":"pointer", marginTop:4 }}>
        {loading ? "Creating Account…" : "Create My Account"}
      </button>
    </div>
  );
}

// ── Sign In Form ────────────────────────────────────────────────
function SignInForm({ onDone, onForgot }: { onDone:()=>void; onForgot:()=>void }) {
  const { inputStyle, labelStyle, goldButton, th } = useAuthStyles();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);

  const submit = async () => {
    if (!email || !password) return notify.warning("Enter your email and password");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email:email.trim(), password });
      if (error) throw error;
      notify.success("Welcome back!");
      onDone();
    } catch (e:any) { notify.warning(e.message ?? "Could not sign in"); }
    finally { setLoading(false); }
  };

  return (
    <div className="a-slide-in flex flex-col" style={{ gap:14 }}>
      <div>
        <label style={labelStyle}>Email</label>
        <input className="auth-input" style={inputStyle} type="email" placeholder="your@email.com"
          value={email} onChange={e=>setEmail(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Your password" value={password} onChange={setPassword} />
      <button className="auth-btn-gold" onClick={submit} disabled={loading}
        style={{ ...goldButton, opacity:loading?0.72:1, cursor:loading?"not-allowed":"pointer", marginTop:4 }}>
        {loading ? "Signing in…" : "Sign In"}
      </button>
      <BiometricSignIn onDone={onDone} />
      <button onClick={onForgot}
        style={{ background:"transparent", border:"none", color:th.gold,
          fontFamily:"Inter", fontSize:13, fontWeight:700,
          marginTop:2, cursor:"pointer", textDecoration:"underline", textUnderlineOffset:3 }}>
        Forgot Password?
      </button>
    </div>
  );
}
