import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Crown, ArrowLeft, Eye, EyeOff,
  TrendingUp, Shield, Zap, Target,
  BrainCircuit, BarChart3, Lock,
  CheckCircle2, ChevronRight, Sparkles,
  Phone, Ban, Users, ArrowRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { TermsModal } from "./auth/TermsModal";
import { PrivacyPolicyModal } from "./auth/PrivacyPolicyModal";
import { OtpVerification } from "./auth/OtpVerification";
import { ForgotPassword } from "./auth/ForgotPassword";
import { useRecordTermsAcceptance } from "@/hooks/useMilikiData";
import { BiometricSignIn } from "./auth/BiometricSignIn";

type Mode = "landing" | "signup" | "signin" | "otp" | "forgot";

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════
const AT = {
  pageBg:      "#070F09",
  green:       "#1DB954",
  greenDeep:   "#14532D",
  greenMid:    "#16A34A",
  greenGlow:   "rgba(29,185,84,0.28)",
  gold:        "#D4AF37",
  goldBorder:  "rgba(212,175,55,0.20)",
  goldText:    "#D4AF37",
  textPrimary: "#EFF9F2",
  textSec:     "rgba(239,249,242,0.58)",
  textMuted:   "rgba(239,249,242,0.30)",
  card:        "rgba(255,255,255,0.04)",
  cardBorder:  "rgba(255,255,255,0.07)",
  input:       "rgba(255,255,255,0.05)",
  inputBorder: "rgba(29,185,84,0.18)",
  divider:     "rgba(255,255,255,0.06)",
};

// ═══════════════════════════════════════════════════════════════
// CSS
// ═══════════════════════════════════════════════════════════════
const AUTH_CSS = `
  @keyframes au-rise {
    from { opacity:0; transform:translateY(28px); filter:blur(3px); }
    to   { opacity:1; transform:translateY(0);    filter:blur(0); }
  }
  @keyframes au-pop {
    0%   { opacity:0; transform:scale(0.55) rotate(-12deg); }
    62%  { transform:scale(1.10) rotate(2deg); }
    100% { opacity:1; transform:scale(1) rotate(0); }
  }
  @keyframes au-fade { from { opacity:0; } to { opacity:1; } }
  @keyframes au-slide-form {
    from { opacity:0; transform:translateX(32px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes au-shimmer {
    0%   { background-position:-260% center; }
    100% { background-position:260% center; }
  }
  @keyframes au-breathe {
    0%,100% { opacity:0.22; transform:scale(0.88); }
    50%      { opacity:0.55; transform:scale(1.12); }
  }
  @keyframes au-spin-slow { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
  @keyframes au-spin-rev  { from { transform:rotate(0deg); } to { transform:rotate(-360deg); } }
  @keyframes au-dot-pulse {
    0%,100% { box-shadow:0 0 0 0 rgba(29,185,84,0.6); }
    50%      { box-shadow:0 0 0 5px rgba(29,185,84,0); }
  }
  @keyframes au-btn-sweep {
    0%   { left:-120%; }
    100% { left:200%;  }
  }
  @keyframes au-crown-glow {
    0%,100% { box-shadow:0 10px 40px rgba(29,185,84,0.22); }
    50%      { box-shadow:0 10px 60px rgba(29,185,84,0.52); }
  }
  @keyframes au-float {
    0%,100% { transform:translateY(0); }
    50%      { transform:translateY(-7px); }
  }
  @keyframes au-step-line {
    from { height:0; }
    to   { height:100%; }
  }
  @keyframes au-ticker {
    0%   { transform:translateX(0); }
    100% { transform:translateX(-50%); }
  }

  /* Carousel slide transition */
  .au-slide-container {
    display:flex;
    transition: transform 0.55s cubic-bezier(0.77,0,0.18,1);
    will-change: transform;
  }
  .au-slide-page {
    min-width:100vw;
    flex-shrink:0;
    overflow-y:auto;
    -webkit-overflow-scrolling:touch;
  }

  .au-input:focus {
    border-color: #1DB954 !important;
    box-shadow:   0 0 0 3px rgba(29,185,84,0.18) !important;
    background:   rgba(29,185,84,0.05) !important;
    outline:none !important;
  }
  .au-btn-primary {
    position:relative; overflow:hidden;
    transition:transform 0.13s ease, box-shadow 0.13s ease;
  }
  .au-btn-primary::after {
    content:''; position:absolute;
    top:-50%; left:-120%; width:55%; height:200%;
    background:linear-gradient(105deg,transparent,rgba(255,255,255,0.20),transparent);
    animation:au-btn-sweep 3.2s ease-in-out infinite;
    pointer-events:none;
  }
  .au-btn-primary:active  { transform:scale(0.96) !important; }
  .au-btn-secondary:active { transform:scale(0.96) !important; opacity:0.78 !important; }
  .au-step-card { transition:background 0.18s, border-color 0.18s, transform 0.18s; }
  .au-step-card:hover {
    background:rgba(29,185,84,0.07) !important;
    border-color:rgba(29,185,84,0.28) !important;
    transform:translateX(4px);
  }
  .au-trust-card { transition:background 0.15s, border-color 0.15s; }
  .au-trust-card:hover {
    border-color:rgba(29,185,84,0.30) !important;
    background:rgba(29,185,84,0.06) !important;
  }
  .au-hex-bg {
    background-image:
      radial-gradient(ellipse at 18% 28%, rgba(29,185,84,0.09) 0%, transparent 52%),
      radial-gradient(ellipse at 82% 72%, rgba(212,175,55,0.05) 0%, transparent 52%);
  }
`;

