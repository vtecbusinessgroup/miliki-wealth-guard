import { useState } from "react";
import { CheckCircle } from "lucide-react";
import { BottomSheet, inputStyle, goldButton } from "./BottomSheet";
import { useAddWaitlist } from "@/hooks/useMilikiData";
import { notify } from "@/lib/notify";
import { useTheme } from "@/hooks/useTheme";

export type PartnerInfo = {
  name: string;
  avatarText: string;
  avatarBg: string;
  avatarColor: string;
  subtitle: string;
  badgeLabel: string;
  badgeColor: string;
  stats: { label: string; value: string; valueColor: string }[];
  about: string;
  steps: string[];
  features: string[];
  accent: string;
  website: string;
  websiteBtnLabel: string;
  logo?: string;
};

// ── PartnerHeader ─────────────────────────────────────────────────────────────
// Theme-aware: reads its own theme so it renders correctly in both
// light (cream) and dark modes without any extra props.

function PartnerHeader({ p }: { p: PartnerInfo }) {
  const { textPrimary, textMuted } = useTheme();

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: p.avatarBg,
          color: p.avatarColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Inter",
          fontWeight: 700,
          fontSize: p.avatarText.length > 2 ? 13 : 18,
        }}
      >
        {p.logo ? <img src={p.logo} alt={`${p.name} logo`} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} /> : p.avatarText}
      </div>

      {/* Partner name — was hardcoded #FFFFFF */}
      <p style={{ fontFamily: "Inter", fontSize: 16, color: textPrimary, fontWeight: 700, marginTop: 10 }}>
        {p.name}
      </p>

      {/* Subtitle — was hardcoded #A0A0A0 */}
      <p style={{ fontFamily: "Inter", fontSize: 12, color: textMuted, marginTop: 2 }}>
        {p.subtitle}
      </p>

      {/* Badge — uses partner brand color, no change needed */}
      <span
        style={{
          marginTop: 8,
          padding: "4px 12px",
          borderRadius: 999,
          background: `${p.badgeColor}1A`,
          border: `1px solid ${p.badgeColor}55`,
          color: p.badgeColor,
          fontFamily: "Inter",
          fontSize: 10,
          fontWeight: 600,
        }}
      >
        {p.badgeLabel}
      </span>
    </div>
  );
}

// ── SectionLabel ──────────────────────────────────────────────────────────────
// Accepts textMuted as a prop so each modal can pass its own theme value.

function SectionLabel({
  children,
  color,
  style,
}: {
  children: React.ReactNode;
  color: string;
  style?: React.CSSProperties;
}) {
  return (
    <p
      style={{
        fontFamily: "Inter",
        fontSize: 12,
        fontWeight: 700,
        color,
        letterSpacing: 1,
        ...style,
      }}
    >
      {children}
    </p>
  );
}

// ── WaitlistModal ─────────────────────────────────────────────────────────────

