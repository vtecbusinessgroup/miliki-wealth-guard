import { Smartphone, CheckCircle, Crown } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { BottomSheet } from "./BottomSheet";
import { notify } from "@/lib/notify";

export function MpesaSyncModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const features = [
    "Detects income and expense SMS instantly",
    "Auto-categorizes M-Pesa transactions",
    "Works with Lipa Na M-Pesa, Send Money and Receive Money",
  ];

  return (
    <BottomSheet open={open} onClose={onClose} title="M-Pesa Auto-Sync">
      <div style={{ paddingBottom: 40 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <Smartphone size={48} color="#D4AF37" strokeWidth={1.5} />
        </div>
        <h3
          style={{
            fontFamily: "Inter",
            fontSize: 18,
            color: "#FFFFFF",
            fontWeight: 700,
            textAlign: "center",
          }}
        >
          Automatic M-Pesa Import
        </h3>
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
          MILIKI reads your M-Pesa SMS confirmations and automatically logs your transactions. No manual entry needed.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {features.map((f) => (
            <div key={f} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <CheckCircle size={16} color="#D4AF37" style={{ flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FFFFFF", lineHeight: 1.5 }}>{f}</span>
            </div>
          ))}
        </div>

        <div style={{ height: 1, background: "rgba(212,175,55,0.2)", margin: "20px 0" }} />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Crown size={14} color="#D4AF37" />
          <span style={{ fontFamily: "Inter", fontSize: 12, color: "#D4AF37", fontWeight: 700 }}>
            Available on Premium and Pro plans
          </span>
        </div>

        <button
          onClick={() => {
            onClose();
            navigate({ to: "/subscription" });
          }}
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
          Upgrade to Premium — KES 199/month
        </button>
        <button
          onClick={() => notify.info("M-Pesa Sync launches in MILIKI Version 2")}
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
          Learn More
        </button>
      </div>
    </BottomSheet>
  );
}
