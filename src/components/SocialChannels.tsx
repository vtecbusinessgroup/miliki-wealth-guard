import { FaFacebook, FaLinkedin, FaWhatsapp, FaTiktok } from "react-icons/fa6";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

// The only official MILIKI channels. Add a link here only after confirming we own it.
const CHANNELS = [
  { name: "Facebook", Icon: FaFacebook, color: "#1877F2", url: "https://www.facebook.com/milikifintech.vtec" },
  { name: "LinkedIn", Icon: FaLinkedin, color: "#0A66C2", url: "https://www.linkedin.com/company/miliki-fintech/" },
  { name: "WhatsApp", Icon: FaWhatsapp, color: "#25D366", url: "https://whatsapp.com/channel/0029VbAAgQG9RZAXnHOkwx3D" },
  { name: "TikTok",   Icon: FaTiktok,   color: "#000000", url: "https://www.tiktok.com/@milikifintech_vtec" },
];

// Motion is brief and staggered, and switches off for people who prefer less movement.
const MOTION = `
  .mk-social { opacity: 0; animation: mk-rise .5s cubic-bezier(.2,.8,.2,1) forwards; -webkit-tap-highlight-color: transparent; }
  .mk-tile { position: relative; animation: mk-float 4.8s ease-in-out infinite; transition: transform .15s ease; }
  .mk-tile::after { content: ""; position: absolute; inset: -1px; border-radius: 50%; border: 1.5px solid var(--brand); opacity: 0; animation: mk-ring 4.8s ease-out infinite; }
  .mk-social:active .mk-tile { transform: scale(.9); }
  .mk-shine { background: linear-gradient(100deg, transparent 30%, #D4AF37 50%, transparent 70%); background-size: 220% 100%; animation: mk-shine 4.8s linear infinite; }
  @keyframes mk-rise { from { opacity: 0; transform: translateY(10px) scale(.92); } to { opacity: 1; transform: none; } }
  @keyframes mk-float { 0%, 100% { translate: 0 0; } 50% { translate: 0 -3px; } }
  @keyframes mk-ring { 0% { opacity: .55; transform: scale(1); } 35%, 100% { opacity: 0; transform: scale(1.28); } }
  @keyframes mk-shine { from { background-position: 120% 0; } to { background-position: -120% 0; } }
  @media (prefers-reduced-motion: reduce) {
    .mk-social, .mk-tile, .mk-tile::after, .mk-shine { animation: none; opacity: 1; }
    .mk-tile::after { display: none; }
  }
`;

export function SocialChannels() {
  const theme = useTheme();
  return (
    <div className="px-5" style={{ marginTop: 24, fontFamily: "Inter" }}>
      <style>{MOTION}</style>
      <div style={{ background: "#FBF6E9", border: "1px solid rgba(168,134,12,0.28)", borderRadius: 20, overflow: "hidden" }}>
        <div className="mk-shine" style={{ height: 3 }} />
        <div style={{ padding: "14px 16px 16px" }}>
          <div className="flex items-center justify-between" style={{ gap: 8, marginBottom: 16 }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary }}>Follow MILIKI</p>
            <span className="flex items-center" style={{ gap: 4, fontSize: 11, fontWeight: 700, color: theme.gold, background: "rgba(212,175,55,0.12)", border: "1px solid rgba(168,134,12,0.28)", borderRadius: 999, padding: "3px 9px" }}>
              <BadgeCheck size={12} /> Official
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            {CHANNELS.map(({ name, Icon, color, url }, i) => (
              <a key={name} className="mk-social" href={url} target="_blank" rel="noopener noreferrer" aria-label={`MILIKI on ${name}`} style={{ animationDelay: `${i * 90}ms`, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textDecoration: "none" }}>
                <span className="mk-tile" style={{ ["--brand" as string]: color, animationDelay: `${i * 0.35}s`, width: 50, height: 50, borderRadius: "50%", background: "#FFFFFF", border: "1px solid rgba(168,134,12,0.3)", boxShadow: `0 6px 14px ${color}26`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon size={25} color={color} />
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: theme.textPrimary }}>{name}</span>
              </a>
            ))}
          </div>
          <p className="flex items-start" style={{ gap: 7, fontSize: 11, fontWeight: 500, color: theme.textMuted, lineHeight: 1.6, marginTop: 16, borderTop: "1px solid rgba(168,134,12,0.18)", paddingTop: 10 }}>
            <ShieldCheck size={14} color={theme.gold} style={{ flexShrink: 0, marginTop: 2 }} />
            MILIKI will never ask for your PIN, password or M-Pesa code, on any channel.
          </p>
        </div>
      </div>
    </div>
  );
}