export function WaitlistModal({
  open,
  onClose,
  partner,
  interestType,
}: {
  open: boolean;
  onClose: () => void;
  partner: PartnerInfo | null;
  interestType: "create_account" | "invest_now";
}) {
  const [email, setEmail] = useState("");
  const add = useAddWaitlist();
  const { textPrimary, textMuted, mode } = useTheme();
  const isDay = mode === "day";

  if (!partner) return null;

  const isCreate = interestType === "create_account";
  const title = `Waitlist: ${partner.name}`;

  const submit = async () => {
    if (!email.trim() || !email.includes("@")) return notify.warning("Enter a valid email");
    try {
      await add.mutateAsync({ email: email.trim(), partner_name: partner.name, interest_type: interestType });
      setEmail("");
      onClose();
      notify.success(
        isCreate
          ? "You are on the list. We will email you with any news."
          : "You are on the list. We will email you with any news."
      );
    } catch (e: any) {
      notify.warning(e.message ?? "Could not join waitlist");
    }
  };

  // Themed input style: inherit colour tokens so it's readable in both modes.
  const themedInputStyle: React.CSSProperties = {
    ...inputStyle,
    color: textPrimary,
    // Keep existing inputStyle background / border but let placeholder render
    // at the muted colour via the CSS variable below.
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <style>{`
        .miliki-waitlist-input::placeholder { color: ${textMuted}; opacity: 1; }
      `}</style>
      <div style={{ paddingBottom: 16 }}>
        <PartnerHeader p={partner} />

        {/* Primary copy — was hardcoded #FFFFFF */}
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 14,
            color: textPrimary,
            textAlign: "center",
            marginTop: 16,
            lineHeight: 1.5,
          }}
        >
          {isCreate
            ? "Join the waitlist for investing through MILIKI."
            : "Investing from inside MILIKI is coming soon."}
        </p>

        {/* Secondary copy — was hardcoded #A0A0A0 */}
        <p
          style={{
            fontFamily: "Inter",
            fontSize: 12,
            color: textMuted,
            textAlign: "center",
            marginTop: 6,
            lineHeight: 1.6,
            marginBottom: 20,
          }}
        >
          {isCreate
            ? "We will email you if this becomes available. No partnership is confirmed yet."
            : "We will email you if this becomes available. No partnership is confirmed yet."}
        </p>

        <input
          type="email"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="miliki-waitlist-input"
          style={themedInputStyle}
        />
        <button onClick={submit} disabled={add.isPending} style={{ ...goldButton, height: 48, marginTop: 12 }}>
          {add.isPending ? "Saving..." : isCreate ? "Join Waitlist" : "Notify Me"}
        </button>
      </div>
    </BottomSheet>
  );
}

// ── PartnerDetailModal ────────────────────────────────────────────────────────

export function PartnerDetailModal({
  open,
  onClose,
  partner,
  onJoinWaitlist,
}: {
  open: boolean;
  onClose: () => void;
  partner: PartnerInfo | null;
  onJoinWaitlist: () => void;
}) {
  const { textPrimary, textSecondary, textMuted, mode } = useTheme();
  const isDay = mode === "day";

  if (!partner) return null;

  // Stats divider: subtle in dark, slightly more visible in light
  const statsDivider = isDay ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)";

  // MIN. INVEST value: was hardcoded #FFFFFF — use textPrimary so it's
  // readable on light cream background too. Each partner defines its own
  // valueColor for the return / risk columns; we only override the white one.
  const themedStats = partner.stats.map((s) => ({
    ...s,
    valueColor: s.valueColor === "#FFFFFF" ? textPrimary : s.valueColor,
  }));

  return (
    <BottomSheet open={open} onClose={onClose} title={partner.name}>
      <div style={{ paddingBottom: 40 }}>
        <PartnerHeader p={partner} />

        {/* ── Stats row ──────────────────────────────────────────────── */}
        <div style={{ display: "flex", marginTop: 20 }}>
          {themedStats.map((s, i) => (
            <div
              key={s.label}
              style={{
                flex: 1,
                textAlign: "center",
                borderLeft: i > 0 ? `1px solid ${statsDivider}` : "none",
              }}
            >
              {/* Label — was hardcoded #555555 */}
              <p style={{ fontFamily: "Inter", fontSize: 9, color: textMuted, letterSpacing: 1 }}>
                {s.label}
              </p>
              <p style={{ fontFamily: "Inter", fontSize: 14, color: s.valueColor, fontWeight: 700, marginTop: 4 }}>
                {s.value}
              </p>
            </div>
          ))}
        </div>

        <div style={{ height: 1, background: "rgba(212,175,55,0.2)", margin: "16px 0" }} />

        {/* ── About ──────────────────────────────────────────────────── */}
        <SectionLabel color={textMuted}>ABOUT THIS FUND</SectionLabel>
        {/* About text — was hardcoded #D0D0D0 */}
        <p style={{ fontFamily: "Inter", fontSize: 13, color: textSecondary, lineHeight: 1.7, marginTop: 8 }}>
          {partner.about}
        </p>

        {/* ── How it works ───────────────────────────────────────────── */}
        <SectionLabel color={textMuted} style={{ marginTop: 16 }}>HOW TO USE THIS TODAY</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
          {partner.steps.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              {/* Gold numbered circle — brand color, unchanged */}
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                  color: "#0A0A0A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "Inter",
                  fontWeight: 700,
                  fontSize: 12,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              {/* Step text — was hardcoded #FFFFFF */}
              <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, lineHeight: 1.5 }}>{s}</span>
            </div>
          ))}
        </div>

        {/* ── Why this partner ───────────────────────────────────────── */}
        <SectionLabel color={textMuted} style={{ marginTop: 16 }}>
          WHY {partner.name.toUpperCase()}
        </SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
          {partner.features.map((f) => (
            <div key={f} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              {/* Accent checkmark — partner brand color, unchanged */}
              <CheckCircle size={14} color={partner.accent} style={{ flexShrink: 0, marginTop: 3 }} />
              {/* Feature text — was hardcoded #FFFFFF */}
              <span style={{ fontFamily: "Inter", fontSize: 13, color: textPrimary, lineHeight: 1.5 }}>{f}</span>
            </div>
          ))}
        </div>

        <div style={{ height: 1, background: "rgba(212,175,55,0.2)", margin: "16px 0" }} />

        {/* ── Risk disclosure ────────────────────────────────────────── */}
        <SectionLabel color={textMuted}>RISK DISCLOSURE</SectionLabel>
        {/* Disclosure body — was hardcoded #555555 */}
        <p style={{ fontFamily: "Inter", fontSize: 11, color: textSecondary, lineHeight: 1.6, marginTop: 8 }}>
          Figures shown are indicative; confirm them with the provider. MILIKI has no confirmed partnership with this provider yet. Investments carry risk. Returns are not guaranteed and may vary based on market conditions.
          Past performance is not indicative of future results.
        </p>

        {/* ── CTA buttons ────────────────────────────────────────────── */}
        {/* Gold filled button — brand colors, unchanged */}
        <button
          onClick={() => window.open(partner.website, "_blank")}
          style={{
            width: "100%",
            height: 48,
            borderRadius: 12,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            color: "#0A0A0A",
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: 14,
            border: "none",
            marginTop: 16,
            cursor: "pointer",
          }}
        >
          {partner.websiteBtnLabel}
        </button>

        {/* Gold outline button — gold accent, unchanged */}
        <button
          onClick={() => {
            onClose();
            onJoinWaitlist();
          }}
          style={{
            width: "100%",
            height: 44,
            borderRadius: 12,
            background: "transparent",
            border: "1px solid #D4AF37",
            color: "#D4AF37",
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: 14,
            marginTop: 8,
            cursor: "pointer",
          }}
        >
          Join Investment Waitlist
        </button>
      </div>
    </BottomSheet>
  );
}

