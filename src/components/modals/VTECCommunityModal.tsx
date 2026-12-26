import { HeroBubbles } from "@/components/HeroBubbles";
/**
 * VTECCommunityModal.tsx  — v2
 * Full-screen VTEC Community page.
 *
 * Design language  : VTEC Business Group dark-navy brand palette
 * Layout           : position:fixed inset:0 z-index:99999  (covers everything)
 * Support button   : hidden via VTECCommunityContext while page is open
 * Supabase         : reads/writes community_members for member counts + joins
 */

import { useState, useEffect } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import {
  Globe, GraduationCap, Crown, Rocket, Briefcase,
  Users, CheckCircle, ArrowLeft, ExternalLink,
  TrendingUp, Lightbulb, Sparkles,
} from "lucide-react";
import { supabase }          from "@/integrations/supabase/client";
import { useProfile }        from "@/hooks/useMilikiData";
import { notify }            from "@/lib/notify";
import { useVTECCommunity }  from "@/lib/vtecCommunityState";

// ─── VTEC Brand Palette ──────────────────────────────────────────────────────
const BG          = "#050D1A";
const NAVY        = "#0D1B3D";
const BLUE        = "#1E40AF";
const GREEN       = "#16A34A";
const GOLD        = "#D4AF37";
const TEXT        = "#F8FAFC";
const MUTED       = "#94A3B8";
const CARD_BORDER = "rgba(30,64,175,0.22)";

// ─── Community definitions ───────────────────────────────────────────────────
interface Community {
  slug:       string;
  name:       string;
  tagline:    string;
  tags:       string[];
  desc:       string;
  mission:    string;
  whatsapp:   string;
  accent:     string;
  accentText: string;
  Icon:       React.ComponentType<{ size?: number; color?: string }>;
  logoPath:   string;
}

const COMMUNITIES: Community[] = [
  {
    slug:       "hub",
    name:       "VTEC Community Hub",
    tagline:    "Where Visionaries Connect.",
    tags:       ["Networking", "Collaboration", "Ideas"],
    desc:       "The connective layer of the entire VTEC ecosystem. The Hub is a shared space where builders, entrepreneurs, investors, students and innovators interact across disciplines — a place where conversations move freely, relationships form organically and ideas begin to take shape before finding their home across VTEC's five specialized communities.",
    mission:    "CONNECT → LEARN → BUILD → DISCOVER → GROW",
    whatsapp:   "https://chat.whatsapp.com/GGgxZQpPZ7CJHrLda2RUxq",
    accent:     BLUE,
    accentText: "#FFFFFF",
    Icon:       Globe,
    logoPath:   "/community/vtec-community-hub.png",
  },
  {
    slug:       "investormind-academy",
    name:       "InvestorMind Academy",
    tagline:    "Learn · Invest · Grow · Together",
    tags:       ["Financial Intelligence", "Investing", "Education"],
    desc:       "Financial intelligence for modern Africa. IMA goes beyond surface-level money conversation — developing the analytical frameworks, investment reasoning and financial discipline required for long-term wealth creation. Members build a deeper understanding of money, markets and the decisions that shape financial futures across the continent.",
    mission:    "Develop the mind. Build the wealth.",
    whatsapp:   "https://chat.whatsapp.com/EYgwWE9iEKN0O5buMTuMS2",
    accent:     GREEN,
    accentText: "#FFFFFF",
    Icon:       GraduationCap,
    logoPath:   "/community/investormind-academy.png",
  },
  {
    slug:       "miliki-money-club",
    name:       "MILIKI Money Club",
    tagline:    "Budget Better · Invest Together · Build Wealth",
    tags:       ["Budgeting", "Savings", "Wealth Habits"],
    desc:       "Where knowledge becomes sustainable habit. The Money Club is built on a fundamental truth: wealth is not only created through major financial decisions — it is also shaped by small habits repeated consistently over time. Members develop practical personal finance skills, strengthen their relationship with money and build the financial discipline that compounds into real, lasting wealth.",
    mission:    "Small habits. Bigger wealth. Together.",
    whatsapp:   "https://chat.whatsapp.com/KhXdVV8BRpCCfc9wKKc6mr",
    accent:     GOLD,
    accentText: "#0A0A0A",
    Icon:       Crown,
    logoPath:   "/community/miliki-money-club.png",
  },
  {
    slug:       "founders-circle",
    name:       "VTEC Founders Circle",
    tagline:    "Build · Lead · Innovate · Impact",
    tags:       ["Entrepreneurship", "Innovation", "Leadership"],
    desc:       "Africa's next generation of builders. The Founders Circle brings together entrepreneurs, innovators and ambitious builders developing ideas, companies and leadership capacity across the continent. The emphasis extends well beyond starting businesses — it is about developing the thinking, networks and capabilities required to build organizations that create lasting economic and social value.",
    mission:    "Build the companies Africa needs.",
    whatsapp:   "https://chat.whatsapp.com/BmO8BZjHgE3CqHHlLoyquZ",
    accent:     "#10B981",
    accentText: "#FFFFFF",
    Icon:       Rocket,
    logoPath:   "/community/vtec-founders-circle.png",
  },
  {
    slug:       "opportunities",
    name:       "VTEC Opportunities",
    tagline:    "Opportunities Don't Happen. Prepared People Do.",
    tags:       ["Jobs", "Scholarships", "Grants", "Partnerships"],
    desc:       "Where opportunity meets preparation. VTEC Opportunities is the ecosystem's discovery layer — connecting members with careers, partnerships, scholarships, grants, competitions and investment opportunities aligned to their ambitions. The underlying conviction is simple: opportunity only becomes valuable when people are prepared enough to recognize and act on it.",
    mission:    "Where preparation meets its reward.",
    whatsapp:   "https://chat.whatsapp.com/LZIFu8gVal5Bs6XBqY98IT",
    accent:     "#F59E0B",
    accentText: "#0A0A0A",
    Icon:       Briefcase,
    logoPath:   "/community/vtec-opportunities.png",
  },
];

