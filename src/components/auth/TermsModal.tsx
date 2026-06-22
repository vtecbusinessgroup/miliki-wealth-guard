import { useState, useCallback } from "react";
import { Crown, X } from "lucide-react";
import { notify } from "@/lib/notify";

const TERMS_TEXT = `MILIKI WEALTH APP — TERMS OF SERVICE
Last updated: June 2026

1. ACCEPTANCE OF TERMS
By creating an account on MILIKI, you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree, please do not use the app.

2. ABOUT MILIKI
MILIKI is a personal wealth management application developed and operated by VTEC Business Group. MILIKI helps users track income, expenses, savings goals, and investments. MILIKI does not hold, manage, or invest your money directly.

3. ELIGIBILITY
You must be at least 18 years old and a resident of Kenya to use MILIKI. By creating an account, you confirm that you meet these requirements.

4. USER ACCOUNT
You are responsible for maintaining the confidentiality of your account credentials. You agree to provide accurate and complete information when creating your account. VTEC Business Group reserves the right to suspend accounts that violate these terms.

5. DATA AND PRIVACY
Your personal and financial data is encrypted and stored securely on our servers. MILIKI never sells your personal data to third parties. You may request deletion of your data by contacting support@vtecgroup.co.ke.

6. INVESTMENT INFORMATION
Content on MILIKI is for informational purposes only and does not constitute financial advice. Investment products featured in MILIKI are managed by licensed third-party fund managers regulated by the Capital Markets Authority (CMA) of Kenya. MILIKI is not liable for investment losses.

7. SUBSCRIPTIONS AND PAYMENTS
Premium and Pro plans are billed monthly via M-Pesa. Subscriptions renew automatically until cancelled. Refunds are processed within 7 business days upon request.

8. PROHIBITED CONDUCT
You may not use MILIKI for any unlawful purpose, attempt to gain unauthorized access to our systems, or misrepresent your identity or financial information.

9. TERMINATION
VTEC Business Group reserves the right to terminate your account for violation of these terms without prior notice.

10. CONTACT US
VTEC Business Group
Email: support@vtecgroup.co.ke
WhatsApp: +254 116 644 204
Website: vtecgroup.co.ke`;

export function TermsModal({
  open,
  onAccept,
  onDecline,
}: {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const [checked, setChecked] = useState(false);

  // Single toggle function, no competing handlers, no closures recreated unnecessarily
  const toggleChecked = useCallback(() => {
    setChecked((c) => !c);
  }, []);

  if (!open) return null;

  return (
    <div
      onClick={onDecline}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        zIndex: 120,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        animation: "soft-fade-in 0.2s ease-out",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 430,
          background: "#111111",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          borderTop: "1px solid rgba(212,175,55,0.2)",
          padding: "24px 20px",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          animation: "slide-up-modal 0.25s ease-out",
          position: "relative",
        }}
      >
        <button
          onClick={onDecline}
          aria-label="Close"
          style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", zIndex: 2 }}
        >
          <X size={20} color="#555555" />
        </button>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 16 }}>
          <Crown size={24} color="#D4AF37" />
          <h2
            className="font-display"
            style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 8 }}
          >
            Terms of Service
          </h2>
          <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 4 }}>
            MILIKI by VTEC Business Group
          </p>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            background: "#0A0A0A",
            border: "1px solid #1A1A1A",
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
            WebkitOverflowScrolling: "touch",
          }}
        >
          <pre
            style={{
              fontFamily: "Inter",
              fontSize: 13,
              color: "#D0D0D0",
              lineHeight: 1.7,
              whiteSpace: "pre-wrap",
              margin: 0,
            }}
          >
            {TERMS_TEXT}
          </pre>
        </div>

        {/*
          Fix: this whole row is now ONE button-like element with ONE onClick.
          - touchAction: manipulation kills the ~300ms mobile tap delay
          - WebkitTapHighlightColor removes the gray flash that can make taps feel laggy
          - The hit area is the full row (44px+ tall), not just the 20px box
          - No more nested onClick on the span, span, and hidden input fighting each other
        */}
        <div
          role="checkbox"
          aria-checked={checked}
          tabIndex={0}
          onClick={toggleChecked}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleChecked();
            }
          }}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            cursor: "pointer",
            marginBottom: 12,
            padding: "8px 4px",
            margin: "-8px -4px 4px -4px",
            touchAction: "manipulation",
            WebkitTapHighlightColor: "transparent",
            userSelect: "none",
          }}
        >
          <span
            style={{
              width: 20,
              height: 20,
              flexShrink: 0,
              borderRadius: 6,
              border: checked ? "1px solid #D4AF37" : "1px solid #2A2A2A",
              background: checked ? "linear-gradient(135deg, #D4AF37, #A8860C)" : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#0A0A0A",
              fontSize: 12,
              fontWeight: 700,
              marginTop: 1,
              transition: "background 120ms ease, border-color 120ms ease",
            }}
          >
            {checked ? "✓" : ""}
          </span>
          <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", lineHeight: 1.4 }}>
            I have read and agree to the Terms of Service and Privacy Policy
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
          style={{
            width: "100%",
            height: 52,
            borderRadius: 12,
            background: "linear-gradient(135deg, #D4AF37, #A8860C)",
            color: "#0A0A0A",
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: 14,
            border: "none",
            opacity: checked ? 1 : 0.4,
            cursor: checked ? "pointer" : "not-allowed",
            transition: "opacity 200ms ease",
            touchAction: "manipulation",
          }}
        >
          Accept & Continue
        </button>
        <button
          onClick={onDecline}
          style={{
            width: "100%",
            height: 44,
            borderRadius: 12,
            background: "transparent",
            border: "1px solid #333333",
            color: "#555555",
            fontFamily: "Inter",
            fontWeight: 600,
            fontSize: 13,
            marginTop: 8,
            cursor: "pointer",
            touchAction: "manipulation",
          }}
        >
          Decline
        </button>
      </div>
    </div>
  );
}
