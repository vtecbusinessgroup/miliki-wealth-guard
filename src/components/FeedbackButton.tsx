import { useState } from "react";
import { MessageSquare, X, Star } from "lucide-react";
import { notify } from "../lib/notify";
import { useAddFeedback } from "@/hooks/useMilikiData";

const PILLS = [
  "The Design",
  "Wealth Projector",
  "Goals Feature",
  "Portfolio",
  "Easy to Use",
  "Financial Tips",
  "Overall Experience",
];

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState("");
  const add = useAddFeedback();

  const togglePill = (p: string) =>
    setSelected((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]));

  const submit = async () => {
    if (rating === 0) return notify.warning("Please select a rating");
    try {
      await add.mutateAsync({ rating, categories: selected, message: text || undefined });
      setOpen(false);
      setRating(0);
      setSelected([]);
      setText("");
      notify.success("Thank you! Your feedback helps us build better for every Kenyan.");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not send feedback");
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Share Feedback"
        className="miliki-press"
        style={{
          position: "fixed",
          bottom: 80,
          right: 16,
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #D4AF37, #A8860C)",
          boxShadow: "0 4px 16px rgba(212,175,55,0.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "none",
          zIndex: 60,
        }}
      >
        <MessageSquare size={18} color="#000000" strokeWidth={2.25} />
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            zIndex: 100,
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
              padding: 24,
              maxHeight: "85vh",
              overflowY: "auto",
              animation: "slide-up-modal 0.25s ease-out",
              position: "relative",
            }}
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="Close"
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "transparent",
                border: "none",
              }}
            >
              <X size={20} color="#555555" />
            </button>

            <h2
              className="font-display"
              style={{ fontSize: 20, color: "#FFFFFF", fontWeight: 700 }}
            >
              Share Your Feedback
            </h2>
            <p style={{ fontFamily: "Inter", fontSize: 13, color: "#A0A0A0", marginTop: 4 }}>
              Help us build MILIKI better. Your voice shapes the product.
            </p>

            <p style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", marginTop: 20 }}>
              How would you rate MILIKI so far?
            </p>
            <div className="flex items-center justify-center" style={{ gap: 8, marginTop: 10 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  onClick={() => setRating(i)}
                  style={{ background: "transparent", border: "none", padding: 4 }}
                  aria-label={`${i} star${i > 1 ? "s" : ""}`}
                >
                  <Star
                    size={28}
                    color={i <= rating ? "#D4AF37" : "#333333"}
                    fill={i <= rating ? "#D4AF37" : "transparent"}
                    style={{ transition: "color 200ms ease, fill 200ms ease" }}
                  />
                </button>
              ))}
            </div>

            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 16 }}>
              What are you loving?
            </p>
            <div
              className="flex overflow-x-auto hide-scrollbar"
              style={{ gap: 8, marginTop: 8, paddingBottom: 4 }}
            >
              {PILLS.map((p) => {
                const active = selected.includes(p);
                return (
                  <button
                    key={p}
                    onClick={() => togglePill(p)}
                    style={{
                      flex: "0 0 auto",
                      background: active ? "#D4AF37" : "#1A1A1A",
                      border: active ? "1px solid #D4AF37" : "1px solid #2A2A2A",
                      borderRadius: 999,
                      padding: "6px 14px",
                      fontFamily: "Inter",
                      fontSize: 12,
                      color: active ? "#000000" : "#FFFFFF",
                      transition: "all 150ms ease",
                    }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            <p style={{ fontFamily: "Inter", fontSize: 12, color: "#A0A0A0", marginTop: 16 }}>
              Any other thoughts? (optional)
            </p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tell us what you think..."
              style={{
                width: "100%",
                height: 80,
                background: "#1A1A1A",
                border: "1px solid #2A2A2A",
                borderRadius: 12,
                padding: 12,
                color: "#FFFFFF",
                fontFamily: "Inter",
                fontSize: 13,
                marginTop: 8,
                outline: "none",
                resize: "none",
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#D4AF37")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "#2A2A2A")}
            />

            <button
              onClick={submit}
              className="miliki-press"
              style={{
                width: "100%",
                height: 48,
                background: "linear-gradient(135deg, #D4AF37, #A8860C)",
                color: "#000000",
                fontFamily: "Inter",
                fontWeight: 700,
                fontSize: 14,
                borderRadius: 12,
                marginTop: 16,
                border: "none",
              }}
            >
              Submit Feedback
            </button>
          </div>
        </div>
      )}
    </>
  );
}
