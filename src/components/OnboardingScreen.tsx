import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/hooks/useTheme";
import { BrandedBackground } from "./BrandedBackground";
import { LegalTrustBar } from "./LegalTrustBar";

const ONBOARDING_CSS = `
/* ── CTA pulse-glow (unchanged) ──────────────────────────────────── */
@keyframes onboarding-pulse-glow {
  0%   { box-shadow: 0 4px 20px rgba(212,175,55,0.20), 0 0 10px rgba(212,175,55,0.15); }
  100% { box-shadow: 0 4px 36px rgba(212,175,55,0.55), 0 0 28px rgba(212,175,55,0.40); }
}
@keyframes onboarding-pulse-glow-day {
  0%   { box-shadow: 0 4px 16px rgba(139,105,20,0.25); }
  100% { box-shadow: 0 4px 28px rgba(139,105,20,0.50); }
}
.onboarding-cta     { animation: onboarding-pulse-glow     2.5s infinite alternate ease-in-out; }
.onboarding-cta:hover     { animation: none; opacity: 0.9; }
.onboarding-cta-day { animation: onboarding-pulse-glow-day 2.5s infinite alternate ease-in-out; }
.onboarding-cta-day:hover { animation: none; opacity: 0.9; }

/* ── Headline entrances ───────────────────────────────────────────────
   "Start Small." — compact, slides in first, unpretentiously.
   "Build Big."   — starts at scale(0.53) ≈ same apparent height as
                    "Start Small." (88×0.53≈46px), then expands outward.
                    The phrase literally demonstrates itself.
──────────────────────────────────────────────────────────────────── */
@keyframes headline-small-in {
  0%   { opacity: 0; transform: translateY(18px); }
  100% { opacity: 1; transform: translateY(0);    }
}
@keyframes headline-big-grow {
  0%   { opacity: 0; transform: translateY(14px) scale(0.53); }
  65%  {             transform: translateY(0)    scale(1.04); }
  100% { opacity: 1; transform: translateY(0)    scale(1.00); }
}

/* ── Staggered content reveals ──────────────────────────────────────
   Each element below the headline waits for "Build Big." to finish
   expanding before entering. Creates a clear story arc:
   1. Start Small. (0.10s)
   2. Build Big.   (0.42s → finishes ~1.22s)
   3. Rule         (enters at 1.10s — overlaps end of grow, feels connected)
   4. Body copy    (1.25s — stage is fully set)
   5. Legal bar    (1.50s)
   6. Benefits     (1.65s)
   7. CTA          (1.80s — the ask arrives last, after full persuasion)
──────────────────────────────────────────────────────────────────── */
@keyframes content-fade-up {
  0%   { opacity: 0; transform: translateY(12px); }
  100% { opacity: 1; transform: translateY(0);    }
}
@keyframes rule-expand {
  from { transform: scaleX(0); opacity: 0; }
  to   { transform: scaleX(1); opacity: 0.50; }
}
@keyframes cta-rise {
  0%   { opacity: 0; transform: translateY(16px); }
  100% { opacity: 1; transform: translateY(0);    }
}

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }
}
`;

/* ─── Benefit triptych data ─────────────────────────────────────────
   Three single-word promises that map to MILIKI's core jobs-to-be-done.
   "Track → Grow → Protect" follows the natural financial journey arc:
   awareness → accumulation → preservation. Reading left to right, the
   user subconsciously maps their own progression onto the product.
──────────────────────────────────────────────────────────────────── */
const BENEFITS = ["Track", "Grow", "Protect"] as const;

