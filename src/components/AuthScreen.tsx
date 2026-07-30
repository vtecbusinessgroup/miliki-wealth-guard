import { useState, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Crown, ArrowLeft, Eye, EyeOff,
  TrendingUp, Shield, Zap, Target,
  BrainCircuit, BarChart3, Lock,
  CheckCircle2, ChevronRight, Sparkles,
  Phone, Star,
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

// ═══════════════════════════════════════════════════════════════
// AUTH THEME — completely separate identity from app cream theme
// Deep forest green + obsidian + warm gold
// Psychology: growth, trust, wealth, premium, Kenyan market
// ═══════════════════════════════════════════════════════════════
const AT = {
  // Page backgrounds
  pageBg:       "#0B1A12",   // deep forest obsidian
  heroTop:      "#061009",   // near-black green tint
  heroMid:      "#0B1A12",
  heroBottom:   "#112216",   // slightly lighter forest

  // Brand greens
  green:        "#1DB954",   // vibrant growth green (action)
  greenDeep:    "#15803D",   // deep anchor green
  greenMid:     "#16A34A",   // mid green
  greenSoft:    "rgba(29,185,84,0.12)",
  greenBorder:  "rgba(29,185,84,0.25)",
  greenGlow:    "rgba(29,185,84,0.30)",

  // Gold accents
  gold:         "#D4AF37",
  goldSoft:     "rgba(212,175,55,0.10)",
  goldBorder:   "rgba(212,175,55,0.22)",
  goldText:     "#D4AF37",

  // Text
  textPrimary:  "#F0F7F2",   // soft white with green tint
  textSec:      "rgba(240,247,242,0.65)",
  textMuted:    "rgba(240,247,242,0.38)",

  // Surfaces
  card:         "rgba(255,255,255,0.04)",
  cardBorder:   "rgba(255,255,255,0.08)",
  input:        "rgba(255,255,255,0.06)",
  inputBorder:  "rgba(29,185,84,0.20)",
  divider:      "rgba(255,255,255,0.07)",
};

// ── Auth CSS ────────────────────────────────────────────────────
const AUTH_CSS = `
  @keyframes au-rise {
    from { opacity:0; transform:translateY(32px); filter:blur(3px); }
    to   { opacity:1; transform:translateY(0);    filter:blur(0); }
  }
  @keyframes au-pop {
    0%   { opacity:0; transform:scale(0.60) rotate(-10deg); }
    60%  { transform:scale(1.12) rotate(2deg); }
    100% { opacity:1; transform:scale(1) rotate(0); }
  }
  @keyframes au-fade {
    from { opacity:0; }
    to   { opacity:1; }
  }
  @keyframes au-slide-right {
    from { opacity:0; transform:translateX(36px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes au-shimmer-text {
    0%   { background-position:-260% center; }
    100% { background-position:260% center; }
  }
  @keyframes au-breathe {
    0%,100% { opacity:0.25; transform:scale(0.90); }
    50%      { opacity:0.60; transform:scale(1.10); }
  }
  @keyframes au-spin-slow {
    from { transform:rotate(0deg); }
    to   { transform:rotate(360deg); }
  }
  @keyframes au-ticker {
    0%   { transform:translateX(0); }
    100% { transform:translateX(-50%); }
  }
  @keyframes au-pulse-dot {
    0%,100% { opacity:1; transform:scale(1); }
    50%     { opacity:0.5; transform:scale(0.7); }
  }
  @keyframes au-btn-light {
    0%   { left:-120%; }
    100% { left:200%; }
  }
  @keyframes au-step-line {
    from { height:0; }
    to   { height:100%; }
  }
  @keyframes au-float {
    0%,100% { transform:translateY(0); }
    50%      { transform:translateY(-6px); }
  }

  .au-rise       { animation: au-rise 0.6s cubic-bezier(0.22,1,0.36,1) both; }
  .au-pop        { animation: au-pop  0.7s cubic-bezier(0.34,1.56,0.64,1) both; }
  .au-fade       { animation: au-fade 0.5s ease both; }
  .au-slide      { animation: au-slide-right 0.48s cubic-bezier(0.22,1,0.36,1) both; }

  .au-input:focus {
    border-color: #1DB954 !important;
    box-shadow: 0 0 0 3px rgba(29,185,84,0.20) !important;
    background: rgba(29,185,84,0.06) !important;
    outline: none !important;
  }

  /* Primary green CTA — shimmer + press */
  .au-btn-primary {
    position:relative; overflow:hidden;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .au-btn-primary::after {
    content:'';
    position:absolute; top:-50%; left:-120%;
    width:55%; height:200%;
    background: linear-gradient(105deg,transparent,rgba(255,255,255,0.22),transparent);
    animation: au-btn-light 3s ease-in-out infinite;
    pointer-events:none;
  }
  .au-btn-primary:active  { transform:scale(0.97); box-shadow:0 2px 8px rgba(29,185,84,0.30) !important; }
  .au-btn-secondary:active { transform:scale(0.97); opacity:0.80; }

  .au-feature:hover {
    background: rgba(29,185,84,0.08) !important;
    border-color: rgba(29,185,84,0.30) !important;
    transform: translateX(5px);
  }
  .au-feature { transition: background 0.18s, border-color 0.18s, transform 0.18s; }

  .au-stat:hover {
    transform: translateY(-4px) scale(1.02);
    border-color: rgba(29,185,84,0.40) !important;
  }
  .au-stat { transition: transform 0.2s ease, border-color 0.2s ease; }

  /* Hexagonal grid bg pattern */
  .au-hex-bg {
    background-image:
      radial-gradient(circle at 20% 30%, rgba(29,185,84,0.07) 0%, transparent 50%),
      radial-gradient(circle at 80% 70%, rgba(212,175,55,0.05) 0%, transparent 50%);
  }

  .au-floating { animation: au-float 4s ease-in-out infinite; }
`;

// ── Input/button styles ─────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width:"100%", boxSizing:"border-box" as const,
  background: AT.input,
  border:`1.5px solid ${AT.inputBorder}`,
  borderRadius:14, padding:"15px 16px",
  fontFamily:"Inter", fontSize:14,
  color:AT.textPrimary, outline:"none",
  transition:"border-color 0.2s, box-shadow 0.2s, background 0.2s",
};
const labelStyle: React.CSSProperties = {
  fontFamily:"Inter", fontSize:10, fontWeight:700,
  letterSpacing:1.8, color:AT.textMuted,
  display:"block", marginBottom:8,
  textTransform:"uppercase" as const,
};
const primaryBtn: React.CSSProperties = {
  width:"100%", height:58,
  background:`linear-gradient(135deg, ${AT.green}, ${AT.greenDeep})`,
  color:"#FFFFFF", fontFamily:"Inter", fontWeight:800,
  fontSize:16, letterSpacing:0.2, borderRadius:16,
  border:"none", cursor:"pointer",
  boxShadow:`0 8px 32px ${AT.greenGlow}`,
};
const ghostBtn: React.CSSProperties = {
  width:"100%", height:58,
  background:"rgba(255,255,255,0.04)",
  color:AT.goldText, fontFamily:"Inter",
  fontWeight:700, fontSize:15, borderRadius:16,
  border:`1.5px solid ${AT.goldBorder}`,
  cursor:"pointer",
  transition:"background 0.2s",
};

