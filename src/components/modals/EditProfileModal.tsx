import { useState, useRef, useEffect } from "react";
import { Camera, X } from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useProfile, useUpdateProfile } from "@/hooks/useMilikiData";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";
import { CodeInput } from "../auth/CodeInput";

type EmailStep = "view" | "enter" | "code";

export function EditProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [nickname, setNickname] = useState("");
  const [phone, setPhone] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Email change — code sent to the CURRENT email, not the new one, so
  // changing it requires proving control of the account first.
  const [emailStep, setEmailStep] = useState<EmailStep>("view");
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [maskedTarget, setMaskedTarget] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (profile && open) {
      setFullName(profile.full_name ?? "");
      setNickname(profile.nickname ?? "");
      setPhone(profile.phone ?? "");
      setIdNumber(profile.id_number ?? "");
      setAvatarUrl(profile.avatar_url ?? null);
    }
    if (!open) {
      // Reset the email-change flow whenever the sheet closes, so it
      // never reopens mid-flow on an unrelated visit.
      setEmailStep("view");
      setNewEmail("");
    }
  }, [profile, open]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const initial = (fullName[0] || "M").toUpperCase();
  const displayEmail = confirmedEmail ?? profile?.email ?? user?.email ?? "";

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const path = `${user.id}/profile-${Date.now()}.${file.name.split(".").pop() ?? "jpg"}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;
      const { data: signed, error: signErr } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      if (signErr) throw signErr;
      const url = signed.signedUrl;
      await update.mutateAsync({ avatar_url: url } as any);
      setAvatarUrl(url);
      notify.success("Profile photo updated");
    } catch (err: any) {
      notify.warning(err.message ?? "Could not upload photo");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!fullName.trim()) return notify.warning("Full name is required");
    try {
      await update.mutateAsync({
        full_name: fullName.trim(),
        nickname: nickname.trim() || null,
        phone: phone.trim() || null,
        id_number: idNumber.trim() || null,
      } as any);
      notify.success("Profile updated successfully");
      onClose();
    } catch (e: any) {
      notify.warning(e.message ?? "Could not update profile");
    }
  };

  const requestEmailChange = async () => {
    const clean = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return notify.warning("Enter a valid email address");
    if (clean === displayEmail.toLowerCase()) return notify.warning("That's already your email");

    setSendingCode(true);
    try {
      const { data, error } = await supabase.functions.invoke("account-security", {
        body: { action: "request_email_change", new_email: clean },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMaskedTarget(data.target_email);
      setEmailStep("code");
      setResendIn(60);
      notify.success("Code sent to your current email");
    } catch (e: any) {
      notify.warning(e.message ?? "Could not send code");
    } finally {
      setSendingCode(false);
    }
  };

  const confirmEmailChange = async (code: string) => {
    setVerifyingCode(true);
    try {
      const { data, error } = await supabase.functions.invoke("account-security", {
        body: { action: "confirm_email_change", code },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      // Refresh the local session so useAuth().user.email reflects the
      // change immediately, without waiting for a full re-login.
      await supabase.auth.refreshSession();
      setConfirmedEmail(newEmail.trim().toLowerCase());
      setEmailStep("view");
      setNewEmail("");
      notify.success("Email address updated");
    } catch (e: any) {
      notify.warning(e.message ?? "Incorrect or expired code");
    } finally {
      setVerifyingCode(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Edit Profile">
      <div className="flex flex-col items-center" style={{ marginBottom: 24 }}>
        <div
          className="flex items-center justify-center font-display text-white"
          style={{
            width: 72, height: 72, borderRadius: "50%",
            background: avatarUrl ? `url(${avatarUrl}) center/cover` : "linear-gradient(135deg, #D4AF37, #A8860C)",
            fontSize: 28, fontWeight: 700,
          }}
        >
          {!avatarUrl && initial}
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center"
          style={{ gap: 6, marginTop: 10, background: "transparent", border: "none", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, cursor: "pointer" }}
        >
          <Camera size={16} color="#D4AF37" />
          {uploading ? "Uploading..." : "Change Photo"}
        </button>
      </div>

      <div className="flex flex-col" style={{ gap: 14 }}>
        <div>
          <label style={labelStyle}>Full Name</label>
          <input style={inputStyle} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" />
        </div>
        <div>
          <label style={labelStyle}>Nickname</label>
          <input style={inputStyle} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="What should we call you?" />
        </div>
        <div>
          <label style={labelStyle}>Phone Number</label>
          <input style={inputStyle} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 7XX XXX XXX" />
        </div>
        <div>
          <label style={labelStyle}>National ID Number</label>
          <input style={inputStyle} value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder="Enter your ID number" />
          <p style={{ fontFamily: "Inter", fontSize: 10, color: "#555555", marginTop: 4 }}>Your ID is encrypted and never shared.</p>
        </div>

        {/* Email — self-service change, gated by a code sent to the
            current address so an account can't be hijacked via a
            change request alone. */}
        <div>
          <label style={labelStyle}>Email Address</label>

          {emailStep === "view" && (
            <>
              <input style={{ ...inputStyle, background: "#0A0A0A", opacity: 0.6 }} value={displayEmail} readOnly />
              <button
                onClick={() => setEmailStep("enter")}
                style={{ marginTop: 6, background: "transparent", border: "none", color: "#D4AF37", fontFamily: "Inter", fontSize: 11, fontWeight: 700, cursor: "pointer", padding: 0 }}
              >
                Change email address
              </button>
            </>
          )}

          {emailStep === "enter" && (
            <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.25)", borderRadius: 12, padding: 14 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>New email address</span>
                <button onClick={() => { setEmailStep("view"); setNewEmail(""); }} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
                  <X size={14} color="#555555" />
                </button>
              </div>
              <input
                style={inputStyle}
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="you@example.com"
                autoFocus
              />
              <p style={{ fontFamily: "Inter", fontSize: 10, color: "#555555", marginTop: 6, lineHeight: 1.5 }}>
                We'll send a 6-digit code to your current email ({displayEmail}) to confirm this change.
              </p>
              <button onClick={requestEmailChange} disabled={sendingCode} style={{ ...goldButton, height: 42, marginTop: 10, fontSize: 12 }}>
                {sendingCode ? "Sending code..." : "Send Verification Code"}
              </button>
            </div>
          )}

          {emailStep === "code" && (
            <div style={{ background: "#111111", border: "1px solid rgba(212,175,55,0.25)", borderRadius: 12, padding: 16 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                <span style={{ fontFamily: "Inter", fontSize: 11, color: "#A0A0A0" }}>
                  Code sent to <span style={{ color: "#D4AF37", fontWeight: 700 }}>{maskedTarget}</span>
                </span>
                <button onClick={() => setEmailStep("enter")} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
                  <X size={14} color="#555555" />
                </button>
              </div>
              <CodeInput onComplete={confirmEmailChange} disabled={verifyingCode} />
              <div className="flex items-center justify-center" style={{ marginTop: 12 }}>
                {resendIn > 0 ? (
                  <span style={{ fontFamily: "Inter", fontSize: 11, color: "#555555" }}>Resend in {resendIn}s</span>
                ) : (
                  <button onClick={requestEmailChange} disabled={sendingCode} style={{ background: "transparent", border: "none", color: "#D4AF37", fontFamily: "Inter", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    Resend Code
                  </button>
                )}
              </div>
              {verifyingCode && (
                <p style={{ fontFamily: "Inter", fontSize: 11, color: "#555555", textAlign: "center", marginTop: 8 }}>Verifying...</p>
              )}
            </div>
          )}
        </div>

        <button onClick={save} disabled={update.isPending} style={{ ...goldButton, height: 52 }}>
          {update.isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </BottomSheet>
  );
}
