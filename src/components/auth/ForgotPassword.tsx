import { useState } from "react";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { inputStyle, labelStyle, goldButton } from "../modals/BottomSheet";

export function ForgotPassword({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async () => {
    if (!email.trim() || !email.includes("@")) return notify.warning("Enter a valid email");
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
    } catch (e: any) {
      notify.warning(e.message ?? "Could not send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={onBack}
        aria-label="Back"
        style={{ background: "transparent", border: "none", marginBottom: 12, alignSelf: "flex-start" }}
      >
        <ArrowLeft size={22} color="#D4AF37" />
      </button>

      {!sent ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <KeyRound size={48} color="#D4AF37" strokeWidth={1.5} />
          <h2
            className="font-display"
            style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 12, textAlign: "center" }}
          >
            Reset Password
          </h2>
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 13,
              color: "#A0A0A0",
              textAlign: "center",
              lineHeight: 1.6,
              marginTop: 8,
              marginBottom: 24,
            }}
          >
            Enter your email address and we will send you a password reset link.
          </p>
          <div style={{ width: "100%" }}>
            <label style={labelStyle}>Email</label>
            <input
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
            <button onClick={send} disabled={loading} style={{ ...goldButton, height: 52 }}>
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <MailCheck size={48} color="#D4AF37" strokeWidth={1.5} />
          <h2
            className="font-display"
            style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 12, textAlign: "center" }}
          >
            Reset Link Sent
          </h2>
          <p
            style={{
              fontFamily: "Inter",
              fontSize: 13,
              color: "#A0A0A0",
              textAlign: "center",
              lineHeight: 1.6,
              marginTop: 8,
            }}
          >
            We sent a password reset link to <span style={{ color: "#D4AF37" }}>{email}</span>. Click the link in your email to set a new password.
          </p>
          <button
            onClick={onBack}
            style={{
              background: "transparent",
              border: "none",
              color: "#D4AF37",
              fontFamily: "Inter",
              fontSize: 14,
              fontWeight: 700,
              marginTop: 24,
              cursor: "pointer",
            }}
          >
            Back to Sign In
          </button>
        </div>
      )}
    </div>
  );
}