// ── Common style objects ────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width:"100%", boxSizing:"border-box" as const,
  background:AT.input, border:`1.5px solid ${AT.inputBorder}`,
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
  background:`linear-gradient(135deg, ${AT.green} 0%, #15803D 100%)`,
  color:"#FFFFFF", fontFamily:"Inter", fontWeight:800,
  fontSize:16, letterSpacing:0.2, borderRadius:16,
  border:"none", cursor:"pointer",
  boxShadow:`0 10px 36px ${AT.greenGlow}, 0 2px 8px rgba(0,0,0,0.4)`,
};
const secondaryBtn: React.CSSProperties = {
  width:"100%", height:54,
  background:"rgba(255,255,255,0.03)",
  color:AT.goldText, fontFamily:"Inter",
  fontWeight:700, fontSize:15, borderRadius:16,
  border:`1.5px solid ${AT.goldBorder}`,
  cursor:"pointer", transition:"background 0.2s",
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
          style={{ position:"absolute", right:14, top:"50%",
            transform:"translateY(-50%)", background:"transparent",
            border:"none", padding:4, cursor:"pointer",
            color:vis ? AT.green : AT.textMuted,
            display:"flex", alignItems:"center", transition:"color 0.2s" }}>
          {vis ? <EyeOff size={17}/> : <Eye size={17}/>}
        </button>
      </div>
    </div>
  );
}

// ── Dot indicators ──────────────────────────────────────────────
function DotIndicators({ total, active }: { total:number; active:number }) {
  return (
    <div style={{ display:"flex", gap:7, justifyContent:"center", marginBottom:6 }}>
      {Array.from({ length:total }).map((_,i) => (
        <div key={i} style={{
          width: i===active ? 24 : 7,
          height:7, borderRadius:999,
          background: i===active ? AT.green : "rgba(29,185,84,0.22)",
          transition:"all 0.35s cubic-bezier(0.34,1.56,0.64,1)",
          ...(i===active ? { animation:"au-dot-pulse 2s ease-in-out infinite" } : {}),
        }} />
      ))}
    </div>
  );
}

