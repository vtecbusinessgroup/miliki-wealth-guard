import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/hooks/useTheme";
import { BrandedBackground } from "./BrandedBackground";
import { LegalTrustBar } from "./LegalTrustBar";

const ONBOARDING_CSS = `
/* ── CTA pulse-glow (unchanged) ─────────────────────────────────── */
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

/* ── Headline entrance animations ───────────────────────────────────
   "Start Small." slides in quietly at its final compact size.
   "Build Big."   begins at the SAME visual footprint as "Start Small."
   (achieved with scale(0.53) on its 88 px base → ≈ 46 px apparent)
   then grows outward to full size, making the phrase literally
   demonstrate its own meaning on screen.
──────────────────────────────────────────────────────────────────── */

@keyframes headline-small-in {
  0%   { opacity: 0; transform: translateY(18px); }
  100% { opacity: 1; transform: translateY(0);    }
}

@keyframes headline-big-grow {
  /*
    Start at scale(0.53) so the 88 px element renders visually ~46 px —
    matching "Start Small." — then expands to full size with a tiny
    overshoot for organic feel.
  */
  0%   { opacity: 0; transform: translateY(14px) scale(0.53); }
  65%  {             transform: translateY(0)    scale(1.04); }
  100% { opacity: 1; transform: translateY(0)    scale(1.00); }
}

@media (prefers-reduced-motion: reduce) {
  .headline-small, .headline-big {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
`;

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

      <div
        className="relative flex flex-col min-h-screen px-8"
        style={{ background: theme.pageBg }}
      >
        <BrandedBackground />

        {/* ── Emotional content ─────────────────────────────────────── */}
        <div className="flex-1 flex flex-col items-center justify-center">

          {/*
            ── "Start Small." ───────────────────────────────────────────
            Compact at 46 px. Its restrained size is intentional —
            it represents where the user *is now*.
            Enters first, quickly, unpretentiously.
          */}
          <h1
            className="font-display font-black text-center leading-none headline-small"
            style={{
              fontSize:      46,
              color:         theme.gold,
              letterSpacing: "-0.5px",
              animation:     "headline-small-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.10s both",
            }}
          >
            Start Small.
          </h1>

          {/*
            ── "Build Big." ─────────────────────────────────────────────
            Dominant at 88 px — 1.91× "Start Small." — so the rendered
            phrase is visibly wider and taller, embodying the promise.

            The animation starts at scale(0.53), making "Build Big." appear
            the same visual height as "Start Small." (88 × 0.53 ≈ 46 px),
            then expands outward. The user watches the word "Big" become big.

            mt-0 keeps lines tight; the size difference alone creates the
            visual separation.
          */}
          <h1
            className="font-display font-black text-center leading-none headline-big"
            style={{
              fontSize:      88,
              color:         theme.gold,
              letterSpacing: "-2px",
              marginTop:     -4,          /* optical tightening — the size jump adds visual gap */
              transformOrigin: "center",  /* scale grows from the word's own centre */
              animation:     "headline-big-grow 0.80s cubic-bezier(0.22, 1, 0.36, 1) 0.42s both",
            }}
          >
            Build Big.
          </h1>

          {/* Gold rule */}
          <div
            className="my-10"
            style={{
              width:        48,
              height:       2,
              background:   theme.gold,
              opacity:      0.5,
              borderRadius: 999,
            }}
          />

          {/* Mission body */}
          <p
            className="text-center font-medium"
            style={{
              fontSize:   16,
              lineHeight: 1.65,
              color:      theme.textSecondary,
              maxWidth:   300,
            }}
          >
            MILIKI turns today's daily choices into lasting generational wealth.
          </p>

          <LegalTrustBar />

        </div>

        {/* ── CTA ──────────────────────────────────────────────────────── */}
        <div className="pb-10">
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
            Get Started
          </button>
        </div>

      </div>
    </>
  );
}
