import { useRef, useState } from "react";

// The digit-box UI from OtpVerification.tsx, pulled out into a shared
// primitive so every code-entry moment in the app (signup, account
// deletion, email change) looks and behaves identically. OtpVerification
// itself is left untouched — it is wired specifically to Supabase's
// native signup OTP flow and shouldn't be repurposed for actions that
// need a different backend call.
export function CodeInput({
  onComplete,
  disabled,
}: {
  onComplete: (code: string) => void;
  disabled?: boolean;
}) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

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
      if (full.length === 6) onComplete(full);
    }
  };

  const onKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d}
          disabled={disabled}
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
            opacity: disabled ? 0.5 : 1,
          }}
        />
      ))}
    </div>
  );
}
