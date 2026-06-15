import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { MobileFrame } from "@/components/MobileFrame";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { inputStyle, labelStyle, goldButton } from "@/components/modals/BottomSheet";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (pw.length < 8) return notify.warning("Password must be at least 8 characters");
    if (pw !== confirm) return notify.warning("Passwords don't match");
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      notify.success("Password updated successfully. Please sign in.");
      await supabase.auth.signOut();
      navigate({ to: "/auth" });
    } catch (e: any) {
      notify.warning(e.message ?? "Could not update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileFrame>
      <div className="flex flex-col min-h-screen bg-background px-6 pt-16 pb-10 animate-soft-fade-in">
        <div className="flex flex-col items-center">
          <Crown size={32} color="#D4AF37" strokeWidth={1.5} />
          <p
            className="font-display"
            style={{ fontSize: 18, color: "#D4AF37", fontWeight: 700, marginTop: 6 }}
          >
            MILIKI
          </p>
          <h1
            className="font-display"
            style={{ fontSize: 22, color: "#FFFFFF", fontWeight: 700, marginTop: 16, textAlign: "center" }}
          >
            Set New Password
          </h1>
        </div>

        <div style={{ width: "100%", maxWidth: 380, alignSelf: "center", marginTop: 28, display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={labelStyle}>New Password</label>
            <input type="password" placeholder="Minimum 8 characters" value={pw} onChange={(e) => setPw(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Confirm Password</label>
            <input type="password" placeholder="Re-enter your password" value={confirm} onChange={(e) => setConfirm(e.target.value)} style={inputStyle} />
          </div>
          <button onClick={submit} disabled={loading} style={{ ...goldButton, height: 52, marginTop: 8 }}>
            {loading ? "Updating..." : "Update Password"}
          </button>
        </div>
      </div>
    </MobileFrame>
  );
}
