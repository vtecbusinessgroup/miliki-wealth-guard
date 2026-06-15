import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { goldButton } from "../modals/BottomSheet";

export function OtpVerification({
  email,
  fullName,
  onBack,
  onVerified,
}: {
  email: string;
  fullName: string;
  onBack: () => void;
  onVerified: () => void;
}) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[i] = clean;
      return next;
    });
    if (clean && i < 5) refs.current[i + 1]?.focus();
    if (clean && i === 5) {
      const full = [...digits.slice(0, 5), clean].join("");
      if (full.length === 6) void verify(full);
    }
  };

  const onKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const firstName = fullName.split(" ")[0] || "there";

  const verify = async (codeArg?: string) => {
    const token = codeArg ?? digits.join("");
    if (token.length !== 6) return notify.warning("Enter the 6-digit code");
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "signup" as any,
      });
      if (error) throw error;
      notify.success(`Welcome to MILIKI, ${firstName}! Your account is verified.`);
      onVerified();
    } catch (e: any) {
      notify.warning("Invalid or expired code. Please try again.");
      setDigits(["", "", "", "", "", ""]);
      refs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      const { error } = await (supabase.auth as any).resend({ type: "signup", email });
      if (error) throw error;
      setSeconds(60);
      notify.success("New code sent");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not resend code");
    }
  };

  return (
    <div className="flex flex-col">
      <button
        onClick={onBack}
        aria-label="Back"
        style={{ background: "transparent", border: "none", marginBottom: 12, alignSelf: "flex-start" }}
      >
        <ArrowLeft size={22} color="#D4AF37" />
      </button>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 16 }}>
        <MailCheck size={48} color="#D4AF37" strokeWidth={1.5} />
        <h2
          className="font-display"
          style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 12, textAlign: "center" }}
        >
          Check Your Email
        </h2>
        <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 8, textAlign: "center" }}>
          We sent a 6-digit verification code to:
        </p>
        <p style={{ fontFamily: "Inter", fontSize: 14, color: "#D4AF37", fontWeight: 700, marginTop: 4 }}>
          {email}
        </p>
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16 }}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            inputMode="numeric"
            maxLength={1}
            style={{
              width: 44,
              height: 52,
              background: "#1A1A1A",
              border: `1px solid ${d ? "#D4AF37" : "#2A2A2A"}`,
              borderRadius: 10,
              color: "#FFFFFF",
              fontFamily: "Inter",
              fontSize: 20,
              fontWeight: 700,
              textAlign: "center",
              outline: "none",
            }}
          />
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
        {seconds > 0 ? (
          <span style={{ fontFamily: "Inter", fontSize: 12, color: "#555555" }}>Resend in {seconds}s</span>
        ) : (
          <button
            onClick={resend}
            style={{
              background: "transparent",
              border: "none",
              color: "#D4AF37",
              fontFamily: "Inter",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Resend Code
          </button>
        )}
      </div>

      <button
        onClick={() => verify()}
        disabled={loading}
        style={{ ...goldButton, height: 52, marginTop: 20 }}
      >
        {loading ? "Verifying..." : "Verify My Account"}
      </button>

      <p
        style={{
          fontFamily: "Inter",
          fontSize: 11,
          color: "#555555",
          textAlign: "center",
          lineHeight: 1.5,
          marginTop: 16,
        }}
      >
        Didn't receive the email? Check your spam folder or contact support@vtecgroup.co.ke
      </p>
    </div>
  );
}