export function VTECCommunityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: profile } = useProfile();
  const { setIsOpen } = useVTECCommunity();
  const [joined, setJoined] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setIsOpen(open);
    return () => setIsOpen(false);
  }, [open, setIsOpen]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("community_members").select("community_slug").eq("miliki_id", user.id);
      setJoined(new Set((data ?? []).map((r) => r.community_slug)));
    })();
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  async function join(c: Community) {
    setBusy(c.slug);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { notify.warning("Sign in to join the community."); return; }
      const { error } = await supabase.from("community_members").upsert(
        { miliki_id: user.id, user_name: profile?.full_name ?? "", email: profile?.email ?? user.email ?? "", community_slug: c.slug },
        { onConflict: "miliki_id,community_slug", ignoreDuplicates: true },
      );
      if (error) throw error;
      setJoined((prev) => new Set([...prev, c.slug]));
      window.open(c.whatsapp, "_blank");
    } catch {
      notify.warning("Could not join. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (!open) return null;

  const ink = "#1A1400", muted = "#6B5A2E", gold = "#8B6914", edge = "1px solid rgba(168,134,12,0.28)";

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 99999, background: "#EDE0C4", overflowY: "auto", fontFamily: "Inter", animation: "vtec-in .28s ease both" }}>
      <style>{`
        @keyframes vtec-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { div { animation: none !important; } }
      `}</style>

      <div className="flex items-center" style={{ position: "sticky", top: 0, zIndex: 10, background: "#EDE0C4", gap: 12, padding: "calc(env(safe-area-inset-top, 0px) + 40px) 20px 12px" }}>
        <button onClick={onClose} aria-label="Back" style={{ width: 38, height: 38, borderRadius: "50%", background: "#FBF6E9", border: edge, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <ArrowLeft size={17} color={gold} />
        </button>
        <p style={{ fontSize: 17, fontWeight: 700, color: ink }}>VTEC Community</p>
      </div>

      <div style={{ padding: "0 20px 40px" }}>
        <div style={{ position: "relative", overflow: "hidden", isolation: "isolate", background: "linear-gradient(145deg, #1C1A00, #1A1200, #0D0C00)", border: "1px solid rgba(212,175,55,0.35)", borderRadius: 22, padding: 18, marginBottom: 20 }}>
          <HeroBubbles />
          <p style={{ fontSize: 11, letterSpacing: 3, fontWeight: 700, color: "rgba(212,175,55,0.75)" }}>FIVE COMMUNITIES</p>
          <p style={{ fontSize: 17, fontWeight: 700, color: "#D4AF37", margin: "4px 0 6px" }}>Building Africa's Digital Economy</p>
          <p style={{ fontSize: 12, fontWeight: 500, color: "rgba(255,255,255,0.8)", lineHeight: 1.6 }}>
            Grow, connect and build with entrepreneurs, investors, students and innovators.
          </p>
        </div>

        {COMMUNITIES.map((c) => {
          const isOpen = expanded === c.slug;
          const isMember = joined.has(c.slug);
          return (
            <div key={c.slug} style={{ background: "#FBF6E9", border: edge, borderRadius: 20, padding: 14, marginBottom: 12 }}>
              <div className="flex items-center" style={{ gap: 12 }}>
                <img src={c.logoPath} alt="" style={{ width: 52, height: 52, borderRadius: 14, objectFit: "contain", background: "#FFFFFF", border: edge, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: ink }}>{c.name}</p>
                  <p style={{ fontSize: 11, fontWeight: 600, color: muted, marginTop: 2 }}>{c.tags.slice(0, 3).join(", ")}</p>
                </div>
              </div>

              {isOpen && (
                <div style={{ marginTop: 12, fontSize: 12, lineHeight: 1.65, color: muted, fontWeight: 500 }}>
                  <p>{c.desc}</p>
                  <p style={{ marginTop: 8, fontWeight: 700, color: ink }}>{c.mission}</p>
                </div>
              )}

              <div className="flex items-center justify-between" style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(168,134,12,0.18)", gap: 8 }}>
                <button onClick={() => setExpanded(isOpen ? null : c.slug)} aria-expanded={isOpen} style={{ background: "none", border: "none", fontSize: 12, fontWeight: 700, color: gold, cursor: "pointer", padding: "8px 0" }}>
                  {isOpen ? "Show less" : "About"}
                </button>
                <button onClick={() => join(c)} disabled={busy === c.slug} style={{ display: "flex", alignItems: "center", gap: 6, borderRadius: 999, padding: "8px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", border: isMember ? edge : "none", background: isMember ? "transparent" : "linear-gradient(135deg, #D4AF37, #A8860C)", color: ink }}>
                  <FaWhatsapp size={15} color={isMember ? "#128C4B" : ink} />
                  {busy === c.slug ? "Joining" : isMember ? "Open group" : "Join"}
                </button>
              </div>
            </div>
          );
        })}

        <p style={{ fontSize: 11, fontWeight: 500, color: muted, textAlign: "center", lineHeight: 1.6, marginTop: 8 }}>
          An initiative of VTEC Business Group. Admins will never ask for your PIN or M-Pesa code.
        </p>
      </div>
    </div>
  );
}
