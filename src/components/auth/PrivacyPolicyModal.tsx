import { Shield, X, Lock, Eye, Database, UserCheck, Globe, Mail } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

const PRIVACY_SECTIONS = [
  {
    number: "1",
    title: "INTRODUCTION AND IDENTITY OF DATA CONTROLLER",
    icon: Shield,
    content: `VTEC Business Group ("VTEC", "we", "us", "our") is the Data Controller responsible for your personal data collected through the MILIKI Wealth Application ("MILIKI", "the App").\n\nThis Privacy Policy is issued in compliance with the Kenya Data Protection Act, 2019 (Act No. 24 of 2019), the Data Protection (General) Regulations, 2021, and the Data Protection (Registration of Data Controllers and Data Processors) Regulations, 2021.\n\nData Protection Officer: dpo@vtecgroup.co.ke\nPhysical address: Nairobi, Kenya`,
  },
  {
    number: "2",
    title: "PERSONAL DATA WE COLLECT",
    icon: Database,
    content: `We collect the following categories of personal data:\n\nIdentity Data:\n• Full name\n• Date of birth (for age verification)\n• National ID number (optional, for enhanced verification)\n\nContact Data:\n• Email address\n• Mobile phone number\n\nFinancial Data:\n• Income records you enter manually\n• Expense and transaction records\n• Savings goals and progress\n• Asset values you record\n• M-Pesa SMS data (only if you use the M-Pesa Sync feature). We parse the SMS locally on your device to auto-categorize expenses. We do NOT store the raw text of your M-Pesa messages; only the structured transaction data is recorded.\n\nMILIKI AI Data:\n• MILIKI AI Conversation History (your chats with MILIKI AI are processed and stored temporarily for up to 90 days)\n\nTechnical Data:\n• Device type and operating system\n• App usage patterns and session data\n• IP address and browser type\n• Crash reports and performance diagnostics\n\nWe do not collect:\n• Your actual bank account credentials\n• M-Pesa PIN or passwords\n• Biometric data stored on our servers (biometric authentication is processed locally on your device)`,
  },
  {
    number: "3",
    title: "LAWFUL BASIS FOR PROCESSING",
    icon: UserCheck,
    content: `Under Section 30 of the Kenya Data Protection Act, 2019, we process your personal data on the following lawful bases:\n\n• Contractual Necessity: Processing required to provide you with MILIKI's core services as outlined in our Terms of Service\n\n• Consent: Processing based on your explicit consent, which you may withdraw at any time without affecting the lawfulness of prior processing\n\n• Legitimate Interests: Processing necessary for fraud prevention, security monitoring, and service improvement, where such interests are not overridden by your fundamental rights\n\n• Legal Obligation: Processing required to comply with applicable Kenyan laws and regulatory requirements`,
  },
  {
    number: "4",
    title: "HOW WE USE YOUR DATA",
    icon: Eye,
    content: `We use your personal data for the following purposes:\n\n• To create and manage your MILIKI account\n• To provide budgeting, goal tracking, and wealth analysis tools\n• To generate AI-powered financial insights through MILIKI AI\n• To process subscription payments via M-Pesa\n• To send transactional notifications and service updates\n• To improve the App's features and user experience\n• To detect and prevent fraud, unauthorized access, and security incidents\n• To comply with applicable laws, regulations, and court orders\n• To respond to your support requests\n\nWe will not use your data for automated decision-making that produces legal or similarly significant effects without your explicit consent.`,
  },
  {
    number: "5",
    title: "M-PESA SMS DATA",
    icon: Lock,
    content: `If you enable the M-Pesa Sync feature on Wealth Builder or Financial Free plans, MILIKI may request permission to read M-Pesa confirmation SMS messages from your device.\n\n• This data is processed solely for the purpose of auto-importing your M-Pesa transactions\n• SMS content is parsed locally on your device where possible\n• We do not store the raw text of your SMS messages on our servers\n• M-Pesa Sync requires your explicit consent and can be revoked at any time in your device settings\n• We do not access any SMS messages other than M-Pesa transaction confirmations`,
  },
  {
    number: "6",
    title: "DATA SHARING AND THIRD PARTIES",
    icon: Globe,
    content: `We do not sell your personal data to third parties.\n\nWe may share your data with:\n\nService Providers:\n• Supabase (database and authentication infrastructure) — processes data under our instructions\n• Resend (transactional email delivery)\n• Google Gemini API (MILIKI AI engine — anonymized financial context only)\n• Cloudflare (hosting and security infrastructure)\n\nRegulated Investment Partners:\nIf you join the waitlist or create an investment account with partners such as Etica Capital, Old Mutual, or Vuka by Acorn, we will share only the necessary data (Name, Email, Phone) to facilitate waitlist registration or account creation, subject to your explicit consent.\n\nLegal Authorities:\nWe may disclose your data to the Office of the Data Protection Commissioner (ODPC), courts, or other government authorities when required by law or a lawful court order.\n\nAll third-party service providers are bound by data processing agreements requiring them to protect your data in accordance with applicable laws.`,
  },
  {
    number: "7",
    title: "DATA RETENTION",
    icon: Database,
    content: `We retain your personal data for as long as necessary to fulfill the purposes outlined in this Policy, subject to the following:\n\n• Account Data: Retained for the duration of your account and for 5 years after account deletion to meet legal and regulatory obligations\n• Transaction Records: Retained for 7 years in compliance with Kenya's tax and financial record-keeping requirements\n• MILIKI AI Conversation History: Retained for 90 days, unless you manually delete your entire conversation history via the MILIKI AI tab\n• Technical Logs: Retained for 12 months\n\nUpon expiry of the retention period, your data will be securely deleted or anonymized.`,
  },
  {
    number: "8",
    title: "YOUR RIGHTS AS A DATA SUBJECT",
    icon: UserCheck,
    content: `Under the Kenya Data Protection Act, 2019, you have the following rights:\n\n• Right of Access: Request a copy of the personal data we hold about you\n• Right to Rectification: Request correction of inaccurate or incomplete data\n• Right to Erasure: Request deletion of your personal data, subject to legal retention obligations\n• Right to Restriction: Request that we limit the processing of your data\n• Right to Data Portability: Receive your data in a structured, commonly used format\n• Right to Object: Object to processing based on legitimate interests\n• Right to Withdraw Consent: Withdraw consent at any time for consent-based processing\n• Right to Lodge a Complaint: File a complaint with the Office of the Data Protection Commissioner (ODPC) at odpc.go.ke\n\nTo exercise any of these rights, contact us at:\ndpo@vtecgroup.co.ke\n\nWe will respond within 21 days as required by the Data Protection (Complaints Handling Procedure and Enforcement) Regulations, 2021.`,
  },
  {
    number: "9",
    title: "DATA SECURITY",
    icon: Lock,
    content: `We implement the following technical and organizational security measures:\n\n• AES-256 encryption for data at rest\n• TLS 1.3 encryption for all data in transit\n• Row-Level Security (RLS) on our database ensuring each user can only access their own data\n• Multi-factor authentication options including biometric sign-in\n• Regular security audits and penetration testing\n• Strict employee access controls on a need-to-know basis\n• Incident response procedures compliant with Section 43 of the Data Protection Act, 2019\n\nIn the event of a personal data breach that poses a risk to your rights and freedoms, we will notify you and the ODPC within 72 hours of becoming aware of the breach.`,
  },
  {
    number: "10",
    title: "CROSS-BORDER DATA TRANSFERS",
    icon: Globe,
    content: `Some of our service providers (including Supabase and Cloudflare) may process your data outside Kenya. Where such transfers occur, we ensure adequate safeguards are in place in accordance with Section 48 of the Kenya Data Protection Act, 2019, including:\n\n• Standard Contractual Clauses approved by the ODPC\n• Data processing agreements with equivalent data protection standards\n\nGoogle Gemini API processes anonymized user prompts in the US. We ensure Standard Contractual Clauses (SCCs) are in place with Google to protect your data.\n\nWe do not transfer your data to countries without adequate data protection frameworks without implementing appropriate safeguards.`,
  },
  {
    number: "11",
    title: "CHILDREN'S PRIVACY",
    icon: Shield,
    content: `MILIKI is not intended for use by persons under the age of 18. We do not knowingly collect personal data from minors. If you believe we have inadvertently collected data from a person under 18, please contact us immediately at support@vtecgroup.co.ke and we will delete such data promptly.`,
  },
  {
    number: "12",
    title: "COOKIES AND TRACKING",
    icon: Eye,
    content: `As a mobile-first Progressive Web Application (PWA), MILIKI uses minimal tracking technologies:\n\n• Session tokens: Used to maintain your authenticated session (essential, cannot be disabled)\n• Local storage: Used to store your preferences and app state locally on your device\n• Analytics: We use anonymized, aggregated analytics to improve the App. No personally identifiable information is used for analytics purposes.\n\nWe do not use advertising cookies or cross-site tracking technologies.`,
  },
  {
    number: "13",
    title: "CHANGES TO THIS PRIVACY POLICY",
    content: `We may update this Privacy Policy periodically to reflect changes in our practices, technology, legal requirements, or other factors. Material changes will be communicated via in-app notification or email at least 14 days before taking effect. The "Last updated" date at the top of this Policy reflects the most recent revision.\n\nYour continued use of MILIKI after the effective date constitutes your acceptance of the updated Policy. If you disagree with any changes, you may request account deletion.`,
  },
  {
    number: "14",
    title: "CONTACT AND COMPLAINTS",
    icon: Mail,
    content: `For any privacy-related queries, requests, or complaints:\n\nData Protection Officer\nVTEC Business Group\nEmail: dpo@vtecgroup.co.ke\nGeneral Support: support@vtecgroup.co.ke\nWhatsApp: +254 116 644 204\nWebsite: vtecgroup.co.ke\nNairobi, Kenya\n\nIf you are dissatisfied with our response, you have the right to lodge a complaint with the:\n\nOffice of the Data Protection Commissioner (ODPC)\nWebsite: odpc.go.ke\nEmail: info@odpc.go.ke`,
  },
];