// ── PARTNERS data ─────────────────────────────────────────────────────────────
// No changes to data — all brand colors remain exactly as defined.

export const PARTNERS: Record<string, PartnerInfo> = {
  etica: {
    logo: "/1782389024011.jpg",
    name: "Etica Capital",
    avatarText: "EC",
    avatarBg: "#1A3A1A",
    avatarColor: "#22C55E",
    subtitle: "Money Market Fund",
    badgeLabel: "Coming soon to MILIKI",
    badgeColor: "#8B6914",
    accent: "#22C55E",
    stats: [
      { label: "ANNUAL RETURN", value: "Varies", valueColor: "#22C55E" },
      { label: "MIN. INVEST",   value: "KES 100",  valueColor: "#FFFFFF" },
      { label: "RISK LEVEL",    value: "Low",       valueColor: "#22C55E" },
    ],
    about:
      "Etica Capital MMF is a CMA-licensed money market fund that invests in low-risk instruments including Treasury Bills, Treasury Bonds, and bank deposits. It offers competitive returns on idle cash while maintaining high liquidity — you can access your funds within 2-3 business days.",
    steps: [
      "Read the current terms on the provider's own website",
      "If it suits you, open an account and invest with them directly",
      "Record it in your MILIKI Portfolio and update its value",
    ],
    features: [
      "Minimum investment of just KES 100",
      "Withdraw funds within 2-3 business days",
      "CMA regulated and audited annually",
      "Returns paid monthly to your account",
    ],
    website: "https://eticacapital.com",
    websiteBtnLabel: "Visit Etica Capital Website",
  },
  oldmutual: {
    logo: "/1782389105336.jpg",
    name: "Old Mutual",
    avatarText: "OM",
    avatarBg: "#1A1A3A",
    avatarColor: "#3B82F6",
    subtitle: "Money Market Fund",
    badgeLabel: "Coming soon to MILIKI",
    badgeColor: "#8B6914",
    accent: "#3B82F6",
    stats: [
      { label: "ANNUAL RETURN", value: "Varies",   valueColor: "#3B82F6" },
      { label: "MIN. INVEST",   value: "KES 1,000", valueColor: "#FFFFFF" },
      { label: "RISK LEVEL",    value: "Low",        valueColor: "#3B82F6" },
    ],
    about:
      "Old Mutual is one of Africa's largest financial services groups with over 175 years of experience. Their Money Market Fund invests in short-term, high-quality debt instruments to deliver stable returns with capital preservation.",
    steps: [
      "Read the current terms on the provider's own website",
      "If it suits you, open an account and invest with them directly",
      "Record it in your MILIKI Portfolio and update its value",
    ],
    features: [
      "Backed by 175+ years of financial expertise",
      "Stable returns with capital preservation focus",
      "CMA regulated and globally trusted",
      "Monthly interest credited to your account",
    ],
    website: "https://oldmutual.co.ke",
    websiteBtnLabel: "Visit Old Mutual Website",
  },
  vuka: {
    logo: "/1782389049135.jpg",
    name: "Vuka by Acorn",
    avatarText: "VK",
    avatarBg: "#1A0F2E",
    avatarColor: "#A884FF",
    subtitle: "Income Real Estate Investment Trust",
    badgeLabel: "Coming soon to MILIKI",
    badgeColor: "#8B6914",
    accent: "#A884FF",
    stats: [
      { label: "ANNUAL RETURN", value: "Varies",   valueColor: "#A884FF" },
      { label: "MIN. INVEST",   value: "KES 2,500", valueColor: "#FFFFFF" },
      { label: "RISK LEVEL",    value: "Medium",     valueColor: "#F59E0B" },
    ],
    about:
      "Vuka is an Income REIT by Acorn Holdings that allows retail investors to own a share of purpose-built student accommodation across Nairobi. Properties include Qwetu and Qejani residences — home to thousands of university students.",
    steps: [
      "Read the current terms on the provider's own website",
      "If it suits you, open an account and invest with them directly",
      "Record it in your MILIKI Portfolio and update its value",
    ],
    features: [
      "Own a share of purpose-built student housing",
      "Diversify your portfolio with real estate",
      "Backed by CMA-regulated Acorn Holdings",
      "Semi-annual income distributions",
    ],
    website: "https://acornholdingsafrica.com",
    websiteBtnLabel: "Visit Acorn Holdings Website",
  },
  nse: {
    name: "Nairobi Securities Exchange",
    avatarText: "NSE",
    avatarBg: "linear-gradient(135deg, #D4AF37, #A8860C)",
    avatarColor: "#0A0A0A",
    subtitle: "Kenya's Stock Market",
    badgeLabel: "Coming soon to MILIKI",
    badgeColor: "#8B6914",
    accent: "#D4AF37",
    stats: [
      { label: "MARKET TYPE", value: "Equities", valueColor: "#D4AF37" },
      { label: "LISTED COS",  value: "60+",      valueColor: "#FFFFFF" },
      { label: "RISK LEVEL",  value: "Variable", valueColor: "#F59E0B" },
    ],
    about:
      "The Nairobi Securities Exchange is Kenya's premier stock exchange, listing over 60 companies across banking, telecoms, energy, manufacturing and more. Well-known listings include Safaricom, KCB, Equity Bank, EABL and Stanbic.",
    steps: [
      "Read the current terms on the provider's own website",
      "If it suits you, open an account and invest with them directly",
      "Record it in your MILIKI Portfolio and update its value",
    ],
    features: [
      "Access to 60+ publicly listed Kenyan companies",
      "Buy blue-chip stocks like Safaricom and KCB",
      "Earn dividends and long-term capital growth",
      "Fully CMA regulated marketplace",
    ],
    website: "https://nse.co.ke",
    websiteBtnLabel: "Visit NSE Website",
  },
};
