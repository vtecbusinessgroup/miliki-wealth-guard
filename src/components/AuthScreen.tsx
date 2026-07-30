import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Crown, ArrowLeft, Eye, EyeOff,
  TrendingUp, Shield, Zap, Target,
  BrainCircuit, BarChart3, Activity,
  CheckCircle2, Lock, RefreshCw,
} from "lucide-react";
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
    from { opacity:0; transform:translateY(28px); filter:blur(2px); }
    to   { opacity:1; transform:translateY(0);    filter:blur(0); }
  }
  @keyframes a-fade-in {
    from { opacity:0; }
    to   { opacity:1; }
  }
  @keyframes a-crown {
    0%   { opacity:0; transform:scale(0.6) translateY(-16px) rotate(-12deg); }
    55%  { transform:scale(1.10) translateY(3px) rotate(2deg); }
    100% { opacity:1; transform:scale(1) translateY(0) rotate(0deg); }
  }
  @keyframes a-shimmer {
    0%   { background-position:-240% center; }
    100% { background-position:240% center; }
  }
  @keyframes a-glow-breathe {
    0%,100% { opacity:0.30; transform:scale(0.92); }
    50%      { opacity:0.70; transform:scale(1.08); }
  }
  @keyframes a-ticker {
    0%   { transform:translateX(0); }
    100% { transform:translateX(-50%); }
  }
  @keyframes a-slide-right {
    from { opacity:0; transform:translateX(32px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes a-card-rise {
    from { opacity:0; transform:translateY(20px) scale(0.97); }
    to   { opacity:1; transform:translateY(0)    scale(1); }
  }
  @keyframes a-ring-spin {
    from { transform:rotate(0deg); }
    to   { transform:rotate(360deg); }
  }
  @keyframes a-stat-in {
    from { opacity:0; transform:scale(0.88) translateY(10px); }
    to   { opacity:1; transform:scale(1)    translateY(0); }
  }
  @keyframes a-underline-grow {
    from { transform:scaleX(0); transform-origin:left; }
    to   { transform:scaleX(1); transform-origin:left; }
  }
  @keyframes a-btn-shimmer {
    0%   { left:-100%; }
    100% { left:200%; }
  }

  .auth-input:focus {
    border-color: #16A34A !important;
    box-shadow: 0 0 0 3px rgba(22,163,74,0.18) !important;
    outline: none !important;
  }
  .auth-btn-primary {
    position: relative;
    overflow: hidden;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .auth-btn-primary::after {
    content:'';
    position:absolute;
    top:0; left:-100%;
    width:60%; height:100%;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,0.18),transparent);
    animation: a-btn-shimmer 2.8s ease-in-out infinite;
    pointer-events:none;
  }
  .auth-btn-primary:active  { transform:scale(0.97); }
  .auth-btn-secondary:active { transform:scale(0.97); opacity:0.85; }
  .auth-feature-row {
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .auth-feature-row:hover {
    transform: translateX(4px);
    box-shadow: 0 6px 20px rgba(22,163,74,0.14) !important;
  }
  .auth-stat-card {
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .auth-stat-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 28px rgba(212,175,55,0.28) !important;
  }
`;

// ── Style factory ───────────────────────────────────────────────
function useAuthStyles() {
  const th    = useTheme();
  const isDay = th.mode === "day";

  const inputStyle: React.CSSProperties = {
    width:"100%", boxSizing:"border-box" as const,
    background:  isDay ? "#FBF6EC" : "#141414",
    border: `1.5px solid ${isDay ? "rgba(139,105,20,0.25)" : "rgba(212,175,55,0.15)"}`,
    borderRadius:14, padding:"14px 16px",
    fontFamily:"Inter", fontSize:14,
    color:th.textPrimary, outline:"none",
    transition:"border-color 0.2s, box-shadow 0.2s",
  };
  const labelStyle: React.CSSProperties = {
    fontFamily:"Inter", fontSize:10, fontWeight:700,
    letterSpacing:1.5, color:th.textMuted,
    display:"block", marginBottom:7,
    textTransform:"uppercase" as const,
  };
  // PRIMARY — bold green: signals "go", safety, financial growth
  const primaryBtn: React.CSSProperties = {
    width:"100%", height:56,
    background:"linear-gradient(135deg,#16A34A,#15803D)",
    color:"#FFFFFF", fontFamily:"Inter", fontWeight:800,
    fontSize:15, letterSpacing:0.3, borderRadius:16,
    border:"none", cursor:"pointer",
    boxShadow:"0 8px 28px rgba(22,163,74,0.40)",
  };
  // SECONDARY — gold outline: premium, action
  const secondaryBtn: React.CSSProperties = {
    width:"100%", height:56,
    background: isDay ? "rgba(139,105,20,0.06)" : "rgba(212,175,55,0.05)",
    color: isDay ? "#8B6914" : "#D4AF37",
    fontFamily:"Inter", fontWeight:700, fontSize:15,
    borderRadius:16,
    border:`1.5px solid ${isDay ? "rgba(139,105,20,0.32)" : "rgba(212,175,55,0.28)"}`,
    cursor:"pointer",
    transition:"background 0.2s, transform 0.15s",
  };
  return { th, isDay, inputStyle, labelStyle, primaryBtn, secondaryBtn };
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
            color:vis ? "#16A34A" : th.textMuted, display:"flex", alignItems:"center",
            transition:"color 0.2s" }}>
          {vis ? <EyeOff size={17}/> : <Eye size={17}/>}
        </button>
      </div>
    </div>
  );
}

// ── Ticker strip — Lucide icons only, no emojis ─────────────────
const TICKER_ITEMS = [
  { Icon:TrendingUp,   label:"Wealth Score"       },
  { Icon:BarChart3,    label:"Budget Tracker"      },
  { Icon:Target,       label:"Savings Goals"       },
  { Icon:Activity,     label:"Portfolio"           },
  { Icon:BrainCircuit, label:"MILIKI AI"           },
  { Icon:Shield,       label:"Bank-level Security" },
  { Icon:RefreshCw,    label:"M-Pesa Sync"         },
  { Icon:CheckCircle2, label:"Financial Reports"   },
];
function TickerStrip({ isDay }: { isDay:boolean }) {
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS];
  const border  = isDay ? "rgba(139,105,20,0.14)" : "rgba(212,175,55,0.10)";
  const textCol = isDay ? "#8B6914" : "#A8860C";
  const bg      = isDay ? "rgba(139,105,20,0.06)" : "rgba(212,175,55,0.05)";
  return (
    <div style={{ overflow:"hidden", background:bg,
      borderTop:`1px solid ${border}`, borderBottom:`1px solid ${border}`,
      padding:"10px 0", width:"100%" }}>
      <div style={{ display:"flex", gap:32, width:"max-content",
        animation:"a-ticker 30s linear infinite" }}>
        {doubled.map(({ Icon, label }, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
            <Icon size={13} color={textCol} strokeWidth={2} />
            <span style={{ fontFamily:"Inter", fontSize:11, fontWeight:700,
              color:textCol, letterSpacing:0.4, whiteSpace:"nowrap" }}>
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Stat cards — honest, no fabricated numbers ──────────────────
const STATS = [
  { Icon:Shield,    value:"256-bit",   label:"Encryption",     color:"#16A34A", delay:"0.28s" },
  { Icon:Lock,      value:"Private",   label:"Your data only",  color:"#D4AF37", delay:"0.36s" },
  { Icon:Zap,       value:"Real-time", label:"Live sync",       color:"#3B82F6", delay:"0.44s" },
];
function StatCards() {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, margin:"24px 0 4px" }}>
      {STATS.map(({ Icon, value, label, color, delay }) => (
        <div key={label} className="auth-stat-card"
          style={{
            animation:`a-stat-in 0.55s cubic-bezier(0.22,1,0.36,1) ${delay} both`,
            background:"rgba(10,10,10,0.55)",
            border:`1px solid ${color}30`,
            borderRadius:16, padding:"16px 10px", textAlign:"center",
            backdropFilter:"blur(12px)",
            boxShadow:`0 4px 16px ${color}18`,
          }}>
          <div style={{ width:32, height:32, borderRadius:"50%",
            background:`${color}20`, border:`1px solid ${color}40`,
            display:"flex", alignItems:"center", justifyContent:"center",
            margin:"0 auto 8px" }}>
            <Icon size={15} color={color} strokeWidth={2} />
          </div>
          <p style={{ fontFamily:"Inter", fontSize:13, fontWeight:800,
            color:"#FFFFFF", lineHeight:1 }}>{value}</p>
          <p style={{ fontFamily:"Inter", fontSize:9, color:"rgba(255,255,255,0.45)",
            marginTop:4, fontWeight:600, letterSpacing:0.8,
            textTransform:"uppercase" as const }}>{label}</p>
        </div>
      ))}
    </div>
  );
}

// ── Feature rows ────────────────────────────────────────────────
const FEATURES = [
  { Icon:BarChart3,    color:"#16A34A", title:"Wealth Snapshot",   sub:"Income, spending & savings — live at a glance" },
  { Icon:Target,       color:"#D4AF37", title:"Savings Goals",     sub:"Set milestones, track progress, celebrate wins" },
  { Icon:BrainCircuit, color:"#3B82F6", title:"MILIKI AI",         sub:"AI-powered insights tailored to your finances" },
  { Icon:TrendingUp,   color:"#8B5CF6", title:"Portfolio Tracker", sub:"Monitor every investment across all assets" },
];
function FeatureRows({ isDay, textPrimary, textSub }: { isDay:boolean; textPrimary:string; textSub:string }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
      {FEATURES.map(({ Icon, color, title, sub }, i) => (
        <div key={title} className="auth-feature-row"
          style={{
            animation:`a-card-rise 0.5s cubic-bezier(0.22,1,0.36,1) ${0.52 + i*0.08}s both`,
            display:"flex", alignItems:"center", gap:14,
            padding:"14px 16px",
            background: isDay ? "rgba(255,251,240,0.75)" : "rgba(20,16,0,0.55)",
            border:`1px solid ${isDay?"rgba(139,105,20,0.14)":"rgba(212,175,55,0.10)"}`,
            borderRadius:16, backdropFilter:"blur(8px)",
            boxShadow: isDay ? "0 2px 10px rgba(0,0,0,0.04)" : "0 2px 10px rgba(0,0,0,0.25)",
          }}>
          {/* Icon circle */}
          <div style={{ width:40, height:40, borderRadius:12, flexShrink:0,
            background:`${color}16`, border:`1px solid ${color}35`,
            display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Icon size={18} color={color} strokeWidth={1.75} />
          </div>
          <div>
            <p style={{ fontFamily:"Inter", fontSize:14, fontWeight:700,
              color:textPrimary, letterSpacing:-0.2 }}>{title}</p>
            <p style={{ fontFamily:"Inter", fontSize:11.5, color:textSub,
              marginTop:2, lineHeight:1.45 }}>{sub}</p>
          </div>
          {/* Accent dot */}
          <div style={{ marginLeft:"auto", width:6, height:6, borderRadius:"50%",
            background:color, flexShrink:0, opacity:0.7 }} />
        </div>
      ))}
    </div>
  );
}

// ── Main AuthScreen ─────────────────────────────────────────────
export function AuthScreen() {
  const navigate   = useNavigate();
  const { th, isDay, primaryBtn, secondaryBtn } = useAuthStyles();
  const [mode, setMode]               = useState<Mode>("landing");
  const [termsOpen, setTermsOpen]     = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [mounted, setMounted]         = useState(false);
  const [pendingSignup, setPendingSignup] = useState<{ email:string; fullName:string }|null>(null);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  const textPri  = th.textPrimary;
  const textMut  = th.textMuted;
  const textSub  = isDay ? "#7A6030" : "#888888";
  const divider  = isDay ? "rgba(139,105,20,0.14)" : "rgba(212,175,55,0.10)";
  const pageBg   = isDay ? th.pageBg : "#0A0A0A";
  const gold     = th.gold;

  // Sub-screens
  if (mode === "otp" && pendingSignup) {
    return (
      <div style={{ minHeight:"100dvh", background:pageBg }}>
        <style>{AUTH_CSS}</style>
        <OtpVerification email={pendingSignup.email} fullName={pendingSignup.fullName}
          onBack={()=>setMode("signup")} onVerified={()=>navigate({ to:"/home" })} />
      </div>
    );
  }
  if (mode === "forgot") {
    return (
      <div style={{ minHeight:"100dvh", background:pageBg }}>
        <style>{AUTH_CSS}</style>
        <ForgotPassword onBack={()=>setMode("signin")} />
      </div>
    );
  }

  const isForm = mode === "signup" || mode === "signin";

  return (
    <div style={{ display:"flex", flexDirection:"column",
      minHeight:"100dvh", background:pageBg, overflowX:"hidden" }}>
      <style>{AUTH_CSS}</style>

      {/* ══ HERO — landing only ════════════════════════════ */}
      {mode === "landing" && (
        <div style={{
          position:"relative", overflow:"hidden",
          background:"linear-gradient(168deg,#0D0B00 0%,#1A1400 42%,#2A2000 70%,#EDE0C4 100%)",
          minHeight:360,
          display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center",
          padding:"56px 24px 32px",
        }}>
          {/* Ambient glow orb */}
          <div style={{
            position:"absolute", top:-80, left:"50%", transform:"translateX(-50%)",
            width:400, height:400, borderRadius:"50%",
            background:"radial-gradient(circle,rgba(212,175,55,0.18) 0%,transparent 68%)",
            animation:"a-glow-breathe 5s ease-in-out infinite",
            pointerEvents:"none",
          }} />
          {/* Spinning thin ring */}
          <div style={{
            position:"absolute", top:"6%", left:"50%",
            transform:"translateX(-50%)",
            width:220, height:220, borderRadius:"50%",
            border:"1px solid rgba(212,175,55,0.10)",
            animation:"a-ring-spin 18s linear infinite",
            pointerEvents:"none",
          }} />

          {/* Crown */}
          {mounted && (
            <div style={{ animation:"a-crown 0.7s cubic-bezier(0.34,1.56,0.64,1) both",
              position:"relative", marginBottom:22 }}>
              {/* Halo */}
              <div style={{
                position:"absolute", inset:-16, borderRadius:"50%",
                border:"1px solid rgba(212,175,55,0.22)",
                animation:"a-glow-breathe 3.5s ease-in-out 0.5s infinite",
              }}/>
              <div style={{
                width:76, height:76, borderRadius:"50%",
                background:"linear-gradient(145deg,rgba(212,175,55,0.20),rgba(212,175,55,0.04))",
                border:"1.5px solid rgba(212,175,55,0.45)",
                display:"flex", alignItems:"center", justifyContent:"center",
                boxShadow:"0 10px 40px rgba(212,175,55,0.30)",
              }}>
                <Crown size={34} color="#D4AF37" strokeWidth={1.5} />
              </div>
            </div>
          )}

          {/* Headline */}
          {mounted && (
            <div style={{ animation:"a-fade-up 0.6s cubic-bezier(0.22,1,0.36,1) 0.15s both",
              textAlign:"center" }}>
              {/* Eyebrow */}
              <p style={{ fontFamily:"Inter", fontSize:11, fontWeight:700,
                letterSpacing:2.5, color:"rgba(212,175,55,0.70)",
                marginBottom:10, textTransform:"uppercase" as const }}>
                Your Financial Co-Pilot
              </p>
              <h1 className="font-display" style={{
                fontSize:36, fontWeight:900, lineHeight:1.05,
                letterSpacing:-1, color:"#FFFFFF", marginBottom:12,
              }}>
                Own Your{" "}
                <span style={{
                  background:"linear-gradient(90deg,#D4AF37 0%,#FFF5A0 45%,#D4AF37 85%)",
                  backgroundSize:"220% auto",
                  WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
                  backgroundClip:"text",
                  animation:"a-shimmer 3s linear infinite",
                }}>Wealth.</span>
              </h1>
              <p style={{ fontFamily:"Inter", fontSize:13.5,
                color:"rgba(255,255,255,0.55)", lineHeight:1.65,
                maxWidth:270, margin:"0 auto" }}>
                Kenya's most advanced personal finance platform — built for how Kenyans earn, save, and invest.
              </p>
            </div>
          )}

          {/* Stat cards */}
          {mounted && <StatCards />}
        </div>
      )}

      {/* ══ TICKER — landing only ══════════════════════════ */}
      {mode === "landing" && mounted && <TickerStrip isDay={isDay} />}

      {/* ══ FORM HEADER ════════════════════════════════════ */}
      {isForm && (
        <div style={{ padding:"24px 24px 0" }}>
          <button onClick={()=>setMode("landing")} aria-label="Back"
            style={{ display:"flex", alignItems:"center", gap:6,
              background:"transparent", border:"none", cursor:"pointer",
              marginBottom:22, padding:0 }}>
            <div style={{ width:32, height:32, borderRadius:10,
              background: isDay ? "rgba(139,105,20,0.08)" : "rgba(212,175,55,0.08)",
              border:`1px solid ${isDay?"rgba(139,105,20,0.18)":"rgba(212,175,55,0.15)"}`,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <ArrowLeft size={16} color={gold} />
            </div>
            <span style={{ fontFamily:"Inter", fontSize:13,
              color:gold, fontWeight:600 }}>Back</span>
          </button>

          <div className="a-slide-right" style={{ display:"flex", alignItems:"center", gap:14 }}>
            <div style={{ width:48, height:48, borderRadius:14,
              background:"linear-gradient(135deg,rgba(22,163,74,0.15),rgba(22,163,74,0.05))",
              border:"1px solid rgba(22,163,74,0.30)",
              display:"flex", alignItems:"center", justifyContent:"center",
              boxShadow:"0 4px 16px rgba(22,163,74,0.18)" }}>
              <Crown size={22} color="#16A34A" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="font-display" style={{ fontSize:24, fontWeight:800,
                color:textPri, letterSpacing:-0.5 }}>
                {mode==="signup" ? "Create Account" : "Welcome Back"}
              </h2>
              <p style={{ fontFamily:"Inter", fontSize:12, color:textSub, marginTop:2 }}>
                {mode==="signup"
                  ? "Start your wealth journey in minutes."
                  : "Sign in to continue building wealth."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ══ MAIN CONTENT ═══════════════════════════════════ */}
      <div style={{ flex:1, padding:"24px 24px 44px",
        maxWidth:440, width:"100%", alignSelf:"center", boxSizing:"border-box" as const }}>

        {/* ── LANDING ── */}
        {mode === "landing" && mounted && (
          <div>
            {/* Trust pills — Lucide icons */}
            <div style={{ display:"flex", gap:8, justifyContent:"center",
              marginBottom:22, flexWrap:"wrap" as const }}>
              {[
                { Icon:Lock,         label:"Encrypted"      },
                { Icon:CheckCircle2, label:"Built for Kenya"},
                { Icon:Zap,          label:"Real-time"      },
              ].map(({ Icon, label }, i) => (
                <div key={label}
                  style={{
                    animation:`a-fade-up 0.4s ease ${0.30 + i*0.06}s both`,
                    display:"flex", alignItems:"center", gap:5,
                    fontFamily:"Inter", fontSize:11, fontWeight:700,
                    color: isDay?"#8B6914":"#A8860C",
                    background: isDay?"rgba(139,105,20,0.07)":"rgba(212,175,55,0.06)",
                    border:`1px solid ${isDay?"rgba(139,105,20,0.18)":"rgba(212,175,55,0.14)"}`,
                    borderRadius:999, padding:"5px 12px",
                  }}>
                  <Icon size={11} strokeWidth={2.5} />
                  {label}
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div style={{ display:"flex", flexDirection:"column", gap:11,
              animation:"a-fade-up 0.5s ease 0.45s both" }}>
              {/* GREEN primary — "go", growth, financial health */}
              <button className="auth-btn-primary"
                onClick={()=>setTermsOpen(true)} style={primaryBtn}>
                Get Started — It's Free
              </button>
              {/* GOLD secondary — premium, existing user */}
              <button className="auth-btn-secondary"
                onClick={()=>setMode("signin")} style={secondaryBtn}>
                I Already Have an Account
              </button>
            </div>

            {/* Divider */}
            <div style={{ display:"flex", alignItems:"center", gap:12, margin:"22px 0 18px" }}>
              <div style={{ flex:1, height:1, background:divider }} />
              <span style={{ fontFamily:"Inter", fontSize:9, color:textMut,
                letterSpacing:2.5, fontWeight:700 }}>WHAT YOU GET</span>
              <div style={{ flex:1, height:1, background:divider }} />
            </div>

            {/* Feature rows */}
            <FeatureRows isDay={isDay} textPrimary={textPri} textSub={textSub} />

            {/* Legal */}
            <div style={{ textAlign:"center", marginTop:22 }}>
              <p style={{ fontFamily:"Inter", fontSize:11, color:textSub, lineHeight:1.8 }}>
                By continuing, you agree to our{" "}
                <button onClick={()=>setTermsOpen(true)} style={{
                  background:"none", border:"none", padding:0,
                  fontFamily:"Inter", fontSize:11, color:gold,
                  fontWeight:700, cursor:"pointer",
                  textDecoration:"underline", textUnderlineOffset:3 }}>
                  Terms of Service
                </button>
                {" "}and{" "}
                <button onClick={()=>setPrivacyOpen(true)} style={{
                  background:"none", border:"none", padding:0,
                  fontFamily:"Inter", fontSize:11, color:"#16A34A",
                  fontWeight:700, cursor:"pointer",
                  textDecoration:"underline", textUnderlineOffset:3 }}>
                  Privacy Policy
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ── SIGNUP ── */}
        {mode === "signup" && (
          <SignUpForm
            onSubmitted={(email, fullName) => {
              setPendingSignup({ email, fullName });
              setMode("otp");
            }}
          />
        )}

        {/* ── SIGNIN ── */}
        {mode === "signin" && (
          <SignInForm
            onDone={()=>navigate({ to:"/home" })}
            onForgot={()=>setMode("forgot")}
          />
        )}
      </div>

      {/* Brand stamp */}
      {mode === "landing" && (
        <div style={{ textAlign:"center", padding:"0 0 28px",
          animation:"a-fade-in 0.6s ease 1.0s both" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
            <div style={{ width:1, height:12, background:divider }} />
            <p style={{ fontFamily:"Inter", fontSize:9, fontWeight:700,
              color:textMut, letterSpacing:2.5 }}>MILIKI · BY VTEC BUSINESS GROUP</p>
            <div style={{ width:1, height:12, background:divider }} />
          </div>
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
  const { inputStyle, labelStyle, primaryBtn } = useAuthStyles();
  const [fullName, setFullName] = useState("");
  const [email,    setEmail]    = useState("");
  const [phone,    setPhone]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [loading,  setLoading]  = useState(false);
  const recordTerms = useRecordTermsAcceptance();

  const submit = async () => {
    if (!fullName.trim())    return notify.warning("Enter your full name");
    if (!email.trim())       return notify.warning("Enter your email");
    if (password.length < 8) return notify.warning("Password must be at least 8 characters");
    if (password !== confirm) return notify.warning("Passwords don't match");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(), password,
        options: {
          emailRedirectTo:`${window.location.origin}/home`,
          data:{ full_name:fullName.trim(), phone:phone.trim() },
        },
      });
      if (error) throw error;
      recordTerms.mutate();
      onSubmitted(email.trim(), fullName.trim());
    } catch (e:any) { notify.warning(e.message ?? "Could not create account"); }
    finally { setLoading(false); }
  };

  return (
    <div className="a-slide-right flex flex-col" style={{ gap:14 }}>
      <div>
        <label style={labelStyle}>Full Name</label>
        <input className="auth-input" style={inputStyle}
          placeholder="e.g. Kevin Inyangala"
          value={fullName} onChange={e=>setFullName(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Email</label>
        <input className="auth-input" style={inputStyle} type="email"
          placeholder="your@email.com"
          value={email} onChange={e=>setEmail(e.target.value)} />
      </div>
      <div>
        <label style={labelStyle}>Phone (optional)</label>
        <input className="auth-input" style={inputStyle} type="tel"
          placeholder="+254 7XX XXX XXX"
          value={phone} onChange={e=>setPhone(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Min 8 characters" value={password} onChange={setPassword} />
      <PasswordField label="Confirm Password" placeholder="Re-enter password" value={confirm} onChange={setConfirm} />
      <button className="auth-btn-primary" onClick={submit} disabled={loading}
        style={{ ...primaryBtn, opacity:loading?0.72:1,
          cursor:loading?"not-allowed":"pointer", marginTop:4 }}>
        {loading ? "Creating Account…" : "Create My Account"}
      </button>
    </div>
  );
}

// ── Sign In Form ────────────────────────────────────────────────
function SignInForm({ onDone, onForgot }: { onDone:()=>void; onForgot:()=>void }) {
  const { inputStyle, labelStyle, primaryBtn, th } = useAuthStyles();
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
    <div className="a-slide-right flex flex-col" style={{ gap:14 }}>
      <div>
        <label style={labelStyle}>Email</label>
        <input className="auth-input" style={inputStyle} type="email"
          placeholder="your@email.com"
          value={email} onChange={e=>setEmail(e.target.value)} />
      </div>
      <PasswordField label="Password" placeholder="Your password" value={password} onChange={setPassword} />
      <button className="auth-btn-primary" onClick={submit} disabled={loading}
        style={{ ...primaryBtn, opacity:loading?0.72:1,
          cursor:loading?"not-allowed":"pointer", marginTop:4 }}>
        {loading ? "Signing in…" : "Sign In"}
      </button>
      <BiometricSignIn onDone={onDone} />
      <button onClick={onForgot} style={{
        background:"transparent", border:"none",
        color:th.gold, fontFamily:"Inter", fontSize:13,
        fontWeight:700, marginTop:2, cursor:"pointer",
        textDecoration:"underline", textUnderlineOffset:3 }}>
        Forgot Password?
      </button>
    </div>
  );
}