export function PrivacyPolicyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const isDay = theme.mode === "day";

  if (!open) return null;

  // ── Derived tokens ────────────────────────────────────────────
  const modalBg        = isDay ? "#FFFFFF" : "#0F0F0F";
  const overlayBg      = isDay ? "rgba(0,0,0,0.65)" : "rgba(0,0,0,0.8)";
  const headerDivider  = `1px solid ${isDay ? "rgba(0,0,0,0.06)" : "rgba(34,197,94,0.1)"}`;

  const closeBg        = isDay ? "rgba(0,0,0,0.05)" : "#1A1A1A";
  const closeBorder    = isDay ? "1px solid rgba(0,0,0,0.08)" : "1px solid #2A2A2A";
  const closeIconColor = isDay ? theme.textMuted : "#555555";

  const badgeBg        = isDay ? "rgba(34,197,94,0.06)" : "rgba(34,197,94,0.08)";
  const badgeBorder    = "rgba(34,197,94,0.2)";

  const iconRingBg     = isDay ? "rgba(0,0,0,0.04)" : "rgba(34,197,94,0.08)";
  const iconRingBorder = isDay ? "rgba(0,0,0,0.08)" : "rgba(34,197,94,0.15)";
  const numberColor    = isDay ? theme.textMuted : "#22C55E";

  const bodyTextColor  = theme.textSecondary;

  const footerBg     = isDay ? "rgba(0,0,0,0.02)" : "rgba(34,197,94,0.04)";
  const footerBorder = isDay ? "rgba(0,0,0,0.06)" : "rgba(34,197,94,0.12)";

  const closeBtnBg     = isDay
    ? "rgba(0,0,0,0.04)"
    : "linear-gradient(135deg, rgba(34,197,94,0.15), rgba(34,197,94,0.08))";
  const closeBtnBorder = isDay ? "rgba(0,0,0,0.08)" : "rgba(34,197,94,0.25)";
  const closeBtnColor  = isDay ? theme.textPrimary : "#22C55E";

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: overlayBg,
        zIndex: 130,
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
          borderTop: `1px solid ${isDay ? "rgba(34,197,94,0.2)" : "rgba(34,197,94,0.15)"}`,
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
            onClick={onClose}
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
            background: isDay ? "rgba(34,197,94,0.08)" : "rgba(34,197,94,0.1)",
            border: `1px solid ${isDay ? "rgba(34,197,94,0.2)" : "rgba(34,197,94,0.2)"}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: 12,
          }}>
            <Shield size={22} color="#22C55E" strokeWidth={1.5} />
          </div>

          <h2 className="font-display" style={{ fontSize: 22, color: theme.textPrimary, fontWeight: 700 }}>
            Privacy Policy
          </h2>
          <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, marginTop: 4 }}>
            MILIKI by VTEC Business Group · Last updated June 2026
          </p>

          {/* DPA compliance badge */}
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            marginTop: 10,
            background: badgeBg,
            border: `1px solid ${badgeBorder}`,
            borderRadius: 999, padding: "4px 12px",
          }}>
            <Shield size={13} color="#22C55E" />
            <span style={{ fontFamily: "Inter", fontSize: 10, color: "#22C55E", fontWeight: 600, letterSpacing: 0.5 }}>
              Compliant with Kenya Data Protection Act, 2019
            </span>
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{
          flex: 1, overflowY: "auto",
          padding: "16px 20px 32px",
          WebkitOverflowScrolling: "touch",
        }}>
          {PRIVACY_SECTIONS.map((section, index) => (
            <div key={section.number} style={{ marginBottom: 22, animation: `fadeSlideUp 0.4s ease ${0.05 * index}s both` }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 10, marginBottom: 8,
              }}>
                <div style={{
                  width: 24, height: 24, borderRadius: 8,
                  background: iconRingBg,
                  border: `1px solid ${iconRingBorder}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <span style={{ fontFamily: "Inter", fontSize: 9, color: numberColor, fontWeight: 700 }}>
                    {section.number}
                  </span>
                </div>
                <p style={{
                  fontFamily: "Inter", fontSize: 11,
                  color: "#22C55E", fontWeight: 700, letterSpacing: 0.8,
                }}>
                  {section.title}
                </p>
              </div>
              <p style={{
                fontFamily: "Inter", fontSize: 12, color: bodyTextColor,
                lineHeight: 1.75, whiteSpace: "pre-line",
                paddingLeft: 36,
              }}>
                {section.content}
              </p>
            </div>
          ))}

          {/* ODPC footer */}
          <div style={{
            background: footerBg,
            border: `1px solid ${footerBorder}`,
            borderRadius: 12, padding: "14px 16px", marginTop: 8,
          }}>
            <p style={{ fontFamily: "Inter", fontSize: 11, color: theme.textMuted, lineHeight: 1.7 }}>
              This Privacy Policy was drafted in accordance with the{" "}
              <span style={{ color: "#22C55E", fontWeight: 600 }}>
                Kenya Data Protection Act, 2019 (Act No. 24 of 2019)
              </span>
              {" "}and its associated regulations. VTEC Business Group is committed to registering as a Data Controller with the Office of the Data Protection Commissioner (ODPC) as required by law.
            </p>
          </div>
        </div>

        {/* Close button */}
        <div style={{ padding: "16px 20px 0" }}>
          <button
            onClick={onClose}
            style={{
              width: "100%", height: 50, borderRadius: 12,
              background: "transparent",
              border: `1px solid ${isDay ? "rgba(0,0,0,0.08)" : "#222222"}`,
              color: theme.textMuted, fontFamily: "Inter", fontWeight: 600,
              fontSize: 13, cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
