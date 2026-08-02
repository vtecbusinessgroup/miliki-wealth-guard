import { useState, useCallback, CSSProperties } from "react";
import { X, FileText } from "lucide-react";
import { notify } from "@/lib/notify";
import { useTheme, Theme } from "@/hooks/useTheme";

// ── Inlined here to avoid circular import from AuthScreen ──────
const makeGoldButton = (isDay: boolean, theme: Theme): CSSProperties => ({
  width: "100%",
  background: isDay
    ? "linear-gradient(135deg, #A8860C 0%, #8B6914 100%)"
    : "linear-gradient(135deg, #D4AF37 0%, #A8860C 100%)",
  border: "none",
  borderRadius: 14,
  padding: "15px 0",
  color: isDay ? "#FFFFFF" : "#0A0A05",
  fontFamily: "Inter, sans-serif",
  fontWeight: 700,
  fontSize: 15,
  cursor: "pointer",
  letterSpacing: "0.02em",
  boxShadow: isDay
    ? "0 4px 16px rgba(139,105,20,0.25)"
    : "0 4px 28px rgba(212,175,55,0.15)",
  transition: "opacity 0.2s ease, transform 0.15s ease",
});

// ── Structured sections for premium rendering ─────────────────
const TERMS_SECTIONS = [
  {
    number: "1",
    title: "ACCEPTANCE OF TERMS",
    content: `By downloading, accessing, or creating an account on the MILIKI Wealth Application ("MILIKI", "the App"), you acknowledge that you have read, understood, and agree to be bound by these Terms of Service ("Terms"), our Privacy Policy, and all applicable laws of the Republic of Kenya. If you do not agree to these Terms, you must not use the App.`,
  },
  {
    number: "2",
    title: "ABOUT MILIKI",
    content: `MILIKI is a personal wealth management application developed, owned, and operated by VTEC Business Group, a company incorporated in Kenya ("VTEC", "we", "us", "our"). MILIKI provides tools for tracking income, expenses, savings goals, budgeting, and a Wealth Projector for simulation. MILIKI connects users to CMA-regulated investment partners for Money Market Funds and I-REITs, but does not hold, receive, manage, or invest your money directly. All investment products accessible through MILIKI are managed exclusively by licensed third-party fund managers regulated by the Capital Markets Authority (CMA) of Kenya.`,
  },
  {
    number: "3",
    title: "ELIGIBILITY",
    content: `To use MILIKI, you must:\n• Be at least 18 years of age\n• Be a resident of the Republic of Kenya\n• Possess the legal capacity to enter into a binding agreement\n• Not have been previously suspended or removed from MILIKI\n\nBy creating an account, you represent and warrant that you meet all eligibility requirements listed above.`,
  },
  {
    number: "4",
    title: "USER ACCOUNT AND SECURITY",
    content: `You are solely responsible for maintaining the confidentiality of your account login credentials, including your password and biometric authentication data. You agree to:\n• Provide accurate, current, and complete information during registration\n• Promptly update your information if it changes\n• Notify us immediately at support@vtecgroup.co.ke if you suspect unauthorized access to your account\n\nVTEC Business Group is not liable for any loss arising from unauthorized use of your account due to your failure to maintain credential confidentiality.`,
  },
  {
    number: "5",
    title: "DATA PROTECTION AND PRIVACY",
    content: `MILIKI processes your personal and financial data in accordance with the Kenya Data Protection Act, 2019 (Act No. 24 of 2019) and the Data Protection (General) Regulations, 2021. Your data is encrypted in transit and at rest using industry-standard protocols.\n\nWe do not sell, rent, or trade your personal data to third parties for marketing purposes. For full details on how we collect, use, store, and protect your data, and your rights as a data subject, please review our Privacy Policy below.`,
  },
  {
    number: "6",
    title: "INVESTMENT INFORMATION DISCLAIMER",
    content: `All content, projections, and financial tools on MILIKI are provided for informational and educational purposes only. Nothing on MILIKI constitutes financial advice, investment advice, or a recommendation to buy or sell any financial instrument.\n\nInvestment products featured on MILIKI (including Money Market Funds and I-REITs) are managed by independent fund managers licensed by the Capital Markets Authority (CMA) of Kenya. Past performance of any investment product does not guarantee future results. VTEC Business Group and MILIKI are not liable for any investment losses incurred through products accessed via the App.`,
  },
  {
    number: "7",
    title: "SUBSCRIPTION PLANS AND PAYMENTS",
    content: `MILIKI offers the following subscription plans:\n\n• Starter (Free — forever): 20 monthly transactions, 2 active savings goals, Basic Wealth Projector, Financial Health Score (view only), and 1 daily wealth tip.\n\n• Wealth Builder (KES 249/month): Everything in Starter, plus 50 monthly transactions, 5 active goals, Advanced Wealth Projector (5-year horizons), Goal Investing, and WhatsApp reminders.\n\n• Financial Free (KES 499/month): Everything in Wealth Builder, plus Unlimited goals & transactions, MILIKI AI personal wealth advisor, Full Portfolio Tracker, Multi-currency portfolio, Family Account, Priority Support, Quarterly IMA courses, Annual Financial Review, Monthly Health Report, and 10-year Advanced Wealth Projector.\n\nTrial Policy: New users are eligible for a 14-day Premium Trial of the Financial Free plan with full feature access. No credit card is required to start the trial. Upon expiry, the account automatically reverts to the Starter plan, though all user data is preserved.\n\nPaid subscriptions are billed monthly. Plans renew automatically unless cancelled at least 24 hours before the renewal date. Refunds for unused subscription periods are processed within 7 business days upon written request to support@vtecgroup.co.ke.`,
  },
  {
    number: "8",
    title: "MILIKI AI (ARTIFICIAL INTELLIGENCE FEATURES)",
    content: `MILIKI AI is an AI-powered financial intelligence engine integrated into the App, utilizing Google's Generative AI. MILIKI AI provides personalized insights, cashflow diagnostics, goal intelligence, and wealth forecasting based on your live financial data. These outputs are automated estimates and do not constitute professional financial, legal, or tax advice. MILIKI AI may produce inaccurate results. Always exercise independent judgment and consult a licensed financial advisor for significant financial decisions.`,
  },
  {
    number: "9",
    title: "PROHIBITED CONDUCT",
    content: `You agree not to:\n• Use MILIKI for any unlawful, fraudulent, or unauthorized purpose\n• Attempt to gain unauthorized access to our systems, servers, or databases\n• Introduce malware, viruses, or harmful code into the App\n• Misrepresent your identity, financial status, or affiliation\n• Use automated tools to scrape, harvest, or extract data from the App\n• Violate any applicable Kenyan law including the Computer Misuse and Cybercrimes Act, 2018\n\nViolation of this clause may result in immediate account termination and potential legal action.`,
  },
  {
    number: "10",
    title: "INTELLECTUAL PROPERTY",
    content: `All content, design, trademarks, logos, software, and features of MILIKI are the exclusive intellectual property of VTEC Business Group. You are granted a limited, non-exclusive, non-transferable license to use the App for personal, non-commercial purposes. You may not copy, reproduce, modify, distribute, or create derivative works from any part of MILIKI without prior written consent from VTEC Business Group.`,
  },
  {
    number: "11",
    title: "LIMITATION OF LIABILITY",
    content: `To the maximum extent permitted by Kenyan law, VTEC Business Group shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of MILIKI, including but not limited to loss of data, loss of income, or investment losses. Our total liability to you for any claim shall not exceed the total subscription fees paid by you in the three months preceding the claim.`,
  },
  {
    number: "12",
    title: "GOVERNING LAW AND DISPUTE RESOLUTION",
    content: `These Terms are governed by and construed in accordance with the laws of the Republic of Kenya. Any dispute arising from these Terms or your use of MILIKI shall first be subject to good-faith negotiation. If unresolved within 30 days, disputes shall be referred to mediation under the Nairobi Centre for International Arbitration (NCIA) Rules before proceeding to litigation in the courts of Kenya.`,
  },
  {
    number: "13",
    title: "AMENDMENTS TO TERMS",
    content: `VTEC Business Group reserves the right to update these Terms at any time. Material changes will be communicated via in-app notification or email at least 14 days before taking effect. Your continued use of MILIKI after the effective date constitutes acceptance of the revised Terms. If you disagree with any changes, you must discontinue use and may request account deletion.`,
  },
  {
    number: "14",
    title: "TERMINATION",
    content: `VTEC Business Group reserves the right to suspend or permanently terminate your account, with or without notice, for violation of these Terms, suspected fraudulent activity, or any conduct that we determine to be harmful to other users or the integrity of the platform. Upon termination, your right to access MILIKI ceases immediately. You may request export of your data prior to termination by contacting support@vtecgroup.co.ke.`,
  },
  {
    number: "15",
    title: "CONTACT INFORMATION",
    content: `VTEC Business Group\nEmail: support@vtecgroup.co.ke\nWhatsApp: +254 116 644 204\nWebsite: vtecgroup.co.ke\nPhysical address: Nairobi, Kenya\n\nFor data protection concerns, contact our Data Protection Officer at: dpo@vtecgroup.co.ke`,
  },
];