// ── Rotating taglines ───────────────────────────────────────────
const TAGLINES = [
  "Track every shilling.",
  "Build smarter savings.",
  "Grow your investments.",
  "Your AI financial coach.",
  "Financial freedom, accelerated.",
];
function AnimatedTagline() {
  const [idx, setIdx] = useState(0);
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setInterval(() => {
      setShow(false);
      setTimeout(() => { setIdx(i => (i+1) % TAGLINES.length); setShow(true); }, 380);
    }, 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ height:26, display:"flex", alignItems:"center",
      justifyContent:"center", overflow:"hidden" }}>
      <p style={{ fontFamily:"Inter", fontSize:14, fontWeight:600,
        color:AT.green, letterSpacing:0.2,
        opacity:show?1:0, transform:show?"translateY(0)":"translateY(8px)",
        transition:"opacity 0.32s ease, transform 0.32s ease" }}>
        {TAGLINES[idx]}
      </p>
    </div>
  );
}

// ── Ticker strip ────────────────────────────────────────────────
const TICKER_ITEMS = [
  { Icon:BarChart3,    label:"Wealth Dashboard" },
  { Icon:Target,       label:"Savings Goals"    },
  { Icon:TrendingUp,   label:"Portfolio Tracker"},
  { Icon:BrainCircuit, label:"MILIKI AI"         },
  { Icon:Phone,        label:"M-Pesa Sync"       },
  { Icon:Shield,       label:"Bank Security"     },
  { Icon:Sparkles,     label:"Wealth Score"      },
  { Icon:CheckCircle2, label:"Financial Reports" },
];
function Ticker() {
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div style={{ overflow:"hidden",
      background:"rgba(0,0,0,0.22)",
      borderTop:"1px solid rgba(29,185,84,0.09)",
      borderBottom:"1px solid rgba(29,185,84,0.09)",
      padding:"9px 0" }}>
      <div style={{ display:"flex", gap:36, width:"max-content",
        animation:"au-ticker 32s linear infinite" }}>
        {doubled.map(({ Icon, label }, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center",
            gap:7, flexShrink:0 }}>
            <Icon size={12} color={AT.green} strokeWidth={2} />
            <span style={{ fontFamily:"Inter", fontSize:11, fontWeight:700,
              color:"rgba(29,185,84,0.62)", letterSpacing:0.5,
              whiteSpace:"nowrap" }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Trust signals ───────────────────────────────────────────────
const TRUST = [
  { Icon:Shield,       label:"Bank-grade encryption", color:"#1DB954" },
  { Icon:BrainCircuit, label:"AI-powered insights",   color:"#818CF8" },
  { Icon:Ban,          label:"Zero ads. Ever.",        color:"#EF4444" },
  { Icon:Users,        label:"Built for Kenyans",      color:"#D4AF37" },
];
function TrustGrid() {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:9, marginBottom:18 }}>
      {TRUST.map(({ Icon, label, color }, i) => (
        <div key={label} className="au-trust-card"
          style={{
            animation:`au-rise 0.45s ease ${0.1+i*0.06}s both`,
            display:"flex", alignItems:"center", gap:9,
            background:AT.card, border:`1px solid ${AT.cardBorder}`,
            borderRadius:12, padding:"12px 13px",
          }}>
          <div style={{ width:28, height:28, borderRadius:8, flexShrink:0,
            background:`${color}14`, border:`1px solid ${color}30`,
            display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Icon size={13} color={color} strokeWidth={2} />
          </div>
          <span style={{ fontFamily:"Inter", fontSize:11, fontWeight:600,
            color:AT.textSec, lineHeight:1.35 }}>{label}</span>
        </div>
      ))}
    </div>
  );
}

// ── Step cards ──────────────────────────────────────────────────
const STEPS = [
  { Icon:Phone,        color:"#1DB954", num:"01", title:"Sync M-Pesa",         sub:"Import transactions automatically." },
  { Icon:BarChart3,    color:"#3B82F6", num:"02", title:"See Your Wealth",      sub:"Real-time financial dashboard."     },
  { Icon:Target,       color:"#D4AF37", num:"03", title:"Reach Savings Goals",  sub:"Save with purpose."                },
  { Icon:BrainCircuit, color:"#818CF8", num:"04", title:"Ask MILIKI AI",        sub:"Personalised financial advice."    },
];
function StepCards() {
  return (
    <div style={{ position:"relative", paddingLeft:44 }}>
      <div style={{
        position:"absolute", left:14, top:18, bottom:18, width:2,
        background:`linear-gradient(180deg, ${AT.green}88 0%, rgba(29,185,84,0.06) 100%)`,
        borderRadius:2,
        animation:"au-step-line 1.4s ease 0.6s both",
      }} />
      {STEPS.map(({ Icon, color, num, title, sub }, i) => (
        <div key={num} className="au-step-card"
          style={{
            animation:`au-rise 0.5s ease ${0.2+i*0.09}s both`,
            position:"relative",
            marginBottom:i < STEPS.length-1 ? 11 : 0,
            background:AT.card, border:`1px solid ${AT.cardBorder}`,
            borderRadius:16, padding:"14px 14px 14px 13px",
          }}>
          {/* Line node */}
          <div style={{ position:"absolute", left:-38, top:"50%",
            transform:"translateY(-50%)",
            width:18, height:18, borderRadius:"50%",
            background:`${color}18`, border:`1.5px solid ${color}55`,
            display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ width:5, height:5, borderRadius:"50%", background:color }} />
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:40, height:40, borderRadius:12, flexShrink:0,
              background:`${color}16`, border:`1px solid ${color}30`,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Icon size={18} color={color} strokeWidth={1.75} />
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:3 }}>
                <span style={{ fontFamily:"Inter", fontSize:9, fontWeight:800,
                  color:color, letterSpacing:1.5,
                  background:`${color}12`, borderRadius:4, padding:"2px 6px" }}>{num}</span>
                <p style={{ fontFamily:"Inter", fontSize:13.5, fontWeight:700,
                  color:AT.textPrimary, letterSpacing:-0.2 }}>{title}</p>
              </div>
              <p style={{ fontFamily:"Inter", fontSize:11.5, color:AT.textSec, lineHeight:1.5 }}>{sub}</p>
            </div>
            <ChevronRight size={13} color={AT.textMuted} style={{ flexShrink:0 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── MILIKI AI spotlight ─────────────────────────────────────────
function AISpotlight({ compact = false }: { compact?: boolean }) {
  return (
    <div style={{
      background:`linear-gradient(135deg, rgba(129,140,248,0.10) 0%, rgba(29,185,84,0.06) 100%)`,
      border:"1px solid rgba(129,140,248,0.22)",
      borderRadius:18, padding: compact ? "12px 14px" : "18px 18px",
      marginBottom: compact ? 0 : 20,
      position:"relative", overflow:"hidden",
    }}>
      <div style={{ position:"absolute", top:-40, right:-40,
        width:110, height:110, borderRadius:"50%",
        background:"radial-gradient(circle, rgba(129,140,248,0.14) 0%, transparent 70%)",
        pointerEvents:"none" }} />
      <div style={{ display:"flex", alignItems:"flex-start", gap:14 }}>
        <div style={{ width:46, height:46, borderRadius:14, flexShrink:0,
          background:"rgba(129,140,248,0.14)",
          border:"1px solid rgba(129,140,248,0.32)",
          display:"flex", alignItems:"center", justifyContent:"center",
          boxShadow:"0 4px 16px rgba(129,140,248,0.18)" }}>
          <BrainCircuit size={22} color="#818CF8" strokeWidth={1.5} />
        </div>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
            <p style={{ fontFamily:"Inter", fontSize:14, fontWeight:800,
              color:AT.textPrimary, letterSpacing:-0.2 }}>Meet MILIKI AI</p>
            <span style={{ fontFamily:"Inter", fontSize:9, fontWeight:700,
              color:"#818CF8", background:"rgba(129,140,248,0.14)",
              borderRadius:4, padding:"2px 7px", letterSpacing:1 }}>CORE</span>
          </div>
          <p style={{ fontFamily:"Inter", fontSize:12.5, color:AT.textSec, lineHeight:1.60 }}>
            Your financial co-pilot that understands your spending, predicts cash flow,
            and recommends smarter decisions — personalised for you.
          </p>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  SLIDE 1 — Hero + CTA
// ═══════════════════════════════════════════════════════════════
function Slide1({
  onGetStarted, onSignIn, onNext, mounted,
}: {
  onGetStarted:()=>void; onSignIn:()=>void;
  onNext:()=>void; mounted:boolean;
}) {
  return (
    <div style={{ display:"flex", flexDirection:"column",
      height:"100dvh", background:AT.pageBg, overflow:"hidden" }}>

      {/* Hero */}
      <div className="au-hex-bg" style={{
        position:"relative", overflow:"hidden",
        background:`linear-gradient(172deg,#040A05 0%,#070F09 52%,#0D1F10 100%)`,
        flex:"0 0 auto",
        display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center",
        padding:"44px 28px 24px", textAlign:"center",
      }}>
        {/* Ambient orb */}
        <div style={{ position:"absolute", top:-100, left:"50%",
          transform:"translateX(-50%)",
          width:480, height:480, borderRadius:"50%",
          background:"radial-gradient(circle, rgba(29,185,84,0.11) 0%, transparent 65%)",
          animation:"au-breathe 7s ease-in-out infinite",
          pointerEvents:"none" }} />
        {/* Spinning rings */}
        <div style={{ position:"absolute", top:"3%", left:"50%",
          transform:"translateX(-50%)",
          width:270, height:270, borderRadius:"50%",
          border:"1px solid rgba(29,185,84,0.07)",
          animation:"au-spin-slow 24s linear infinite",
          pointerEvents:"none" }} />
        <div style={{ position:"absolute", top:"10%", left:"50%",
          transform:"translateX(-50%)",
          width:190, height:190, borderRadius:"50%",
          border:"1px dashed rgba(212,175,55,0.07)",
          animation:"au-spin-rev 16s linear infinite",
          pointerEvents:"none" }} />

        {/* Crown */}
        {mounted && (
          <div style={{
            animation:"au-pop 0.7s cubic-bezier(0.34,1.56,0.64,1) both, au-float 4.5s ease-in-out 1s infinite",
            position:"relative", marginBottom:20 }}>
            <div style={{ position:"absolute", inset:-16, borderRadius:"50%",
              border:"1px solid rgba(29,185,84,0.20)",
              animation:"au-breathe 3.8s ease-in-out 0.5s infinite" }} />
            <div style={{ width:82, height:82, borderRadius:"50%",
              background:"linear-gradient(145deg, rgba(29,185,84,0.20), rgba(29,185,84,0.04))",
              border:"2px solid rgba(29,185,84,0.48)",
              display:"flex", alignItems:"center", justifyContent:"center",
              animation:"au-crown-glow 3.5s ease-in-out infinite" }}>
              <Crown size={36} color={AT.green} strokeWidth={1.5} />
            </div>
          </div>
        )}

        {/* Eyebrow */}
        {mounted && (
          <p style={{ animation:"au-rise 0.55s ease 0.12s both",
            fontFamily:"Inter", fontSize:10, fontWeight:700,
            letterSpacing:3.2, color:"rgba(29,185,84,0.68)",
            marginBottom:10, textTransform:"uppercase" as const }}>
            Kenya's AI Financial OS
          </p>
        )}

        {/* Headline */}
        {mounted && (
          <h1 className="font-display" style={{
            animation:"au-rise 0.6s ease 0.20s both",
            fontSize:38, fontWeight:900, lineHeight:1.05,
            letterSpacing:-1.2, marginBottom:12 }}>
            <span style={{ color:"#FFFFFF" }}>Own Your </span>
            <span style={{
              background:`linear-gradient(90deg, ${AT.green} 0%, #88FFB2 48%, ${AT.green} 90%)`,
              backgroundSize:"220% auto",
              WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
              backgroundClip:"text",
              animation:"au-shimmer 3s linear infinite" }}>Wealth.</span>
          </h1>
        )}

        {/* Supporting copy */}
        {mounted && (
          <p style={{ animation:"au-rise 0.6s ease 0.28s both",
            fontFamily:"Inter", fontSize:13.5, color:AT.textSec,
            lineHeight:1.70, maxWidth:290, margin:"0 auto 14px" }}>
            The AI-powered financial co-pilot helping Kenyans save, budget, invest, and build wealth.
          </p>
        )}

        {/* Animated tagline */}
        {mounted && (
          <div style={{ animation:"au-rise 0.5s ease 0.35s both" }}>
            <AnimatedTagline />
          </div>
        )}
      </div>

      {/* Ticker */}
      {mounted && <Ticker />}

      {/* CTA section */}
      {mounted && (
        <div style={{ flex:1, padding:"18px 24px 24px",
          display:"flex", flexDirection:"column", justifyContent:"space-between" }}>

          <div>
            {/* Trust grid */}
            <TrustGrid />

            {/* CTAs */}
            <div style={{ display:"flex", flexDirection:"column", gap:11,
              animation:"au-rise 0.5s ease 0.42s both" }}>
              {/* Primary — "Get Started" — no "it's free", premium & confident */}
              <button className="au-btn-primary"
                onClick={onGetStarted} style={primaryBtn}>
                Get Started
              </button>
              {/* Secondary */}
              <button className="au-btn-secondary"
                onClick={onSignIn} style={secondaryBtn}>
                Sign In
              </button>
            </div>
          </div>

          {/* Swipe to next hint */}
          <div style={{ display:"flex", flexDirection:"column",
            alignItems:"center", gap:8, marginTop:20 }}>
            <button onClick={onNext}
              style={{ display:"flex", alignItems:"center", gap:6,
                background:"transparent", border:"none", cursor:"pointer",
                padding:0 }}>
              <span style={{ fontFamily:"Inter", fontSize:11, color:AT.textMuted,
                fontWeight:600, letterSpacing:0.5 }}>HOW IT WORKS</span>
              <ArrowRight size={13} color={AT.textMuted} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  SLIDE 2 — Features + AI
// ═══════════════════════════════════════════════════════════════
function Slide2({
  onGetStarted, onTerms, onPrivacy, mounted,
}: {
  onGetStarted:()=>void; onTerms:()=>void;
  onPrivacy:()=>void; mounted:boolean;
}) {
  return (
    <div style={{ display:"flex", flexDirection:"column",
      height:"100dvh", background:AT.pageBg, overflow:"hidden" }}>
      <div style={{ padding:"24px 24px 16px",
        maxWidth:460, width:"100%", alignSelf:"center",
        boxSizing:"border-box" as const, flex:1, display:"flex",
        flexDirection:"column", justifyContent:"space-between" }}>

        {/* Section label */}
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
          <div style={{ flex:1, height:1, background:AT.divider }} />
          <span style={{ fontFamily:"Inter", fontSize:9,
            color:AT.textMuted, letterSpacing:2.5, fontWeight:700 }}>
            HOW IT WORKS
          </span>
          <div style={{ flex:1, height:1, background:AT.divider }} />
        </div>

        {/* Step cards */}
        <StepCards />

        {/* AI divider */}
        <div style={{ display:"flex", alignItems:"center",
          gap:12, margin:"14px 0 10px" }}>
          <div style={{ flex:1, height:1, background:AT.divider }} />
          <span style={{ fontFamily:"Inter", fontSize:9,
            color:AT.textMuted, letterSpacing:2.5, fontWeight:700 }}>
            POWERED BY AI
          </span>
          <div style={{ flex:1, height:1, background:AT.divider }} />
        </div>

        {/* AI Spotlight — compact */}
        <AISpotlight compact />

        {/* CTA + Legal stacked at bottom */}
        <div style={{ display:"flex", flexDirection:"column", gap:8, marginTop:14 }}>
          <button className="au-btn-primary" onClick={onGetStarted} style={primaryBtn}>
            Get Started
          </button>

          <p style={{ fontFamily:"Inter", fontSize:10,
            color:AT.textMuted, textAlign:"center", lineHeight:1.7, margin:0 }}>
            By continuing, you agree to our{" "}
            <button onClick={onTerms} style={{ background:"none", border:"none",
              padding:0, fontFamily:"Inter", fontSize:10,
              color:AT.gold, fontWeight:700, cursor:"pointer",
              textDecoration:"underline", textUnderlineOffset:3 }}>
              Terms of Service
            </button>
            {" "}and{" "}
            <button onClick={onPrivacy} style={{ background:"none", border:"none",
              padding:0, fontFamily:"Inter", fontSize:10,
              color:AT.green, fontWeight:700, cursor:"pointer",
              textDecoration:"underline", textUnderlineOffset:3 }}>
              Privacy Policy
            </button>
          </p>

          {/* Brand stamp */}
          <div style={{ textAlign:"center",
            display:"flex", alignItems:"center",
            justifyContent:"center", gap:10 }}>
            <div style={{ width:20, height:1, background:AT.divider }} />
            <p style={{ fontFamily:"Inter", fontSize:9, fontWeight:700,
              color:AT.textMuted, letterSpacing:2.5, margin:0 }}>
              MILIKI · BY VTEC BUSINESS GROUP
            </p>
            <div style={{ width:20, height:1, background:AT.divider }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN AUTH SCREEN
// ═══════════════════════════════════════════════════════════════
export function AuthScreen() {
  const navigate = useNavigate();
  const [mode,    setMode]    = useState<Mode>("landing");
  const [slide,   setSlide]   = useState(0);       // 0 = hero, 1 = features
  const [mounted, setMounted] = useState(false);
  const [termsOpen,   setTermsOpen]   = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [pendingSignup, setPendingSignup] =
    useState<{ email:string; fullName:string }|null>(null);

  const autoRef = useRef<ReturnType<typeof setInterval>|null>(null);

  // Mount delay for staggered animations
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  // Auto-advance: slide 0 → slide 1 after 5s, then loop back
  const startAutoAdvance = useCallback(() => {
    if (autoRef.current) clearInterval(autoRef.current);
    autoRef.current = setInterval(() => {
      setSlide(s => (s + 1) % 2);
    }, 4500);
  }, []);

  useEffect(() => {
    if (mode === "landing") {
      startAutoAdvance();
    } else {
      if (autoRef.current) clearInterval(autoRef.current);
    }
    return () => { if (autoRef.current) clearInterval(autoRef.current); };
  }, [mode, startAutoAdvance]);

  // Touch swipe handling
  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const dx = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(dx) > 48) {
      const next = dx > 0
        ? Math.min(slide + 1, 1)
        : Math.max(slide - 1, 0);
      setSlide(next);
      startAutoAdvance(); // reset timer after manual swipe
    }
  };

  const handleDotClick = (i: number) => {
    setSlide(i);
    startAutoAdvance();
  };

  // Sub-screens — full dark page, dark theme throughout (point 9)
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
      height:"100dvh", background:AT.pageBg,
      overflow:"hidden", position:"relative" }}>
      <style>{AUTH_CSS}</style>

      {/* ══ LANDING CAROUSEL ══════════════════════════════ */}
      {mode === "landing" && (
        <>
          {/* Swipeable slide container */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{ flex:1, overflow:"hidden", position:"relative" }}>
            <div className="au-slide-container"
              style={{ transform:`translateX(-${slide * 100}vw)`,
                height:"100%", alignItems:"flex-start" }}>

              {/* Slide 1 */}
              <div className="au-slide-page" style={{ height:"100dvh" }}>
                <Slide1
                  mounted={mounted}
                  onGetStarted={()=>setTermsOpen(true)}
                  onSignIn={()=>setMode("signin")}
                  onNext={()=>{ setSlide(1); startAutoAdvance(); }}
                />
              </div>

              {/* Slide 2 */}
              <div className="au-slide-page" style={{ height:"100dvh" }}>
                <Slide2
                  mounted={mounted}
                  onGetStarted={()=>setTermsOpen(true)}
                  onTerms={()=>setTermsOpen(true)}
                  onPrivacy={()=>setPrivacyOpen(true)}
                />
              </div>
            </div>
          </div>

          {/* Fixed bottom: dot indicators */}
          <div style={{
            position:"fixed", bottom:0, left:0, right:0,
            background:"rgba(7,15,9,0.92)",
            backdropFilter:"blur(16px)",
            borderTop:"1px solid rgba(29,185,84,0.09)",
            padding:"12px 0 20px",
            display:"flex", flexDirection:"column",
            alignItems:"center", gap:0, zIndex:50,
          }}>
            <DotIndicators total={2} active={slide} />
            <div style={{ display:"flex", gap:24 }}>
              {["Overview","How it Works"].map((label, i) => (
                <button key={label} onClick={()=>handleDotClick(i)}
                  style={{ background:"transparent", border:"none",
                    cursor:"pointer", padding:"4px 0",
                    fontFamily:"Inter", fontSize:10, fontWeight:700,
                    letterSpacing:0.5,
                    color: slide===i ? AT.green : AT.textMuted,
                    transition:"color 0.25s" }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ══ FORMS ════════════════════════════════════════ */}
      {isForm && (
        <div style={{ flex:1, overflowY:"auto", background:AT.pageBg }}>
          {/* Form header */}
          <div style={{ padding:"28px 24px 0" }}>
            <button onClick={()=>setMode("landing")}
              style={{ display:"flex", alignItems:"center", gap:8,
                background:"transparent", border:"none",
                cursor:"pointer", marginBottom:26, padding:0 }}>
              <div style={{ width:34, height:34, borderRadius:10,
                background:"rgba(29,185,84,0.08)",
                border:"1px solid rgba(29,185,84,0.18)",
                display:"flex", alignItems:"center", justifyContent:"center" }}>
                <ArrowLeft size={16} color={AT.green} />
              </div>
              <span style={{ fontFamily:"Inter", fontSize:13,
                color:AT.green, fontWeight:600 }}>Back</span>
            </button>

            <div style={{ animation:"au-slide-form 0.45s cubic-bezier(0.22,1,0.36,1) both",
              display:"flex", alignItems:"center", gap:14 }}>
              <div style={{ width:52, height:52, borderRadius:16,
                background:"rgba(29,185,84,0.12)",
                border:"1.5px solid rgba(29,185,84,0.32)",
                display:"flex", alignItems:"center", justifyContent:"center",
                boxShadow:"0 6px 20px rgba(29,185,84,0.18)" }}>
                <Crown size={24} color={AT.green} strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="font-display" style={{ fontSize:25, fontWeight:800,
                  color:AT.textPrimary, letterSpacing:-0.5 }}>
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

          {/* Form body */}
          <div style={{ padding:"24px 24px 52px",
            maxWidth:460, width:"100%", alignSelf:"center",
            boxSizing:"border-box" as const }}>
            {mode==="signup" && (
              <SignUpForm onSubmitted={(email,fullName) => {
                setPendingSignup({ email, fullName });
                setMode("otp");
              }} />
            )}
            {mode==="signin" && (
              <SignInForm
                onDone={()=>navigate({ to:"/home" })}
                onForgot={()=>setMode("forgot")} />
            )}
          </div>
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
    <div style={{ animation:"au-slide-form 0.45s ease both",
      display:"flex", flexDirection:"column", gap:16 }}>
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
    <div style={{ animation:"au-slide-form 0.45s ease both",
      display:"flex", flexDirection:"column", gap:16 }}>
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
        color:AT.green, fontFamily:"Inter", fontSize:13,
        fontWeight:700, marginTop:2, cursor:"pointer",
        textDecoration:"underline", textUnderlineOffset:3 }}>
        Forgot Password?
      </button>
    </div>
  );
}
