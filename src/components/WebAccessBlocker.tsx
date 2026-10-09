// WebAccessBlocker.tsx (miliki-wealth-guard repo, src/components/)
// Hand-maintained copy of the vtecgroup repo's Miliki.tsx, shown to browser visitors at app.vtecgroup.co.ke.

// src/routes/Miliki.tsx
// MILIKI App page, matching the partnerships page design system and the MILIKI app's own type:
// Playfair Display for display headings, Inter for everything else.
// Needs only react, @tanstack/react-router and lucide-react.
// Images: /public/miliki_slide_1-3.jpg (app screens), /public/partnership/*-logo.jpg (partner logos).
// APK download: useApkDownload + DownloadCard keep the original behaviour
// (window.location.assign(APK_DOWNLOAD_URL) plus the floating progress card).

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import {
  Banknote,
  Brain,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Crown,
  Download,
  Fingerprint,
  GraduationCap,
  Handshake,
  Layers,
  Lock,
  RefreshCw,
  Rocket,
  Shield,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";

const SUPPORT_EMAIL = "support@vtecgroup.co.ke";


/* ───────────────────────────── content ───────────────────────────── */

const LOGO = "https://vtecgroup.co.ke/vtec-logo.png";
const APP_ICON = "https://vtecgroup.co.ke/miliki-app-logo.jpg";
const APK_DOWNLOAD_URL = "https://cdn.vtecgroup.co.ke/miliki.apk";
const APK_SIZE_MB = 10.69;

// Real screens from the app. If the order of your files differs, just swap the src values.
const SCREENS = [
  {
    src: "https://vtecgroup.co.ke/miliki_slide_1.jpg",
    w: 720,
    h: 1464,
    alt: "MILIKI app welcome screen: Start Small. Build Big.",
    label: "Start small. Build big.",
  },
  {
    src: "https://vtecgroup.co.ke/miliki_slide_2.jpg",
    w: 720,
    h: 1464,
    alt: "MILIKI app screen: Own Your Wealth, with Wealth Snapshot, Savings Goals, MILIKI AI and Portfolio Tracker.",
    label: "Everything you need to own your wealth",
  },
  {
    src: "https://vtecgroup.co.ke/miliki_slide_3.jpg",
    w: 720,
    h: 1469,
    alt: "MILIKI app dashboard showing the Wealth Snapshot, plan usage and net worth.",
    label: "Your dashboard, live",
  },
];

const TRUST: { icon: LucideIcon; text: string }[] = [
  { icon: Shield, text: "Built and operated by VTEC Business Group" },
  { icon: Lock, text: "Bank-grade encryption" },
  { icon: Smartphone, text: "Secure M-Pesa checkout" },
];

const OLD_WAY = [
  "M-Pesa for spending, with no visibility beyond the transaction",
  "A SACCO passbook nobody checks until year-end",
  "A separate Money Market Fund portal, opened once a quarter",
  "A WhatsApp group for hot tips nobody can verify",
];

const MILIKI_WAY = [
  "One dashboard for spending, saving and investing",
  "Goals that track themselves, every single day",
  "An investment hub on the way, so budgeting and investing share one screen",
  "One net worth number you can trust at a glance",
  "Vetted partners, not group-chat rumours",
];

const STORY: { icon: LucideIcon; q: string; a: string }[] = [
  {
    icon: Wallet,
    q: "What is MILIKI?",
    a: "MILIKI is Swahili for “to own.” It is VTEC Business Group’s flagship app: a two-in-one financial co-pilot that puts everyday budgeting in one transparent dashboard today, and brings investing into the same view as our investment hub launches from 2027.",
  },
  {
    icon: Layers,
    q: "What problem did we see?",
    a: "The average Kenyan’s financial life is scattered across four places: M-Pesa for spending, a SACCO passbook for savings, a separate portal for Money Market Funds, and a WhatsApp group for hot tips nobody can verify.",
  },
  {
    icon: Target,
    q: "What do we offer instead?",
    a: "One dashboard. One net worth number. One habit. Every shilling in MILIKI is either working for today, in your budget, or working for tomorrow, in your investments as the hub rolls out. You see both in the same view, in real time.",
  },
];

const FEATURES: { icon: LucideIcon; title: string; desc: string; soon?: boolean }[] = [
  {
    icon: Fingerprint,
    title: "Biometric security",
    desc: "Unlock MILIKI with your biometrics, so only you can open your finances.",
  },
  {
    icon: RefreshCw,
    title: "M-Pesa sync",
    desc: "Your M-Pesa activity flows in on its own, so tracking spending stops being manual work.",
  },
  {
    icon: Brain,
    title: "MILIKI AI",
    desc: "Tailored wealth insights, always on, built around how you earn, save and spend.",
  },
  {
    icon: TrendingUp,
    title: "Investment hub",
    desc: "A fully integrated investment marketplace, launching in phases from Q3 2027.",
    soon: true,
  },
  {
    icon: Wallet,
    title: "Wealth Snapshot",
    desc: "Live income, spending and savings in one view, with smart alerts before you overspend.",
  },
  {
    icon: Target,
    title: "Savings goals",
    desc: "Name a goal, track milestones and progress, and turn idle savings into investable capital.",
  },
];

type Partner = { name: string; logo: string; tag: string; desc: string; zoom?: number; y?: string; target?: string };

// Confirmed: they facilitate and collect payments inside the app.
const TRUSTED: Partner[] = [
  {
    name: "Safaricom",
    logo: "https://vtecgroup.co.ke/partnership/safaricom-logo.jpg",
    tag: "Telco",
    desc: "Kenya’s #1 telco. STK Push routes through 30M+ daily transactions.",
  },
  {
    name: "M-Pesa",
    logo: "https://vtecgroup.co.ke/partnership/mpesa-logo.jpg",
    zoom: 1.05,
    tag: "Mobile money",
    desc: "PIN-protected. Your money moves only when you approve it.",
  },
  {
    name: "SmartPay",
    logo: "https://vtecgroup.co.ke/partnership/smartpay-logo.jpg",
    zoom: 1.3,
    y: "4%",
    tag: "Payment gateway",
    desc: "MILIKI’s certified processor. Instant plan activation, no waiting.",
  },
];

// NOT secured yet: providers we are championing to work with. Keep the wording honest.
const CHAMPIONED: Partner[] = [
  {
    name: "Etica Capital",
    logo: "https://vtecgroup.co.ke/partnership/etica-logo.jpg",
    tag: "Money Market Fund",
    desc: "A Money Market Fund provider we are championing for the MILIKI investment hub.",
    target: "Targeting Q3 2027",
  },
  {
    name: "Old Mutual",
    logo: "https://vtecgroup.co.ke/partnership/oldmutual-logo.jpg",
    tag: "Money Market Fund",
    desc: "One of Kenya’s best-known financial institutions, championed for our Money Market Fund line-up.",
    target: "Targeting Q3 2027",
  },
  {
    name: "Vuka by Acorn",
    logo: "https://vtecgroup.co.ke/partnership/vuka-logo.jpg",
    tag: "Income REIT",
    desc: "An income REIT with student residences across Nairobi, championed for our I-REIT launch.",
    target: "Targeting Q4 2027",
  },
];

const ROADMAP: { icon: LucideIcon; when: string; title: string; desc: string }[] = [
  {
    icon: TrendingUp,
    when: "Q3 2027",
    title: "Money Market Funds",
    desc: "Put idle cash from your savings goals to work in Money Market Funds.",
  },
  {
    icon: Building2,
    when: "Q4 2027",
    title: "I-REITs",
    desc: "Own a piece of income-producing real estate without buying property.",
  },
  {
    icon: Banknote,
    when: "2028",
    title: "Direct investing",
    desc: "MILIKI begins facilitating direct investing from inside the app.",
  },
];

const PERSONAS: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: GraduationCap, title: "The first-time investor", desc: "Never invested before. MILIKI makes the first move the easy one." },
  { icon: Briefcase, title: "The busy professional", desc: "No time to track five apps. Wants one honest number for their whole financial life." },
  { icon: Rocket, title: "The side-hustler", desc: "Irregular income, real ambition. Needs a system that adapts to good months and lean ones." },
  { icon: Users, title: "The family provider", desc: "Building something that outlasts them. Wants to see it growing, not hope it is." },
];