// ── Password field ──────────────────────────────────────────────
function PasswordField({ label, placeholder, value, onChange }: {
  label:string; placeholder:string; value:string; onChange:(v:string)=>void;
}) {
  const [vis, setVis] = useState(false);
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div style={{ position:"relative" }}>
        <input className="au-input" style={{ ...inputStyle, paddingRight:50 }}
          type={vis?"text":"password"} placeholder={placeholder}
          value={value} onChange={e=>onChange(e.target.value)} />
        <button type="button" onClick={()=>setVis(v=>!v)}
          style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)",
            background:"transparent", border:"none", padding:4, cursor:"pointer",
            color:vis ? AT.green : AT.textMuted,
            display:"flex", alignItems:"center", transition:"color 0.2s" }}>
          {vis ? <EyeOff size={17}/> : <Eye size={17}/>}
        </button>
      </div>
    </div>
  );
}

// ── Scrolling ticker ────────────────────────────────────────────
const TICKER = [
  { Icon:BarChart3,    label:"Wealth Dashboard" },
  { Icon:Target,       label:"Savings Goals"    },
  { Icon:TrendingUp,   label:"Portfolio Tracker"},
  { Icon:BrainCircuit, label:"MILIKI AI"         },
  { Icon:Phone,        label:"M-Pesa Sync"       },
  { Icon:Shield,       label:"Bank Security"     },
  { Icon:Sparkles,     label:"Wealth Score"      },
  { Icon:BarChart3,    label:"Financial Reports" },
];
function Ticker() {
  const doubled = [...TICKER, ...TICKER];
  return (
    <div style={{ overflow:"hidden",
      background:`linear-gradient(90deg, ${AT.heroBottom}, rgba(17,34,22,0.95), ${AT.heroBottom})`,
      borderTop:`1px solid rgba(29,185,84,0.12)`,
      borderBottom:`1px solid rgba(29,185,84,0.12)`,
      padding:"10px 0" }}>
      <div style={{ display:"flex", gap:36, width:"max-content",
        animation:"au-ticker 32s linear infinite" }}>
        {doubled.map(({ Icon, label }, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:7, flexShrink:0 }}>
            <Icon size={12} color={AT.green} strokeWidth={2} />
            <span style={{ fontFamily:"Inter", fontSize:11, fontWeight:700,
              color:"rgba(29,185,84,0.75)", letterSpacing:0.5,
              whiteSpace:"nowrap" }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Kenyan social proof bar ─────────────────────────────────────
function ProofBar() {
  return (
    <div style={{
      background:"rgba(29,185,84,0.06)",
      border:`1px solid rgba(29,185,84,0.14)`,
      borderRadius:12, padding:"10px 16px",
      display:"flex", alignItems:"center",
      justifyContent:"space-between", gap:8,
      marginBottom:18,
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
        <div style={{ width:8, height:8, borderRadius:"50%",
          background:AT.green,
          animation:"au-pulse-dot 2s ease-in-out infinite" }} />
        <span style={{ fontFamily:"Inter", fontSize:11, color:"rgba(29,185,84,0.90)",
          fontWeight:700 }}>Live · Nairobi, Kenya</span>
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:4 }}>
        {[1,2,3,4,5].map(s => (
          <Star key={s} size={10} color="#D4AF37" fill="#D4AF37" />
        ))}
        <span style={{ fontFamily:"Inter", fontSize:10,
          color:AT.textMuted, marginLeft:4 }}>5.0</span>
      </div>
      <span style={{ fontFamily:"Inter", fontSize:10,
        color:AT.textMuted, fontWeight:600 }}>
        Built for 🇰🇪
      </span>
    </div>
  );
}

// ── Step feature list with connecting line ──────────────────────
const STEPS = [
  { Icon:Phone,        color:AT.green,   num:"01",
    title:"Sync M-Pesa",
    sub:"Auto-import every transaction — income and expenses — instantly." },
  { Icon:BarChart3,    color:"#3B82F6",  num:"02",
    title:"See Your Wealth Clearly",
    sub:"Live snapshot of income, spending, savings, and net worth." },
  { Icon:Target,       color:AT.gold,    num:"03",
    title:"Set & Hit Goals",
    sub:"Create savings milestones. Watch progress update in real time." },
  { Icon:BrainCircuit, color:"#8B5CF6",  num:"04",
    title:"Get AI Insights",
    sub:"MILIKI AI analyses your habits and gives personalised advice." },
];
function StepFeatures() {
  return (
    <div style={{ position:"relative", paddingLeft:48 }}>
      {/* Vertical connecting line */}
      <div style={{
        position:"absolute", left:16, top:16, bottom:16, width:2,
        background:`linear-gradient(180deg, ${AT.green}80 0%, rgba(29,185,84,0.10) 100%)`,
        borderRadius:2,
        animation:"au-step-line 1.2s ease 0.8s both",
      }} />

      {STEPS.map(({ Icon, color, num, title, sub }, i) => (
        <div key={num}
          className="au-feature"
          style={{
            animation:`au-rise 0.55s cubic-bezier(0.22,1,0.36,1) ${0.6+i*0.09}s both`,
            position:"relative", marginBottom: i < STEPS.length-1 ? 20 : 0,
            background: AT.card,
            border:`1px solid ${AT.cardBorder}`,
            borderRadius:16, padding:"16px 16px 16px 14px",
          }}>
          {/* Step node on the line */}
          <div style={{
            position:"absolute", left:-40, top:"50%", transform:"translateY(-50%)",
            width:20, height:20, borderRadius:"50%",
            background:`${color}20`, border:`2px solid ${color}60`,
            display:"flex", alignItems:"center", justifyContent:"center",
          }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background:color }} />
          </div>

          <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
            {/* Icon container */}
            <div style={{
              width:42, height:42, borderRadius:13, flexShrink:0,
              background:`${color}18`,
              border:`1px solid ${color}35`,
              display:"flex", alignItems:"center", justifyContent:"center",
            }}>
              <Icon size={19} color={color} strokeWidth={1.75} />
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                <span style={{ fontFamily:"Inter", fontSize:9, fontWeight:800,
                  color:color, letterSpacing:1.5,
                  background:`${color}12`, borderRadius:4,
                  padding:"2px 6px" }}>{num}</span>
                <p style={{ fontFamily:"Inter", fontSize:14, fontWeight:700,
                  color:AT.textPrimary, letterSpacing:-0.2 }}>{title}</p>
              </div>
              <p style={{ fontFamily:"Inter", fontSize:12, color:AT.textSec,
                lineHeight:1.55 }}>{sub}</p>
            </div>
            <ChevronRight size={14} color={AT.textMuted} style={{ marginTop:2, flexShrink:0 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Trust badges ────────────────────────────────────────────────
const BADGES = [
  { Icon:Lock,         label:"256-bit SSL"    },
  { Icon:Shield,       label:"Private Data"   },
  { Icon:CheckCircle2, label:"No Ads. Ever."  },
];
function TrustBadges() {
  return (
    <div style={{ display:"flex", gap:8, justifyContent:"center",
      flexWrap:"wrap" as const, marginBottom:20 }}>
      {BADGES.map(({ Icon, label }, i) => (
        <div key={label}
          style={{
            animation:`au-rise 0.4s ease ${0.38+i*0.06}s both`,
            display:"flex", alignItems:"center", gap:5,
            background:"rgba(255,255,255,0.04)",
            border:`1px solid rgba(255,255,255,0.09)`,
            borderRadius:999, padding:"5px 12px",
          }}>
          <Icon size={11} color={AT.green} strokeWidth={2.2} />
          <span style={{ fontFamily:"Inter", fontSize:10, fontWeight:700,
            color:AT.textSec, letterSpacing:0.3 }}>{label}</span>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN AUTH SCREEN
// ═══════════════════════════════════════════════════════════════
export function AuthScreen() {
  const navigate = useNavigate();
  const [mode, setMode]               = useState<Mode>("landing");
  const [termsOpen, setTermsOpen]     = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [mounted, setMounted]         = useState(false);
  const [pendingSignup, setPendingSignup] =
    useState<{ email:string; fullName:string }|null>(null);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  // Sub-screens (otp / forgot) — full page, same dark bg
  if (mode === "otp" && pendingSignup) {
    return (
      <div style={{ minHeight:"100dvh", background:AT.pageBg }}>
        <style>{AUTH_CSS}</style>
        <OtpVerification email={pendingSignup.email} fullName={pendingSignup.fullName}
          onBack={()=>setMode("signup")} onVerified={()=>navigate({ to:"/home" })} />
      </div>
    );
  }
  if (mode === "forgot") {
    return (
      <div style={{ minHeight:"100dvh", background:AT.pageBg }}>
        <style>{AUTH_CSS}</style>
        <ForgotPassword onBack={()=>setMode("signin")} />
      </div>
    );
  }

  const isForm = mode === "signup" || mode === "signin";

  return (
    <div style={{ display:"flex", flexDirection:"column",
      minHeight:"100dvh", background:AT.pageBg,
      overflowX:"hidden", color:AT.textPrimary }}>
      <style>{AUTH_CSS}</style>

      {/* ══ HERO ══════════════════════════════════════════ */}
      {mode === "landing" && (
        <div className="au-hex-bg" style={{
          position:"relative", overflow:"hidden",
          background:`linear-gradient(175deg, ${AT.heroTop} 0%, ${AT.heroMid} 50%, ${AT.heroBottom} 100%)`,
          minHeight:380,
          display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center",
          padding:"60px 28px 36px", textAlign:"center",
        }}>
          {/* Large ambient orb */}
          <div style={{
            position:"absolute", top:-100, left:"50%",
            transform:"translateX(-50%)",
            width:480, height:480, borderRadius:"50%",
            background:`radial-gradient(circle, rgba(29,185,84,0.12) 0%, transparent 65%)`,
            animation:"au-breathe 6s ease-in-out infinite",
            pointerEvents:"none",
          }}/>
          {/* Spinning outer ring */}
          <div style={{
            position:"absolute", top:"2%", left:"50%",
            transform:"translateX(-50%)",
            width:260, height:260, borderRadius:"50%",
            border:"1px solid rgba(29,185,84,0.08)",
            animation:"au-spin-slow 22s linear infinite",
            pointerEvents:"none",
          }}/>
          {/* Inner ring */}
          <div style={{
            position:"absolute", top:"10%", left:"50%",
            transform:"translateX(-50%)",
            width:180, height:180, borderRadius:"50%",
            border:"1px dashed rgba(212,175,55,0.10)",
            animation:"au-spin-slow 14s linear infinite reverse",
            pointerEvents:"none",
          }}/>

          {/* Crown */}
          {mounted && (
            <div className="au-pop au-floating"
              style={{ position:"relative", marginBottom:24 }}>
              <div style={{
                position:"absolute", inset:-18, borderRadius:"50%",
                background:`radial-gradient(circle, rgba(29,185,84,0.18) 0%, transparent 70%)`,
              }}/>
              {/* Halo ring */}
              <div style={{
                position:"absolute", inset:-10, borderRadius:"50%",
                border:`1.5px solid rgba(29,185,84,0.28)`,
                animation:"au-breathe 3.5s ease-in-out 0.4s infinite",
              }}/>
              <div style={{
                width:80, height:80, borderRadius:"50%",
                background:`linear-gradient(145deg, rgba(29,185,84,0.18), rgba(29,185,84,0.04))`,
                border:`2px solid rgba(29,185,84,0.45)`,
                display:"flex", alignItems:"center", justifyContent:"center",
                boxShadow:`0 12px 48px rgba(29,185,84,0.28), 0 0 0 1px rgba(29,185,84,0.10)`,
              }}>
                <Crown size={36} color={AT.green} strokeWidth={1.5} />
              </div>
            </div>
          )}

          {/* Eyebrow */}
          {mounted && (
            <p className="au-rise" style={{
              animationDelay:"0.10s",
              fontFamily:"Inter", fontSize:10, fontWeight:700,
              letterSpacing:3, color:`rgba(29,185,84,0.70)`,
              marginBottom:12, textTransform:"uppercase" as const,
            }}>
              Your Financial Co-Pilot
            </p>
          )}

          {/* Main headline */}
          {mounted && (
            <h1 className="au-rise font-display" style={{
              animationDelay:"0.18s",
              fontSize:38, fontWeight:900, lineHeight:1.05,
              letterSpacing:-1.2, marginBottom:14,
            }}>
              <span style={{ color:"#FFFFFF" }}>Own Your </span>
              <span style={{
                background:`linear-gradient(90deg, ${AT.green} 0%, #88FFB2 48%, ${AT.green} 90%)`,
                backgroundSize:"220% auto",
                WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
                backgroundClip:"text",
                animation:"au-shimmer-text 3s linear infinite",
              }}>Wealth.</span>
            </h1>
          )}

          {/* Sub-headline */}
          {mounted && (
            <p className="au-rise" style={{
              animationDelay:"0.26s",
              fontFamily:"Inter", fontSize:14,
              color:AT.textSec, lineHeight:1.7,
              maxWidth:290, margin:"0 auto",
            }}>
              Kenya's most advanced fintech platform — built for how Kenyans earn, save, and grow.
            </p>
          )}

          {/* 3 stat pills — bottom of hero */}
          {mounted && (
            <div className="au-rise" style={{
              animationDelay:"0.34s",
              display:"flex", gap:10, marginTop:28, flexWrap:"wrap" as const,
              justifyContent:"center",
            }}>
              {[
                { Icon:Shield,    label:"256-bit Encrypted",   color:AT.green  },
                { Icon:Lock,      label:"Your Data, Private",  color:AT.gold   },
                { Icon:Zap,       label:"Real-time Sync",      color:"#3B82F6" },
              ].map(({ Icon, label, color }) => (
                <div key={label} className="au-stat" style={{
                  display:"flex", alignItems:"center", gap:7,
                  background:"rgba(0,0,0,0.35)",
                  border:`1px solid ${color}35`,
                  borderRadius:999, padding:"7px 14px",
                  backdropFilter:"blur(12px)",
                }}>
                  <Icon size={13} color={color} strokeWidth={2} />
                  <span style={{ fontFamily:"Inter", fontSize:11,
                    fontWeight:700, color:AT.textSec,
                    letterSpacing:0.3 }}>{label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══ TICKER ════════════════════════════════════════ */}
      {mode === "landing" && mounted && <Ticker />}

      {/* ══ FORM HEADER ══════════════════════════════════ */}
      {isForm && (
        <div style={{ padding:"28px 24px 0" }}>
          <button onClick={()=>setMode("landing")} aria-label="Back"
            style={{ display:"flex", alignItems:"center", gap:8,
              background:"transparent", border:"none", cursor:"pointer",
              marginBottom:26, padding:0 }}>
            <div style={{
              width:34, height:34, borderRadius:10,
              background:"rgba(29,185,84,0.08)",
              border:`1px solid rgba(29,185,84,0.20)`,
              display:"flex", alignItems:"center", justifyContent:"center",
            }}>
              <ArrowLeft size={16} color={AT.green} />
            </div>
            <span style={{ fontFamily:"Inter", fontSize:13,
              color:AT.green, fontWeight:600 }}>Back</span>
          </button>

          <div className="au-slide" style={{ display:"flex", alignItems:"center", gap:14 }}>
            <div style={{
              width:52, height:52, borderRadius:16,
              background:`linear-gradient(135deg, rgba(29,185,84,0.20), rgba(29,185,84,0.05))`,
              border:`1.5px solid rgba(29,185,84,0.35)`,
              display:"flex", alignItems:"center", justifyContent:"center",
              boxShadow:`0 6px 20px rgba(29,185,84,0.20)`,
            }}>
              <Crown size={24} color={AT.green} strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="font-display" style={{
                fontSize:25, fontWeight:800,
                color:AT.textPrimary, letterSpacing:-0.5,
              }}>
                {mode==="signup" ? "Create Account" : "Welcome Back"}
              </h2>
              <p style={{ fontFamily:"Inter", fontSize:12,
                color:AT.textMuted, marginTop:3 }}>
                {mode==="signup"
                  ? "Join thousands of Kenyans building wealth."
                  : "Sign in to continue your journey."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ══ MAIN CONTENT ══════════════════════════════════ */}
      <div style={{ flex:1, padding:"28px 24px 48px",
        maxWidth:460, width:"100%", alignSelf:"center",
        boxSizing:"border-box" as const }}>

        {/* ── LANDING ── */}
        {mode === "landing" && mounted && (
          <div>
            {/* Kenyan social proof bar */}
            <ProofBar />

            {/* Trust badges */}
            <TrustBadges />

            {/* CTAs */}
            <div style={{ display:"flex", flexDirection:"column", gap:12,
              animation:"au-rise 0.5s ease 0.44s both" }}>
              <button className="au-btn-primary"
                onClick={()=>setTermsOpen(true)} style={primaryBtn}>
                Get Started — It's Free
              </button>
              <button className="au-btn-secondary"
                onClick={()=>setMode("signin")} style={ghostBtn}>
                I Already Have an Account
              </button>
            </div>

            {/* Section divider */}
            <div style={{ display:"flex", alignItems:"center",
              gap:12, margin:"28px 0 20px" }}>
              <div style={{ flex:1, height:1, background:AT.divider }} />
              <span style={{ fontFamily:"Inter", fontSize:9,
                color:AT.textMuted, letterSpacing:2.5, fontWeight:700 }}>
                HOW IT WORKS
              </span>
              <div style={{ flex:1, height:1, background:AT.divider }} />
            </div>

            {/* Step features with connecting line */}
            <StepFeatures />

            {/* Legal */}
            <p style={{ fontFamily:"Inter", fontSize:11,
              color:AT.textMuted, textAlign:"center",
              lineHeight:1.8, marginTop:28 }}>
              By continuing, you agree to our{" "}
              <button onClick={()=>setTermsOpen(true)} style={{
                background:"none", border:"none", padding:0,
                fontFamily:"Inter", fontSize:11,
                color:AT.gold, fontWeight:700, cursor:"pointer",
                textDecoration:"underline", textUnderlineOffset:3 }}>
                Terms of Service
              </button>
              {" "}and{" "}
              <button onClick={()=>setPrivacyOpen(true)} style={{
                background:"none", border:"none", padding:0,
                fontFamily:"Inter", fontSize:11,
                color:AT.green, fontWeight:700, cursor:"pointer",
                textDecoration:"underline", textUnderlineOffset:3 }}>
                Privacy Policy
              </button>
            </p>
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
        <div className="au-fade" style={{
          animationDelay:"1.2s",
          textAlign:"center", padding:"0 0 32px",
          display:"flex", alignItems:"center",
          justifyContent:"center", gap:10 }}>
          <div style={{ width:24, height:1, background:AT.divider }} />
          <p style={{ fontFamily:"Inter", fontSize:9, fontWeight:700,
            color:AT.textMuted, letterSpacing:2.5 }}>
            MILIKI · BY VTEC BUSINESS GROUP
          </p>
          <div style={{ width:24, height:1, background:AT.divider }} />
        </div>
      )}

      <TermsModal open={termsOpen}
        onDecline={()=>setTermsOpen(false)}
        onOpenPrivacy={()=>{ setTermsOpen(false); setPrivacyOpen(true); }}
        onAccept={()=>{ setTermsOpen(false); setMode("signup"); }} />
      <PrivacyPolicyModal open={privacyOpen} onClose={()=>setPrivacyOpen(false)} />
    </div>
  );
}

// ── Sign Up ─────────────────────────────────────────────────────
function SignUpForm({ onSubmitted }: { onSubmitted:(e:string,n:string)=>void }) {
  const [fullName, setFullName] = useState("");
  const [email,    setEmail]    = useState("");
  const [phone,    setPhone]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [loading,  setLoading]  = useState(false);
  const recordTerms = useRecordTermsAcceptance();

  const submit = async () => {
    if (!fullName.trim())     return notify.warning("Enter your full name");
    if (!email.trim())        return notify.warning("Enter your email");
    if (password.length < 8)  return notify.warning("Password must be at least 8 characters");
    if (password !== confirm)  return notify.warning("Passwords don't match");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email:email.trim(), password,
        options:{ emailRedirectTo:`${window.location.origin}/home`,
          data:{ full_name:fullName.trim(), phone:phone.trim() } },
      });
      if (error) throw error;
      recordTerms.mutate();
      onSubmitted(email.trim(), fullName.trim());
    } catch(e:any) { notify.warning(e.message ?? "Could not create account"); }
    finally { setLoading(false); }
  };

  return (
    <div className="au-slide flex flex-col" style={{ gap:16 }}>
      <div><label style={labelStyle}>Full Name</label>
        <input className="au-input" style={inputStyle}
          placeholder="e.g. Kevin Inyangala"
          value={fullName} onChange={e=>setFullName(e.target.value)} /></div>
      <div><label style={labelStyle}>Email</label>
        <input className="au-input" style={inputStyle} type="email"
          placeholder="your@email.com"
          value={email} onChange={e=>setEmail(e.target.value)} /></div>
      <div><label style={labelStyle}>Phone (optional)</label>
        <input className="au-input" style={inputStyle} type="tel"
          placeholder="+254 7XX XXX XXX"
          value={phone} onChange={e=>setPhone(e.target.value)} /></div>
      <PasswordField label="Password" placeholder="Min 8 characters"
        value={password} onChange={setPassword} />
      <PasswordField label="Confirm Password" placeholder="Re-enter password"
        value={confirm} onChange={setConfirm} />
      <button className="au-btn-primary" onClick={submit} disabled={loading}
        style={{ ...primaryBtn, opacity:loading?0.72:1,
          cursor:loading?"not-allowed":"pointer", marginTop:6 }}>
        {loading ? "Creating Account…" : "Create My Account"}
      </button>
    </div>
  );
}

// ── Sign In ─────────────────────────────────────────────────────
function SignInForm({ onDone, onForgot }: { onDone:()=>void; onForgot:()=>void }) {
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
    } catch(e:any) { notify.warning(e.message ?? "Could not sign in"); }
    finally { setLoading(false); }
  };

  return (
    <div className="au-slide flex flex-col" style={{ gap:16 }}>
      <div><label style={labelStyle}>Email</label>
        <input className="au-input" style={inputStyle} type="email"
          placeholder="your@email.com"
          value={email} onChange={e=>setEmail(e.target.value)} /></div>
      <PasswordField label="Password" placeholder="Your password"
        value={password} onChange={setPassword} />
      <button className="au-btn-primary" onClick={submit} disabled={loading}
        style={{ ...primaryBtn, opacity:loading?0.72:1,
          cursor:loading?"not-allowed":"pointer", marginTop:6 }}>
        {loading ? "Signing in…" : "Sign In"}
      </button>
      <BiometricSignIn onDone={onDone} />
      <button onClick={onForgot} style={{ background:"transparent", border:"none",
        color:AT.green, fontFamily:"Inter", fontSize:13, fontWeight:700,
        marginTop:2, cursor:"pointer",
        textDecoration:"underline", textUnderlineOffset:3 }}>
        Forgot Password?
      </button>
    </div>
  );
}