export function TermsModal({
  open,
  onAccept,
  onDecline,
  onOpenPrivacy,
}: {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onOpenPrivacy?: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const toggleChecked = useCallback(() => setChecked((c) => !c), []);

  const theme = useTheme();
  const isDay = theme.mode === "day";

  if (!open) return null;

  // ── Derived tokens ────────────────────────────────────────────
  const modalBg         = isDay ? "#FFFFFF" : "#0F0F0F";
  const overlayBg       = isDay ? "rgba(0,0,0,0.65)" : "rgba(0,0,0,0.8)";
  const topBorder       = `1px solid ${isDay ? theme.goldDim : "rgba(212,175,55,0.25)"}`;
  const headerDivider   = `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(212,175,55,0.1)"}`;

  const closeBg         = isDay ? "rgba(0,0,0,0.05)" : "#1A1A1A";
  const closeBorder     = isDay ? "1px solid rgba(0,0,0,0.08)" : "1px solid #2A2A2A";
  const closeIconColor  = isDay ? theme.textMuted : "#555555";

  const iconRingBg      = isDay ? "rgba(0,0,0,0.04)" : "rgba(212,175,55,0.1)";
  const iconRingBorder  = isDay ? "rgba(0,0,0,0.08)" : "rgba(212,175,55,0.2)";
  const numberColor     = isDay ? theme.textMuted : "#D4AF37";

  const sectionTitleColor = theme.gold;
  const bodyTextColor     = theme.textSecondary;

  const privacyBannerBg     = isDay ? "rgba(0,0,0,0.03)" : "rgba(212,175,55,0.05)";
  const privacyBannerBorder = isDay ? "rgba(0,0,0,0.07)" : "rgba(212,175,55,0.15)";

  const checkboxUncheckedBg     = isDay ? "rgba(0,0,0,0.02)" : "#1A1A1A";
  const checkboxUncheckedBorder = isDay ? "1px solid rgba(0,0,0,0.08)" : "1px solid #2A2A2A";
  const checkboxCheckedBg       = isDay ? "rgba(139,105,20,0.06)" : "rgba(212,175,55,0.06)";
  const checkboxCheckedBorder   = isDay ? `1px solid ${theme.goldDim}` : "1px solid rgba(212,175,55,0.3)";
  const checkboxTickBorder      = isDay ? `1px solid ${theme.gold}` : "1px solid #D4AF37";
  const checkboxTickUnchecked   = isDay ? "rgba(0,0,0,0.15)" : "#3A3A3A";

  const declineBorder = isDay ? "1px solid rgba(0,0,0,0.08)" : "1px solid #222222";
  const declineColor  = isDay ? theme.textMuted : "#555555";

  const goldBtn = {
    ...makeGoldButton(isDay, theme),
    height: 50,
    fontSize: 14,
    opacity: checked ? 1 : 0.35,
    cursor: checked ? "pointer" : "not-allowed",
    transition: "opacity 200ms ease",
    touchAction: "manipulation" as const,
  };

  return (
    <div
      onClick={onDecline}
      style={{
        position: "fixed", inset: 0,
        background: overlayBg,
        zIndex: 120,
        display: "flex", alignItems: "flex-end", justifyContent: "center",
        animation: "soft-fade-in 0.2s ease-out",
        transition: "background 0.25s ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 430,
          background: modalBg,
          borderTopLeftRadius: 24, borderTopRightRadius: 24,
          borderTop: topBorder,
          padding: "0 0 24px 0",
          maxHeight: "90vh",
          display: "flex", flexDirection: "column",
          animation: "slide-up-modal 0.25s ease-out",
          position: "relative",
        }}
      >
        {/* Header */}
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          padding: "24px 20px 16px",
          borderBottom: headerDivider,
          position: "relative",
        }}>
          <button
            onClick={onDecline}
            style={{
              position: "absolute", top: 16, right: 16,
              background: closeBg, border: closeBorder,
              borderRadius: "50%", width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={16} color={closeIconColor} />
          </button>

          <div style={{
            width: 48, height: 48, borderRadius: "50%",
            background: isDay ? "rgba(139,105,20,0.08)" : "rgba(212,175,55,0.1)",
            border: `1px solid ${isDay ? "rgba(139,105,20,0.2)" : "rgba(212,175,55,0.2)"}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: 12,
          }}>
            <FileText size={22} color={theme.gold} strokeWidth={1.5} />
          </div>

          <h2 className="font-display" style={{ fontSize: 22, color: theme.textPrimary, fontWeight: 700 }}>
            Terms of Service
          </h2>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 4 }}>
            MILIKI by VTEC Business Group · Last updated June 2026
          </p>
        </div>

        {/* Scrollable content */}
        <div style={{
          flex: 1, overflowY: "auto",
          padding: "16px 20px 32px",
          WebkitOverflowScrolling: "touch",
        }}>
          {TERMS_SECTIONS.map((section, index) => (
            <div key={section.number} style={{ marginBottom: 20, animation: `fadeSlideUp 0.4s ease ${0.05 * index}s both` }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 10, marginBottom: 8,
              }}>
                <div style={{
                  width: 24, height: 24, borderRadius: "50%",
                  background: iconRingBg,
                  border: `1px solid ${iconRingBorder}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <span style={{ fontFamily: "Inter", fontSize: 9, color: numberColor, fontWeight: 700 }}>
                    {section.number}
                  </span>
                </div>
                <p style={{ fontFamily: "Inter", fontSize: 11, color: sectionTitleColor, fontWeight: 700, letterSpacing: 1 }}>
                  {section.title}
                </p>
              </div>
              <p style={{
                fontFamily: "Inter", fontSize: 12, color: bodyTextColor,
                lineHeight: 1.75, whiteSpace: "pre-line",
                paddingLeft: 34,
              }}>
                {section.content}
              </p>
            </div>
          ))}

          {/* Privacy policy link */}
          {onOpenPrivacy && (
            <div style={{
              background: privacyBannerBg,
              border: `1px solid ${privacyBannerBorder}`,
              borderRadius: 12, padding: "12px 14px", marginTop: 8,
            }}>
              <p style={{ fontFamily: "Inter", fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>
                By accepting these Terms, you also agree to our{" "}
                <button
                  onClick={onOpenPrivacy}
                  style={{
                    background: "none", border: "none", padding: 0,
                    fontFamily: "Inter", fontSize: 12, color: theme.gold,
                    fontWeight: 600, cursor: "pointer", textDecoration: "underline",
                    textUnderlineOffset: 3,
                  }}
                >
                  Privacy Policy
                </button>
                , which governs how we collect and process your personal data under Kenya's Data Protection Act, 2019.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: "16px 20px 0" }}>
          {/* Checkbox */}
          <div
            role="checkbox"
            aria-checked={checked}
            tabIndex={0}
            onClick={toggleChecked}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleChecked(); }
            }}
            style={{
              display: "flex", alignItems: "flex-start", gap: 10,
              cursor: "pointer", marginBottom: 14,
              padding: "10px 12px",
              background: checked ? checkboxCheckedBg : checkboxUncheckedBg,
              border: checked ? checkboxCheckedBorder : checkboxUncheckedBorder,
              borderRadius: 12,
              transition: "all 0.2s ease",
              touchAction: "manipulation",
              WebkitTapHighlightColor: "transparent",
              userSelect: "none",
            }}
          >
            <span style={{
              width: 20, height: 20, flexShrink: 0, borderRadius: 4,
              border: checked ? checkboxTickBorder : `1px solid ${checkboxTickUnchecked}`,
              background: checked
                ? (isDay ? "linear-gradient(135deg, #A8860C, #8B6914)" : "linear-gradient(135deg, #D4AF37, #A8860C)")
                : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: isDay ? "#FFFFFF" : "#0A0A0A", fontSize: 12, fontWeight: 700, marginTop: 1,
              transition: "background 120ms ease, border-color 120ms ease",
            }}>
              {checked ? "✓" : ""}
            </span>
            <span style={{ fontFamily: "Inter", fontSize: 12, color: isDay ? theme.textPrimary : "#FFFFFF", lineHeight: 1.5 }}>
              I have read and agree to the{" "}
              <span style={{ color: theme.gold, fontWeight: 600 }}>Terms of Service</span>
              {" "}and{" "}
              <span style={{ color: theme.gold, fontWeight: 600 }}>Privacy Policy</span>
            </span>
          </div>

          <button
            onClick={() => {
              if (!checked) {
                notify.info("You must accept the Terms of Service to create an account");
                return;
              }
              onAccept();
            }}
            disabled={!checked}
            style={goldBtn}
          >
            Accept & Continue
          </button>
          <button
            onClick={onDecline}
            style={{
              width: "100%", height: 50, borderRadius: 12,
              background: "transparent", border: declineBorder,
              color: declineColor, fontFamily: "Inter", fontWeight: 600,
              fontSize: 13, marginTop: 8, cursor: "pointer",
              touchAction: "manipulation",
            }}
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