export function OnboardingScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDay = theme.mode === "day";

  const btnBackground = isDay
    ? "linear-gradient(135deg, #A8860C, #8B6914)"
    : "linear-gradient(135deg, #D4AF37, #A8860C)";
  const btnColor = isDay ? "#FFFFFF" : "#0A0A05";

  return (
    <>
      <style>{ONBOARDING_CSS}</style>

      {/*
        ⚠️  overflow: hidden REMOVED intentionally.
        BrandedBackground is position:fixed — removing overflow:hidden
        lets portal-rendered modals cover the full viewport unclipped.
      */}
      <div
        className="relative flex flex-col min-h-screen px-8"
        style={{ background: theme.pageBg }}
      >
        <BrandedBackground />

        {/* ── Headline + body — centred vertically ─────────────────── */}
        <div className="flex-1 flex flex-col items-center justify-center">

          {/*
            "Start Small." — 46 px, compact, modest.
            Its restrained size is the starting point, not a weakness.
          */}
          <h1
            className="font-display font-black text-center leading-none"
            style={{
              fontSize:      46,
              color:         theme.gold,
              letterSpacing: "-0.5px",
              animation:     "headline-small-in 0.55s cubic-bezier(0.22,1,0.36,1) 0.10s both",
            }}
          >
            Start Small.
          </h1>

          {/*
            "Build Big." — 88 px (1.91× "Start Small.").
            Wraps to two lines on mobile, creating a three-level staircase:
            "Start Small." → "Build" → "Big." — the eye physically travels
            upward in scale, mirroring the wealth-building journey.
            Animates from scale(0.53) so it appears to start at ~46px then
            grows — the phrase demonstrates its own meaning.
          */}
          <h1
            className="font-display font-black text-center leading-none"
            style={{
              fontSize:        88,
              color:           theme.gold,
              letterSpacing:   "-2px",
              marginTop:       -4,
              transformOrigin: "center",
              animation:       "headline-big-grow 0.80s cubic-bezier(0.22,1,0.36,1) 0.42s both",
            }}
          >
            Build Big.
          </h1>

          {/* Gold rule — enters as "Build Big." finishes expanding */}
          <div
            style={{
              width:           48,
              height:          2,
              background:      theme.gold,
              borderRadius:    999,
              margin:          "36px 0",
              transformOrigin: "center",
              animation:       "rule-expand 0.55s ease 1.10s both",
            }}
          />

          {/*
            Body copy — arrives after the stage is fully set.
            "Daily choices → lasting generational wealth" frames MILIKI
            not as a budgeting app but as a legacy tool. This is the
            aspirational hook that gives "Get Started" its meaning.
          */}
          <p
            className="text-center font-medium"
            style={{
              fontSize:  16,
              lineHeight: 1.65,
              color:      theme.textSecondary,
              maxWidth:   300,
              animation:  "content-fade-up 0.60s ease 1.25s both",
            }}
          >
            MILIKI turns today's daily choices into lasting generational wealth.
          </p>

          {/* Legal trust bar — enters after body copy settles */}
          <div style={{ animation: "content-fade-up 0.55s ease 1.50s both", width: "100%" }}>
            <LegalTrustBar />
          </div>

        </div>

        {/*
          ── Benefits triptych ────────────────────────────────────────
          Sits between content and CTA — fills the dead space with signal,
          not decoration. Three one-word promises map to the financial
          journey: Track (awareness) → Grow (accumulation) → Protect
          (preservation). Dot separators echo the gold rule above.
          Enters just before the CTA to prime the user for the tap.
        */}
        <div
          style={{
            display:        "flex",
            justifyContent: "center",
            alignItems:     "center",
            gap:            0,
            paddingBottom:  20,
            animation:      "content-fade-up 0.55s ease 1.65s both",
          }}
        >
          {BENEFITS.map((label, i) => (
            <span key={label} style={{ display: "flex", alignItems: "center" }}>
              <span
                style={{
                  fontSize:      11,
                  fontWeight:    700,
                  color:         theme.gold,
                  letterSpacing: "1.5px",
                  opacity:       0.80,
                  padding:       "0 12px",
                }}
              >
                {label.toUpperCase()}
              </span>
              {i < BENEFITS.length - 1 && (
                <span
                  style={{
                    display:    "block",
                    width:      1,
                    height:     12,
                    background: theme.gold,
                    opacity:    0.30,
                  }}
                />
              )}
            </span>
          ))}
        </div>

        {/*
          ── CTA ──────────────────────────────────────────────────────
          Arrives last — the ask comes only after full persuasion.

          Copy: "Start Building Wealth" over "Get Started"
          — mirrors the headline language ("Build Big." → "Start Building")
          — makes the action concrete and aspirational, not bureaucratic
          — the user taps knowing exactly what they're starting

          Micro-copy below: "No card required · Secure · Cancel anytime"
          — eliminates the three most common hesitations at the
            precise moment they arise (right before the tap)
          — "No card required" removes commitment fear (before and after tap);
            "Secure" counters data fear; "Cancel anytime" removes trapped feeling
        */}
        <div
          className="pb-10"
          style={{ animation: "cta-rise 0.60s ease 1.80s both" }}
        >
          <button
            className={isDay ? "onboarding-cta-day" : "onboarding-cta"}
            onClick={() => navigate({ to: "/auth" })}
            style={{
              width:         "100%",
              padding:       "16px 0",
              borderRadius:  16,
              border:        "none",
              background:    btnBackground,
              color:         btnColor,
              fontFamily:    "Inter",
              fontSize:      16,
              fontWeight:    700,
              letterSpacing: "0.3px",
              cursor:        "pointer",
              transition:    "opacity 0.2s ease, transform 0.15s ease",
            }}
            onMouseDown={e => {
              (e.currentTarget as HTMLButtonElement).style.animation = "none";
              (e.currentTarget as HTMLButtonElement).style.opacity   = "0.88";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.98)";
            }}
            onMouseUp={e => {
              (e.currentTarget as HTMLButtonElement).style.opacity   = "1";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
            }}
            onTouchStart={e => {
              (e.currentTarget as HTMLButtonElement).style.animation = "none";
              (e.currentTarget as HTMLButtonElement).style.opacity   = "0.88";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.98)";
            }}
            onTouchEnd={e => {
              (e.currentTarget as HTMLButtonElement).style.opacity   = "1";
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
            }}
          >
            Start Building Wealth
          </button>

          {/*
            Friction-removal micro-copy.
            Three fears, three words. Colour is muted so it doesn't compete
            with the CTA but is legible to anyone who pauses to look.
          */}
          <p
            style={{
              marginTop:     10,
              textAlign:     "center",
              fontSize:      11,
              fontWeight:    500,
              letterSpacing: "0.4px",
              color:         theme.textSecondary,
              opacity:       0.55,
            }}
          >
            No card required · Secure · Cancel anytime
          </p>
        </div>

      </div>
    </>
  );
}