const FAQS = [
  {
    q: "Are my money and data safe with MILIKI?",
    a: "Your data is encrypted in transit and at rest, and payments run through M-Pesa with your PIN, so money only moves when you approve it. When the investment hub launches, products will come from vetted, regulated partners.",
  },
  {
    q: "Do I need investing experience to start?",
    a: "No. MILIKI is built for the first-time investor as much as the seasoned one. InvestorMind Academy sits right alongside it if you want the fundamentals first.",
  },
  {
    q: "What does MILIKI cost?",
    a: "MILIKI has a free Starter plan, and you can try Premium free for 14 days with no credit card. Paid plans such as Wealth Builder are KES 249 a month, billed monthly, and you can cancel anytime.",
  },
  {
    q: "When does investing launch?",
    a: "We are building the investment hub in phases: Money Market Funds in Q3 2027, I-REITs in Q4 2027 and direct investing in 2028. These dates are targets and may change as partnerships are finalised.",
  },
];

/* ───────────────────────────── helpers ───────────────────────────── */

const vars = (o: Record<string, string | number>) => o as CSSProperties;

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Scroll reveal. Content is visible by default (SSR and no-JS safe); the hidden
// starting state only exists once this hook has added `.mk-js` on the client.
function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    el.classList.add("mk-js");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    el.querySelectorAll("[data-rv]").forEach((n) => io.observe(n));
    return () => {
      io.disconnect();
      el.classList.remove("mk-js");
    };
  }, [root]);
}

// Word-by-word text reveal (parent needs data-rv and className mk-words).
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span className="mk-w" style={vars({ "--w": i })}>
            {w}
          </span>{" "}
        </Fragment>
      ))}
    </>
  );
}

/* ───────────────────────────── APK download ───────────────────────────── */
// One shared download state so every button drives the same progress card.

function useApkDownload() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mb, setMb] = useState("0.00");
  const busyRef = useRef(false);
  const timers = useRef<{ iv?: number; to?: number }>({});

  useEffect(
    () => () => {
      window.clearInterval(timers.current.iv);
      window.clearTimeout(timers.current.to);
    },
    [],
  );

  const start = useCallback((e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setProgress(0);
    setMb("0.00");

    // Natively trigger the download without opening a new tab.
    window.location.assign(APK_DOWNLOAD_URL);

    // Progress card is a visual aid while the browser's own download runs.
    let current = 0;
    timers.current.iv = window.setInterval(() => {
      current += Math.floor(Math.random() * 12) + 4;
      if (current >= 100) {
        current = 100;
        window.clearInterval(timers.current.iv);
        timers.current.to = window.setTimeout(() => {
          busyRef.current = false;
          setBusy(false);
        }, 2000);
      }
      setProgress(current);
      setMb(((current / 100) * APK_SIZE_MB).toFixed(2));
    }, 450);
  }, []);

  return { busy, progress, mb, start };
}

type Dl = ReturnType<typeof useApkDownload>;

function InstallButton({ dl, className = "", label = "Download MILIKI APK" }: { dl: Dl; className?: string; label?: string }) {
  return (
    <button type="button" className={`mk-btn mk-btn-gold ${className}`} onClick={dl.start} aria-busy={dl.busy} aria-disabled={dl.busy}>
      <span className="mk-sweep" aria-hidden="true" />
      {dl.busy ? (
        <>
          <span className="mk-spin" aria-hidden="true" />
          <span>Downloading...</span>
        </>
      ) : (
        <>
          <Download size={18} aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

function DownloadCard({ dl }: { dl: Dl }) {
  if (!dl.busy) return null;
  return (
    <div className="mk-dl" role="status" aria-live="polite">
      <div className="mk-dl-ring">
        <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="4"
            strokeDasharray="100.5"
            strokeDashoffset={100.5 - (dl.progress / 100) * 100.5}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.2s ease" }}
          />
        </svg>
        <Download size={14} color="#D4AF37" aria-hidden="true" />
      </div>
      <div>
        <p className="mk-dl-t">Downloading MILIKI...</p>
        <p className="mk-dl-s">
          {dl.mb} MB / {APK_SIZE_MB} MB • {dl.progress}%
        </p>
      </div>
    </div>
  );
}

/* ───────────────────────────── small pieces ───────────────────────────── */

function Eyebrow({ children }: { children: string }) {
  return (
    <span className="mk-eyebrow">
      <span className="mk-grad">{children}</span>
    </span>
  );
}

function PartnerCard({ p, i, soon = false }: { p: Partner; i: number; soon?: boolean }) {
  return (
    <li className={`mk-pcard${soon ? " soon" : ""}`} data-rv style={vars({ "--d": i })}>
      <div className="mk-phead">
        <span className="mk-plogo" style={vars({ "--z": p.zoom ?? 1, "--y": p.y ?? "0%" })}>
          <img src={p.logo} alt={`${p.name} logo`} width={72} height={72} loading="lazy" decoding="async" />
        </span>
        <div>
          <h3>{p.name}</h3>
          <span className="mk-ptag">{p.tag}</span>
        </div>
      </div>
      <p>{p.desc}</p>
      {soon ? (
        <span className="mk-pchip soon">
          <Clock size={14} aria-hidden="true" /> {p.target}
        </span>
      ) : (
        <span className="mk-pchip live">
          <Check size={14} aria-hidden="true" /> Live in MILIKI
        </span>
      )}
    </li>
  );
}

// Real app screens in a fanned deck. Auto-advances, pauses on hover/focus, tap a side phone or a dot to jump.
function AppShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = SCREENS.length;

  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % n), 4200);
    return () => window.clearInterval(id);
  }, [paused, n]);

  return (
    <div
      className="mk-show"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="mk-ring r1" aria-hidden="true" />
      <span className="mk-ring r2" aria-hidden="true" />
      <div className="mk-deck" role="group" aria-roledescription="carousel" aria-label="Screens from the MILIKI app">
        {SCREENS.map((s, i) => {
          const pos = (i - active + n) % n;
          return (
            <figure key={s.src} className={`mk-ph pos-${pos}`} aria-hidden={pos !== 0} onClick={() => setActive(i)}>
              <div className="mk-ph-frame">
                <img src={s.src} alt={s.alt} width={s.w} height={s.h} decoding="async" draggable={false} />
                <span className="mk-sheen" aria-hidden="true" />
              </div>
            </figure>
          );
        })}
      </div>
      <div className="mk-dots">
        {SCREENS.map((s, i) => (
          <button
            key={s.src}
            type="button"
            className={`mk-dotb${i === active ? " on" : ""}`}
            aria-label={`Show screen ${i + 1}: ${s.label}`}
            aria-current={i === active}
            onClick={() => setActive(i)}
          />
        ))}
      </div>
      <p className="mk-cap" aria-live="polite">
        Real screens from the MILIKI app
      </p>
    </div>
  );
}

