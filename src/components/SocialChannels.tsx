import { FaFacebook, FaLinkedin, FaWhatsapp, FaTiktok } from "react-icons/fa6";
import { useTheme } from "@/hooks/useTheme";

// The only official MILIKI channels. Add a link here only after confirming we own it.
const CHANNELS = [
  { name: "Facebook", Icon: FaFacebook, color: "#1877F2", url: "https://www.facebook.com/milikifintech.vtec" },
  { name: "LinkedIn", Icon: FaLinkedin, color: "#0A66C2", url: "https://www.linkedin.com/company/miliki-fintech/" },
  { name: "WhatsApp", Icon: FaWhatsapp, color: "#25D366", url: "https://whatsapp.com/channel/0029VbAAgQG9RZAXnHOkwx3D" },
  { name: "TikTok",   Icon: FaTiktok,   color: "#000000", url: "https://www.tiktok.com/@milikifintech_vtec" },
];

export function SocialChannels() {
  const theme = useTheme();
  return (
    <div className="px-5" style={{ marginTop: 24, fontFamily: "Inter" }}>
      <div style={{ background: "#FBF6E9", border: "1px solid rgba(168,134,12,0.28)", borderRadius: 20, padding: 16 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary }}>Follow MILIKI</p>
        <p style={{ fontSize: 11, fontWeight: 600, color: theme.textMuted, marginTop: 2, marginBottom: 14 }}>Our official channels</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          {CHANNELS.map(({ name, Icon, color, url }) => (
            <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`MILIKI on ${name}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textDecoration: "none" }}>
              <span style={{ width: 46, height: 46, borderRadius: 14, background: "#FFFFFF", border: "1px solid rgba(168,134,12,0.22)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={24} color={color} />
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: theme.textPrimary }}>{name}</span>
            </a>
          ))}
        </div>
        <p style={{ fontSize: 11, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6, marginTop: 14, borderTop: "1px solid rgba(168,134,12,0.18)", paddingTop: 10 }}>
          Stay safe: MILIKI will never ask for your PIN, password or M-Pesa code, on any channel.
        </p>
      </div>
    </div>
  );
}
