import { useState, useRef, useEffect } from "react";
import { Camera } from "lucide-react";
import { BottomSheet, inputStyle, labelStyle, goldButton } from "./BottomSheet";
import { useProfile, useUpdateProfile } from "@/hooks/useMilikiData";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { notify } from "@/lib/notify";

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

  useEffect(() => {
    if (profile && open) {
      setFullName(profile.full_name ?? "");
      setNickname(profile.nickname ?? "");
      setPhone(profile.phone ?? "");
      setIdNumber(profile.id_number ?? "");
      setAvatarUrl(profile.avatar_url ?? null);
    }
  }, [profile, open]);

  const initial = (fullName[0] || "M").toUpperCase();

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
        <div>
          <label style={labelStyle}>Email Address</label>
          <input style={{ ...inputStyle, background: "#0A0A0A", opacity: 0.6 }} value={user?.email ?? ""} readOnly />
          <p style={{ fontFamily: "Inter", fontSize: 10, color: "#555555", marginTop: 4 }}>Contact support to change your email address.</p>
        </div>
        <button onClick={save} disabled={update.isPending} style={{ ...goldButton, height: 52 }}>
          {update.isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </BottomSheet>
  );
}