/* ───────────────────────────── page ───────────────────────────── */

function MilikiPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const dl = useApkDownload();
  useReveal(rootRef);

  return (
    <div className="mk-root" ref={rootRef}>
      <style>{CSS}</style>

      {/* ── nav: logo + one download button, like the Apply now pill on partnerships ── */}
      <header className="mk-nav">
        <div className="mk-wrap mk-nav-in">
          <a href="https://vtecgroup.co.ke" className="mk-brand" aria-label="MILIKI by VTEC Business Group, VTEC home">
            <span className="mk-logo">
              <img src={LOGO} alt="" />
            </span>
            <span>
              <b>MILIKI</b>
              <small>
                <span className="mk-sm-full">BY VTEC BUSINESS GROUP</span>
                <span className="mk-sm-short">BY VTEC</span>
              </small>
            </span>
          </a>
          <button type="button" className="mk-btn mk-btn-gold mk-btn-sm" onClick={dl.start} aria-busy={dl.busy} aria-disabled={dl.busy}>
            <span className="mk-sweep" aria-hidden="true" />
            <span>{dl.busy ? "Downloading..." : "Download"}</span>
          </button>
        </div>
      </header>

      <main>
        {/* ── hero ── */}
        <section className="mk-hero">
          <div className="mk-hero-bg" aria-hidden="true">
            <span className="mk-hb mk-hb-1" />
            <span className="mk-hb mk-hb-2" />
          </div>
          <div className="mk-wrap mk-hero-grid">
            <div className="mk-hero-copy">
              <p className="mk-eyebrow mk-in" style={vars({ "--i": 0 })}>
                <span className="mk-dot" /> <span className="mk-grad">Live now</span>
              </p>
              <h1 className="mk-h1 mk-in" style={vars({ "--i": 1 })}>
                Stop managing money.
                <span>Start owning it.</span>
              </h1>
              <p className="mk-lead mk-in" style={vars({ "--i": 2 })}>
                MILIKI is Kenya’s first 2-in-1 financial co-pilot. Download the native Android app to get biometric security, M-Pesa
                sync and MILIKI AI today, with an investment hub on the way.
              </p>
              <div className="mk-cta-row mk-in" style={vars({ "--i": 3 })}>
                <InstallButton dl={dl} className="mk-btn-pulse" />
                <a href="#story" className="mk-btn mk-btn-ghost">
                  See how it works
                </a>
              </div>
              <p className="mk-note mk-in" style={vars({ "--i": 4 })}>
                Android app (APK), {APK_SIZE_MB} MB. Your phone may ask you to allow installs from your browser.
              </p>
              <ul className="mk-trust mk-in" style={vars({ "--i": 5 })}>
                {TRUST.map((t) => (
                  <li key={t.text}>
                    <t.icon size={16} aria-hidden="true" /> {t.text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mk-hero-art mk-art-in">
              <AppShowcase />
            </div>
          </div>
        </section>

        {/* ── the shift ── */}
        <section className="mk-sec mk-shift">
          <div className="mk-wrap">
            <div data-rv>
              <Eyebrow>The shift</Eyebrow>
              <h2 className="mk-h2">Four places. Now one app.</h2>
            </div>
            <div className="mk-vs">
              <div className="mk-vs-card old" data-rv style={vars({ "--d": 1 })}>
                <h3>The old way</h3>
                <ul>
                  {OLD_WAY.map((t) => (
                    <li key={t}>
                      <span className="mk-vs-ico">
                        <X size={14} aria-hidden="true" />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mk-vs-card new" data-rv style={vars({ "--d": 2 })}>
                <h3>The MILIKI way</h3>
                <ul>
                  {MILIKI_WAY.map((t) => (
                    <li key={t}>
                      <span className="mk-vs-ico">
                        <Check size={14} aria-hidden="true" />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── story ── */}
        <section className="mk-sec mk-story" id="story">
          <div className="mk-wrap mk-story-grid">
            <div className="mk-sticky" data-rv>
              <Eyebrow>The product</Eyebrow>
              <h2 className="mk-h2">Built so everyday Kenyans become owners.</h2>
              <p className="mk-sub">
                Budgeting tells you where your money went. Investing decides where it goes next. MILIKI joins the two.
              </p>
            </div>
            <ul className="mk-rows">
              {STORY.map((s, i) => (
                <li key={s.q} data-rv style={vars({ "--d": i })}>
                  <span className="mk-row-ico">
                    <s.icon size={22} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>{s.q}</h3>
                    <p>{s.a}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── features ── */}
        <section className="mk-sec mk-feat">
          <div className="mk-wrap">
            <div data-rv>
              <Eyebrow>What is inside</Eyebrow>
              <h2 className="mk-h2">Six tools. One dashboard.</h2>
              <p className="mk-sub">Everything MILIKI does is built to answer one question: what is my money doing for me right now?</p>
            </div>
            <ul className="mk-feats">
              {FEATURES.map((f, i) => (
                <li key={f.title} className="mk-card" data-rv style={vars({ "--d": i % 3 })}>
                  <span className="mk-card-ico">
                    <f.icon size={22} aria-hidden="true" />
                  </span>
                  <h3>
                    {f.title}
                    {f.soon && <span className="mk-soon">Coming soon</span>}
                  </h3>
                  <p>{f.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── trusted partners (payments) ── */}
        <section className="mk-sec mk-partners" id="partners">
          <div className="mk-wrap">
            <div data-rv>
              <Eyebrow>Trusted partners</Eyebrow>
              <h2 className="mk-h2">Payments you already trust.</h2>
              <p className="mk-sub">
                Safaricom, M-Pesa and SmartPay help us facilitate and collect payments inside MILIKI, so upgrading your plan is as
                simple as approving an STK Push.
              </p>
            </div>
            <ul className="mk-pgrid">
              {TRUSTED.map((p, i) => (
                <PartnerCard key={p.name} p={p} i={i} />
              ))}
            </ul>
          </div>
        </section>

        {/* ── investment hub: roadmap + providers we are championing ── */}
        <section className="mk-sec mk-invest" id="investing">
          <div className="mk-wrap">
            <div data-rv>
              <Eyebrow>Investment hub</Eyebrow>
              <h2 className="mk-h2">Where your savings will grow next.</h2>
              <p className="mk-sub">
                MILIKI is building a fully integrated investment marketplace, launching in phases. Here is the roadmap.
              </p>
            </div>

            <ol className="mk-tl" data-rv>
              {ROADMAP.map((r, i) => (
                <li key={r.title} data-rv style={vars({ "--d": i + 1 })}>
                  <span className="mk-tl-dot">
                    <r.icon size={16} aria-hidden="true" />
                  </span>
                  <p className="mk-tl-when">{r.when}</p>
                  <h3>{r.title}</h3>
                  <p className="mk-tl-d">{r.desc}</p>
                </li>
              ))}
            </ol>

            <div className="mk-champ-head" data-rv>
              <h3 className="mk-h3">Providers we are championing</h3>
              <p>
                These are the providers we want to work with under the MILIKI and VTEC Business Group model. We have not secured
                these partnerships yet, and we will announce each one when it is confirmed.
              </p>
            </div>
            <ul className="mk-pgrid">
              {CHAMPIONED.map((p, i) => (
                <PartnerCard key={p.name} p={p} i={i} soon />
              ))}
            </ul>
            <p className="mk-fine">
              All logos belong to their respective owners. Listing a provider here does not mean a partnership has been agreed or that
              the provider endorses MILIKI. Timelines are targets and may change.
            </p>
          </div>
        </section>

        {/* ── impact + verdict (cardless, animated text) ── */}
        <section className="mk-sec mk-impact">
          <div className="mk-impact-glow" aria-hidden="true" />
          <div className="mk-wrap mk-impact-grid">
            <div className="mk-impact-copy">
              <div data-rv>
                <Eyebrow>The impact</Eyebrow>
              </div>
              <h2 className="mk-h2 mk-words" data-rv>
                <Words text="What changes when you own it." />
              </h2>
              <p className="mk-sub" data-rv style={vars({ "--d": 2 })}>
                MILIKI closes the gap that InvestorMind Academy opens. Education without a path to action produces knowledgeable
                spectators, not investors. MILIKI is that path. It lowers the barrier that made investing feel reserved for the already
                wealthy and, as our investment hub rolls out, turns everyday Kenyans into confident, active investors.
              </p>
            </div>
            <ul className="mk-verdicts">
              <li data-rv style={vars({ "--d": 1 })}>
                <span className="mk-v-rule" aria-hidden="true" />
                <span className="mk-v-ico">
                  <Crown size={22} aria-hidden="true" />
                </span>
                <h3>
                  There are spenders, and there are <span className="mk-hl">owners.</span>
                </h3>
                <p>MILIKI doesn’t ask which one you are. It quietly decides which one you become.</p>
              </li>
              <li data-rv style={vars({ "--d": 2 })}>
                <span className="mk-v-rule" aria-hidden="true" />
                <span className="mk-v-ico">
                  <Sparkles size={22} aria-hidden="true" />
                </span>
                <h3>
                  It isn’t just a budgeting app, and it isn’t just an <span className="mk-hl">investing app.</span>
                </h3>
                <p>It replaces the need for both, by refusing to be just one of them.</p>
              </li>
            </ul>
          </div>
        </section>

        {/* ── who it's for ── */}
        <section className="mk-sec mk-pers-sec">
          <div className="mk-wrap">
            <div data-rv>
              <Eyebrow>Built for you</Eyebrow>
              <h2 className="mk-h2">Who is MILIKI really for?</h2>
            </div>
            <ul className="mk-pers">
              {PERSONAS.map((p, i) => (
                <li key={p.title} className="mk-card mk-card-warm" data-rv style={vars({ "--d": i })}>
                  <span className="mk-card-ico">
                    <p.icon size={22} aria-hidden="true" />
                  </span>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── faq ── */}
        <section className="mk-sec mk-faq-sec">
          <div className="mk-wrap mk-faq-grid">
            <div data-rv>
              <Eyebrow>Before you ask</Eyebrow>
              <h2 className="mk-h2">Straight answers.</h2>
            </div>
            <div className="mk-faq" data-rv style={vars({ "--d": 1 })}>
              {FAQS.map((f) => (
                <details key={f.q}>
                  <summary>
                    <span>{f.q}</span>
                    <ChevronDown size={20} aria-hidden="true" />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── final cta ── */}
        <section className="mk-final-sec">
          <div className="mk-final" data-rv>
            <div className="mk-final-glow" aria-hidden="true" />
            <span className="mk-final-icon">
              <img src={APP_ICON} alt="" width={72} height={72} />
            </span>
            <h2>
              Your money is already moving.
              <span>Decide where it is going.</span>
            </h2>
            <div className="mk-cta-row">
              <InstallButton dl={dl} />
              <a href="https://vtecgroup.co.ke/partnerships" className="mk-btn mk-btn-dark">
                <Handshake size={18} aria-hidden="true" /> Partner with VTEC
              </a>
            </div>
            <p className="mk-final-note">
              Android app (APK), {APK_SIZE_MB} MB · app.vtecgroup.co.ke · A VTEC Business Group product
            </p>
          </div>
        </section>
      </main>

      <footer className="mk-foot">
        <div className="mk-wrap mk-foot-in">
          <p>© {new Date().getFullYear()} VTEC Business Group, Nairobi, Kenya.</p>
          <p className="mk-foot-links">
            <a className="mk-link" href="https://vtecgroup.co.ke/terms-of-service.html">
              Terms
            </a>
            <a className="mk-link" href="https://vtecgroup.co.ke/privacy-policy.html">
              Privacy
            </a>
            <a className="mk-link" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
      </footer>

      <DownloadCard dl={dl} />
    </div>
  );
}

export { MilikiPage as WebAccessBlocker };
/* ───────────────────────────── styles ───────────────────────────── */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700;800;900&display=swap');
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth;scroll-padding-top:92px}}
.mk-root{--navy:#0D2149;--ink:#0b1220;--gray:#5a6577;--line:#d9e1ee;--gold:#c9a227;--gl:#f0d580;--gd:#8a650a;--gb:#27ae60;--off:#f6f9fc;--cream:#fffaf0;
--serif:'Playfair Display',Georgia,'Times New Roman',serif;--sans:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
font-family:var(--sans);color:var(--ink);background:#fff;min-height:100vh;overflow-x:hidden;overflow-x:clip;-webkit-font-smoothing:antialiased;line-height:1.5}
.mk-root *,.mk-root *::before,.mk-root *::after{box-sizing:border-box}
:where(.mk-root) :is(h1,h2,h3,p,ul,ol,dl,dd,figure){margin:0;padding:0}
:where(.mk-root) :is(ul,ol){list-style:none}
:where(.mk-root) a{color:inherit}
.mk-root :focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.mk-wrap{width:min(1140px,100% - 40px);margin-inline:auto}

/* scroll reveal: hidden state only exists after the hook adds .mk-js */
.mk-js [data-rv]{opacity:0;transform:translate3d(0,22px,0);transition:opacity .7s cubic-bezier(.2,.7,.2,1) calc(var(--d,0) * 90ms),transform .7s cubic-bezier(.2,.7,.2,1) calc(var(--d,0) * 90ms)}
.mk-js [data-rv].in{opacity:1;transform:none}
/* word-by-word reveal */
.mk-w{display:inline-block}
.mk-js .mk-words[data-rv]{opacity:1;transform:none}
.mk-js .mk-words .mk-w{opacity:0;transform:translate3d(0,.6em,0);transition:opacity .6s cubic-bezier(.2,.7,.2,1) calc(var(--w) * 80ms),transform .6s cubic-bezier(.2,.7,.2,1) calc(var(--w) * 80ms)}
.mk-js .mk-words.in .mk-w{opacity:1;transform:none}

/* eyebrow labels: Inter, small, widely tracked (as in the app's SETTINGS / SECURE CHECKOUT labels) */
.mk-grad,.mk-brand small{font-family:var(--sans);font-weight:600;font-size:.72rem;letter-spacing:.22em;text-transform:uppercase;color:var(--gd)}
.mk-brand small{letter-spacing:.12em;font-size:9.5px}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
 .mk-grad,.mk-brand small{background-image:linear-gradient(90deg,#8a650a,#b38a14 60%,#8a650a);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
}
.mk-eyebrow{display:inline-flex;align-items:center;gap:10px;margin-bottom:14px;padding:8px 16px;border-radius:999px;border:1px solid #ecd9a0;background:#fff8e6}
.mk-dot{width:8px;height:8px;border-radius:50%;background:var(--gb);box-shadow:0 0 0 0 rgba(39,174,96,.7);animation:mkPulse 2s infinite;flex:none;display:inline-block}
@keyframes mkPulse{70%{box-shadow:0 0 0 9px rgba(39,174,96,0)}100%{box-shadow:0 0 0 0 rgba(39,174,96,0)}}

/* nav: logo left, one gold pill right (same shape as Apply now on partnerships) */
.mk-nav{position:sticky;top:0;z-index:50;padding:10px 0}
.mk-nav-in{display:flex;align-items:center;justify-content:space-between;gap:10px;height:64px;padding:0 9px 0 8px;border-radius:999px;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid #e3e9f2;box-shadow:0 12px 32px -20px rgba(13,33,73,.45)}
.mk-brand{display:flex;align-items:center;gap:11px;color:var(--ink);text-decoration:none;min-width:0}
.mk-brand b{display:block;letter-spacing:.14em;font-size:15px;font-weight:800}
.mk-brand small{display:block;white-space:nowrap}
.mk-sm-short{display:none}
@media(max-width:440px){.mk-sm-full{display:none}.mk-sm-short{display:inline}}
.mk-logo{width:46px;height:46px;border-radius:50%;overflow:hidden;border:2px solid var(--gold);background:#fff;flex:none;display:block}
.mk-logo img{width:100%;height:100%;object-fit:cover;object-position:center 25%;display:block}
.mk-nav-in .mk-btn{flex:none;min-height:46px;padding:0 24px;font-size:.95rem}

/* buttons */
.mk-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:0 24px;border-radius:999px;border:0;font:inherit;font-weight:700;font-size:1rem;text-decoration:none;cursor:pointer;transition:transform .2s,box-shadow .2s,background .2s}
.mk-btn:hover{transform:translateY(-2px)}
.mk-btn-gold{color:var(--navy);background:linear-gradient(135deg,var(--gl),var(--gold));box-shadow:0 12px 28px -10px rgba(201,162,39,.85)}
.mk-btn-gold:hover{box-shadow:0 16px 34px -10px rgba(201,162,39,.95)}
.mk-btn[aria-disabled="true"]{cursor:default}
.mk-btn-ghost{background:#fff;color:var(--ink);border:1.5px solid #d5deea}
.mk-btn-ghost:hover{background:#f4f7fb}
.mk-btn-dark{background:rgba(255,255,255,.1);color:#fff;border:1.5px solid rgba(255,255,255,.28)}
.mk-btn-dark:hover{background:rgba(255,255,255,.18)}
.mk-sweep{position:absolute;inset:0;pointer-events:none;background:rgba(255,255,255,.5);transform:translateX(-120%) skewX(-20deg);transition:transform .7s}
.mk-btn:hover .mk-sweep{transform:translateX(120%) skewX(-20deg)}
.mk-btn-pulse .mk-sweep{animation:mkSweep 5s 1.6s ease-in-out infinite}
@keyframes mkSweep{0%,65%{transform:translateX(-120%) skewX(-20deg)}100%{transform:translateX(120%) skewX(-20deg)}}
.mk-btn svg,.mk-btn span:not(.mk-sweep){position:relative}
.mk-spin{width:16px;height:16px;border-radius:50%;border:2px solid var(--navy);border-top-color:transparent;animation:mkSpin 1s linear infinite;flex:none}
@keyframes mkSpin{to{transform:rotate(360deg)}}

/* hero */
.mk-hero{position:relative;background:linear-gradient(180deg,#fff 0%,#fffaf0 55%,#fff 100%);overflow:hidden;padding:26px 0 70px}
.mk-hero-bg{position:absolute;inset:0;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 60%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 60%,transparent 100%)}
.mk-hb{position:absolute;border-radius:50%;filter:blur(60px);will-change:transform}
.mk-hb-1{width:340px;height:340px;background:rgba(201,162,39,.24);top:-110px;right:-70px;animation:mkDrift 14s ease-in-out infinite alternate}
.mk-hb-2{width:300px;height:300px;background:rgba(74,123,216,.14);bottom:0;left:-110px;animation:mkDrift 17s ease-in-out infinite alternate-reverse}
@keyframes mkDrift{to{transform:translate3d(44px,30px,0) scale(1.15)}}
.mk-hero-grid{position:relative;display:grid;gap:34px;align-items:center}
@media(min-width:900px){.mk-hero{padding:56px 0 90px}.mk-hero-grid{grid-template-columns:1.05fr .95fr;gap:52px}}
.mk-in{animation:mkIn .85s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--i,0) * .12s + .1s)}
@keyframes mkIn{from{opacity:0;transform:translate3d(0,24px,0)}to{opacity:1;transform:none}}
.mk-hero-copy{text-align:center}
.mk-hero-copy .mk-eyebrow{margin-bottom:20px}
@media(min-width:900px){.mk-hero-copy{text-align:left}}
.mk-h1{font-family:var(--serif);font-size:clamp(2.05rem,8.4vw,3.85rem);line-height:1.1;font-weight:800;letter-spacing:-.01em;color:var(--ink);margin-bottom:18px}
.mk-h1 span{display:block;color:var(--gd)}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
 .mk-h1 span{background-image:linear-gradient(100deg,#8a650a 0%,#b38a14 55%,#8a650a 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
}
.mk-lead{color:var(--gray);font-size:1.02rem;line-height:1.75;max-width:34em;margin:0 auto 26px}
.mk-cta-row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
.mk-note{margin:16px auto 0;max-width:30em;color:#6b7a93;font-size:.85rem;line-height:1.55}
.mk-trust{display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:center;margin-top:26px;color:var(--gray);font-size:.85rem}
.mk-trust li{display:inline-flex;align-items:center;gap:7px}
.mk-trust svg{color:var(--gold);flex:none}
@media(min-width:900px){.mk-lead,.mk-note{margin-left:0}.mk-cta-row,.mk-trust{justify-content:flex-start}}
.mk-art-in{animation:mkArtIn 1.2s .3s cubic-bezier(.2,.7,.2,1) both}
@keyframes mkArtIn{from{opacity:0;transform:translate3d(0,46px,0) scale(.94)}to{opacity:1;transform:none}}

/* real-screens showcase */
.mk-show{--pw:min(222px,56vw);--dh:calc(var(--pw) * 2.04 + 40px);position:relative;display:grid;justify-items:center;padding-top:10px}
.mk-ring{position:absolute;left:50%;top:calc(var(--dh) / 2 + 10px);translate:-50% -50%;border-radius:50%;border:1.5px dashed rgba(201,162,39,.45);animation:mkSpin 40s linear infinite;pointer-events:none;will-change:transform}
.mk-ring.r1{width:min(440px,96%);aspect-ratio:1}
.mk-ring.r2{width:min(330px,74%);aspect-ratio:1;border-style:solid;border-color:rgba(201,162,39,.2);animation-direction:reverse}
.mk-deck{position:relative;width:100%;height:var(--dh);animation:mkBob 7s ease-in-out infinite alternate;will-change:transform}
@keyframes mkBob{to{transform:translate3d(0,-10px,0)}}
.mk-ph{position:absolute;left:50%;top:18px;width:var(--pw);transform-origin:50% 60%;cursor:pointer;-webkit-tap-highlight-color:transparent;will-change:transform;transition:transform .85s cubic-bezier(.2,.8,.2,1),opacity .6s,filter .6s}
.mk-ph.pos-0{transform:translateX(-50%);z-index:3;cursor:default}
.mk-ph.pos-1{transform:translateX(calc(-50% + var(--pw) * .6)) scale(.8) rotate(7deg);z-index:2;opacity:.92;filter:brightness(.9)}
.mk-ph.pos-2{transform:translateX(calc(-50% - var(--pw) * .6)) scale(.8) rotate(-7deg);z-index:1;opacity:.92;filter:brightness(.9)}
.mk-ph-frame{position:relative;padding:3px;border-radius:32px;background:linear-gradient(150deg,var(--gl),var(--gold) 45%,#7a5a08);overflow:hidden;box-shadow:0 30px 50px -30px rgba(60,40,0,.7)}
.mk-ph.pos-0 .mk-ph-frame{box-shadow:0 44px 70px -36px rgba(60,40,0,.8),0 14px 30px -18px rgba(13,33,73,.4)}
.mk-ph-frame img{display:block;width:100%;height:auto;border-radius:29px;background:#0a0a0a;user-select:none;-webkit-user-drag:none}
.mk-sheen{position:absolute;inset:0;pointer-events:none;opacity:0;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.28) 50%,transparent 62%);background-size:260% 100%}
.mk-ph.pos-0 .mk-sheen{opacity:1;animation:mkSheen 6s ease-in-out infinite}
@keyframes mkSheen{from{background-position:130% 0}to{background-position:-30% 0}}
.mk-dots{display:flex;gap:2px;justify-content:center;margin-top:6px}
.mk-dotb{width:28px;height:28px;display:grid;place-items:center;border:0;background:none;padding:0;cursor:pointer}
.mk-dotb::before{content:"";height:8px;width:8px;border-radius:999px;background:#e0c777;transition:width .35s cubic-bezier(.2,.7,.2,1),background .35s}
.mk-dotb.on::before{width:26px;background:var(--gold)}
.mk-cap{margin-top:2px;font-size:.82rem;color:#6b7a93;text-align:center}

/* sections */
.mk-sec{padding:72px 0}
.mk-h2{font-family:var(--serif);font-size:clamp(1.65rem,5.8vw,2.6rem);line-height:1.18;font-weight:700;letter-spacing:-.01em;color:var(--ink);margin-bottom:14px}
.mk-h3{font-family:var(--serif);font-size:clamp(1.3rem,4.4vw,1.7rem);line-height:1.2;font-weight:700;letter-spacing:-.005em;margin-bottom:8px}
.mk-sub{color:var(--gray);line-height:1.75;max-width:40em;font-size:1rem;margin-bottom:34px}

/* shift */
.mk-shift{padding-bottom:48px}
.mk-vs{display:grid;gap:18px;margin-top:30px}
@media(min-width:760px){.mk-vs{grid-template-columns:1fr 1fr;gap:24px}}
.mk-vs-card{position:relative;overflow:hidden;border-radius:26px;padding:26px 22px}
.mk-vs-card h3{font-size:1.1rem;font-weight:700;margin-bottom:16px}
.mk-vs-card li{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--line);font-size:.97rem;line-height:1.55}
.mk-vs-ico{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;flex:none;margin-top:1px}
.mk-vs-card.old{background:var(--off);border:1px solid var(--line);color:var(--gray)}
.mk-vs-card.old h3{color:#6b7a93}
.mk-vs-card.old .mk-vs-ico{background:#e6ecf5;color:#8794ab}
.mk-vs-card.new{background:linear-gradient(180deg,#fffaf0,#fff);border:1.5px solid #e6cf84;color:var(--ink);box-shadow:0 34px 60px -40px rgba(138,101,10,.55)}
.mk-vs-card.new::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,var(--gold),transparent)}
.mk-vs-card.new li{border-top-color:#f0e2b4}
.mk-vs-card.new .mk-vs-ico{background:#fbeeb9;color:var(--gd)}

/* story */
.mk-story{background:linear-gradient(180deg,rgba(246,249,252,0) 0%,#f6f9fc 22%,#f6f9fc 78%,rgba(246,249,252,0) 100%)}
.mk-story-grid{display:grid;gap:34px}
.mk-story .mk-sub{margin-bottom:0}
@media(min-width:900px){.mk-story-grid{grid-template-columns:1fr 1fr;gap:70px;align-items:start}.mk-sticky{position:sticky;top:110px}}
.mk-rows li{display:flex;gap:16px;padding:22px 0;border-top:1px solid var(--line)}
.mk-rows li:last-child{border-bottom:1px solid var(--line)}
.mk-row-ico,.mk-card-ico{display:grid;place-items:center;flex:none;color:var(--gd);background:linear-gradient(135deg,#fff3cf,#f7e29a)}
.mk-row-ico{width:48px;height:48px;border-radius:14px}
.mk-rows h3{font-size:1.1rem;font-weight:700;margin-bottom:4px}
.mk-rows p{color:var(--gray);font-size:.98rem;line-height:1.7}

/* feature + persona cards */
.mk-feats,.mk-pers{display:grid;gap:16px;margin-top:30px}
@media(min-width:640px){.mk-feats,.mk-pers{grid-template-columns:1fr 1fr}}
@media(min-width:1000px){.mk-feats{grid-template-columns:repeat(3,1fr);gap:20px}.mk-pers{grid-template-columns:repeat(4,1fr);gap:20px}}
.mk-card{padding:24px 22px;border-radius:24px;background:#fff;border:1px solid #e3e9f2;box-shadow:0 24px 50px -40px rgba(13,33,73,.5);transition:transform .25s,border-color .25s,box-shadow .25s}
.mk-card:hover{transform:translateY(-4px);border-color:#e6cf84;box-shadow:0 30px 56px -34px rgba(138,101,10,.5)}
.mk-card-ico{width:48px;height:48px;border-radius:14px;margin-bottom:16px}
.mk-card h3{font-size:1.05rem;font-weight:700;margin-bottom:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.mk-card p{color:var(--gray);font-size:.95rem;line-height:1.65}
.mk-card-warm{background:linear-gradient(180deg,#fffaf0,#fff)}
.mk-soon{display:inline-block;padding:3px 10px;border-radius:999px;background:#fff3cf;border:1px solid #ecd9a0;color:var(--gd);font-size:.66rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}

/* partners */
.mk-pgrid{display:grid;gap:16px;margin-top:30px}
@media(min-width:900px){.mk-pgrid{grid-template-columns:repeat(3,1fr);gap:20px}}
.mk-pcard{display:flex;flex-direction:column;gap:14px;padding:24px 22px;border-radius:24px;background:#fff;border:1px solid #e3e9f2;box-shadow:0 24px 50px -40px rgba(13,33,73,.5);transition:transform .25s,border-color .25s,box-shadow .25s}
.mk-pcard:hover{transform:translateY(-4px);box-shadow:0 30px 56px -34px rgba(13,33,73,.5)}
.mk-pcard.soon{background:linear-gradient(180deg,#fffaf0,#fff);border:1.5px dashed #dcc16a;box-shadow:none}
.mk-phead{display:flex;align-items:center;gap:14px}
.mk-plogo{width:60px;height:60px;border-radius:50%;overflow:hidden;flex:none;display:block;background:#fff;box-shadow:0 0 0 1px rgba(13,33,73,.1),0 12px 22px -12px rgba(13,33,73,.55)}
.mk-plogo img{display:block;width:100%;height:100%;object-fit:cover;transform:translateY(var(--y,0)) scale(var(--z,1))}
.mk-pcard h3{font-size:1.1rem;font-weight:700;line-height:1.25}
.mk-ptag{display:inline-block;margin-top:4px;font-size:.68rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--gd)}
.mk-pcard p{color:var(--gray);font-size:.95rem;line-height:1.65}
.mk-pchip{margin-top:auto;align-self:flex-start;display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:999px;font-size:.78rem;font-weight:600}
.mk-pchip.live{background:#eaf7ef;color:#1b7a43}
.mk-pchip.soon{background:#fff3cf;color:var(--gd)}
.mk-fine{margin-top:22px;max-width:48em;font-size:.8rem;line-height:1.6;color:#6b7a93}

/* investment hub */
.mk-invest{background:linear-gradient(180deg,rgba(246,249,252,0) 0%,#f6f9fc 14%,#f6f9fc 86%,rgba(246,249,252,0) 100%)}
.mk-invest .mk-sub{margin-bottom:6px}
.mk-champ-head{margin-top:56px;max-width:44em}
.mk-champ-head p{color:var(--gray);line-height:1.7;font-size:1rem}
.mk-tl{position:relative;display:grid;gap:28px;padding-left:48px;margin-top:30px}
.mk-tl::before{content:"";position:absolute;left:15px;top:10px;bottom:10px;width:2px;border-radius:2px;background:linear-gradient(180deg,var(--gold),var(--gl) 70%,#f0e2b4);transform-origin:top}
.mk-js .mk-tl::before{transform:scaleY(0);transition:transform 1.5s cubic-bezier(.2,.7,.2,1) .2s}
.mk-js .mk-tl.in::before{transform:scaleY(1)}
.mk-tl li{position:relative}
.mk-tl-dot{position:absolute;left:-48px;top:0;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#fff;border:2px solid var(--gold);color:var(--gd);box-shadow:0 0 0 5px #f6f9fc}
.mk-tl-when{font-family:var(--serif);font-weight:700;font-size:1.5rem;line-height:1.1;color:var(--gd);margin-bottom:4px}
.mk-tl h3{font-size:1.05rem;font-weight:700;margin-bottom:4px}
.mk-tl-d{color:var(--gray);font-size:.95rem;line-height:1.65}
@media(min-width:800px){
 .mk-tl{grid-template-columns:repeat(3,1fr);gap:32px;padding:50px 0 0}
 .mk-tl::before{left:16px;right:16px;top:15px;bottom:auto;width:auto;height:2px;transform-origin:left}
 .mk-js .mk-tl::before{transform:scaleX(0)}
 .mk-js .mk-tl.in::before{transform:scaleX(1)}
 .mk-tl-dot{left:0;top:-50px}
}

/* impact + verdict: cardless, on the page background */
.mk-impact{position:relative;overflow:hidden}
.mk-impact-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(520px 340px at 100% 0%,rgba(201,162,39,.14),transparent 70%),radial-gradient(420px 300px at 0% 100%,rgba(201,162,39,.09),transparent 70%)}
.mk-impact-grid{position:relative;display:grid;gap:36px}
@media(min-width:900px){.mk-impact-grid{grid-template-columns:1fr 1fr;gap:72px;align-items:center}}
.mk-impact .mk-sub{margin-bottom:0}
.mk-verdicts{display:grid;gap:30px}
.mk-verdicts li{position:relative;padding-top:26px}
.mk-v-rule{position:absolute;left:0;right:0;top:0;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--gold),var(--gl) 60%,transparent);transform-origin:left}
.mk-js .mk-verdicts li .mk-v-rule{transform:scaleX(0);transition:transform 1s cubic-bezier(.2,.7,.2,1) calc(var(--d,0) * 120ms + .15s)}
.mk-js .mk-verdicts li.in .mk-v-rule{transform:scaleX(1)}
.mk-v-ico{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;color:var(--gd);background:linear-gradient(135deg,#fff3cf,#f7e29a);margin-bottom:14px}
.mk-verdicts h3{font-family:var(--serif);font-size:clamp(1.3rem,4.6vw,1.75rem);line-height:1.25;font-weight:700;letter-spacing:-.005em;margin-bottom:8px}
.mk-hl{color:var(--gd)}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
 .mk-hl{background-image:linear-gradient(100deg,#8a650a,#b38a14 60%,#8a650a);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
}
.mk-verdicts p{color:var(--gray);font-size:1rem;line-height:1.7}

/* below-the-fold sections are skipped until near the viewport (smoother scroll) */
.mk-pers-sec,.mk-faq-sec,.mk-final-sec{content-visibility:auto;contain-intrinsic-size:auto 640px}

/* faq */
.mk-faq-grid{display:grid;gap:26px}
@media(min-width:900px){.mk-faq-grid{grid-template-columns:.8fr 1.2fr;gap:70px;align-items:start}}
.mk-faq{display:grid;gap:12px}
.mk-faq details{border-radius:20px;border:1px solid var(--line);background:#fff;padding:0 20px;transition:border-color .25s,box-shadow .25s}
.mk-faq details[open]{border-color:#e6cf84;box-shadow:0 26px 50px -38px rgba(138,101,10,.55)}
.mk-faq summary{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px;cursor:pointer;list-style:none;font-weight:600;font-size:1rem;padding:10px 0}
.mk-faq summary::-webkit-details-marker{display:none}
.mk-faq summary svg{flex:none;color:var(--gd);transition:transform .3s}
.mk-faq details[open] summary svg{transform:rotate(180deg)}
.mk-faq details p{padding:0 0 20px;color:var(--gray);line-height:1.75;animation:mkIn .4s ease both}

/* final cta */
.mk-final-sec{padding:48px 0 64px}
.mk-final{position:relative;overflow:hidden;isolation:isolate;width:min(1140px,100% - 24px);margin-inline:auto;border-radius:32px;color:#fff;background:linear-gradient(155deg,#1d1708,#0a0a0a 60%);text-align:center;padding:44px 22px 40px}
@media(min-width:900px){.mk-final{padding:72px 40px 64px}}
.mk-final-glow{position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(520px 320px at 85% -10%,rgba(201,162,39,.38),transparent 70%),radial-gradient(420px 280px at 0% 110%,rgba(201,162,39,.18),transparent 70%)}
.mk-final-icon{display:block;width:84px;height:84px;margin:0 auto 22px;border-radius:24px;background:#000;box-shadow:0 0 0 3px rgba(240,213,128,.5),0 0 50px rgba(201,162,39,.45);overflow:hidden;animation:mkBob 4.5s ease-in-out infinite alternate}
.mk-final-icon img{width:100%;height:100%;object-fit:cover;display:block}
.mk-final h2{font-family:var(--serif);font-size:clamp(1.75rem,6.2vw,2.9rem);line-height:1.15;font-weight:800;letter-spacing:-.01em;margin-bottom:28px}
.mk-final h2 span{display:block;color:var(--gl)}
.mk-final-note{margin-top:20px;color:rgba(255,255,255,.55);font-size:.82rem;line-height:1.6}

/* footer */
.mk-foot{background:#fff;color:var(--gray);font-size:.9rem;padding:8px 0 32px}
.mk-foot-in{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between}
.mk-foot-links{display:flex;flex-wrap:wrap;gap:6px 22px}
.mk-link{position:relative;display:inline-block;font-weight:600;text-decoration:none;color:var(--gd);padding-bottom:2px;overflow-wrap:anywhere}
.mk-link::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--gold),var(--gl),var(--gold));transform:scaleX(.3);transform-origin:left;transition:transform .35s cubic-bezier(.2,.7,.2,1)}
.mk-link:hover::after,.mk-link:focus-visible::after{transform:scaleX(1)}

/* download progress card */
.mk-dl{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:999999;width:calc(100% - 48px);max-width:400px;display:flex;align-items:center;gap:16px;padding:16px 20px;border-radius:16px;background:#161616;border:1px solid rgba(255,255,255,.1);box-shadow:0 10px 40px rgba(0,0,0,.45);animation:mkDl .35s cubic-bezier(.2,.8,.2,1)}
@keyframes mkDl{from{opacity:0;transform:translate(-50%,16px)}}
.mk-dl-ring{position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;flex:none}
.mk-dl-ring svg:first-child{transform:rotate(-90deg)}
.mk-dl-ring svg:last-child{position:absolute}
.mk-dl-t{font-size:14px;font-weight:700;color:#fff;margin-bottom:4px}
.mk-dl-s{font-size:12px;color:#a0a0a0}

@media(prefers-reduced-motion:reduce){
 .mk-root *,.mk-root *::before,.mk-root *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important}
 .mk-deck,.mk-ring,.mk-final-icon{animation:none!important}
}
`;
