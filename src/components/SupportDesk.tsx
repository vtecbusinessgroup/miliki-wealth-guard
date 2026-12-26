import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/hooks/useTheme";
import { notify } from "@/lib/notify";

const TOPICS = ["Sign-in", "Account details", "Bug", "Money or data", "Other"];
const FAQS = [
  ["Does MILIKI hold my money?", "No. MILIKI only tracks. Your money stays with your bank, M-Pesa, SACCO or broker."],
  ["Where is my Account ID?", "On the card at the top of your Profile. Tap it to copy."],
  ["How do I delete my account?", "Open Profile, then Security & Privacy."],
];

export function SupportDesk() {
  const theme = useTheme();
  const isDay = theme.mode === "day";
  const edge = "1px solid rgba(168,134,12,0.3)";
  const card = { background: isDay ? "#FBF6E9" : "#111111", border: edge, borderRadius: 16, padding: 14, marginBottom: 12 };
  const field = { width: "100%", background: "transparent", border: edge, borderRadius: 10, padding: "10px 12px", fontSize: 13, color: theme.textPrimary, marginBottom: 8 };
  const gold = { width: "100%", border: "none", borderRadius: 10, padding: 11, fontSize: 13, fontWeight: 700, cursor: "pointer", background: "linear-gradient(135deg,#D4AF37,#A8860C)", color: "#0A0A0A" };
  const head = { fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginBottom: 8 };

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [tickets, setTickets] = useState<{ ticket_no: string; category: string; status: string }[]>([]);

  const loadTickets = async () => {
    const { data } = await (supabase as any).from("support_tickets").select("ticket_no, category, status").order("created_at", { ascending: false }).limit(3);
    setTickets(data ?? []);
  };
  useEffect(() => { loadTickets(); }, []);

  const run = async (task: () => Promise<string>) => {
    setBusy(true);
    try { notify.success(await task()); }
    catch (e: any) { notify.warning(e.message ?? "Something went wrong"); }
    setBusy(false);
  };

  const resetPassword = () => run(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user?.email) throw new Error("Sign in again first.");
    const { error } = await supabase.auth.resetPasswordForEmail(data.user.email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw error;
    return "Password reset link sent to your email.";
  });
  const changeEmail = () => run(async () => {
    const { error } = await supabase.auth.updateUser({ email: email.trim() });
    if (error) throw error;
    setEmail("");
    return "Check your inbox to confirm the change.";
  });
  const changePhone = () => run(async () => {
    if (!/^\+?\d{9,13}$/.test(phone.trim())) throw new Error("Enter a valid phone number.");
    const { data } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").update({ phone: phone.trim() }).eq("id", data.user?.id ?? "");
    if (error) throw error;
    setPhone("");
    return "Phone number updated.";
  });
  const raiseTicket = () => run(async () => {
    const { data, error } = await supabase.functions.invoke("support-ticket", { body: { category: topic, message } });
    if (error) {
      const detail = await (error as any).context?.json?.().catch(() => null);
      throw new Error(detail?.error ?? "Could not send. Check your connection and try again.");
    }
    setMessage("");
    loadTickets();
    return `Ticket ${data.ticket} received. Our support team will respond to you as soon as possible.`;
  });

  return (
    <div style={{ paddingBottom: 80, fontFamily: "Inter" }}>
      <div style={card}>
        <p style={head}>Quick fixes</p>
        <button disabled={busy} onClick={resetPassword} style={{ ...gold, marginBottom: 10 }}>Send password reset link</button>
        <input style={field} type="email" placeholder="New email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button disabled={busy || !email.includes("@")} onClick={changeEmail} style={{ ...gold, marginBottom: 10 }}>Change email</button>
        <input style={field} type="tel" placeholder="New phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button disabled={busy || !phone} onClick={changePhone} style={gold}>Change phone</button>
      </div>

      <div style={card}>
        <p style={head}>Common questions</p>
        {FAQS.map(([q, a]) => (
          <details key={q} style={{ borderTop: edge, padding: "8px 0", fontSize: 12, color: theme.textMuted }}>
            <summary style={{ fontWeight: 700, color: theme.textPrimary, cursor: "pointer" }}>{q}</summary>
            <p style={{ marginTop: 6 }}>{a}</p>
          </details>
        ))}
      </div>

      <div style={card}>
        <p style={head}>Talk to our team</p>
        <select style={field} value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <textarea style={field} rows={4} maxLength={2000} placeholder="What do you need help with? Never include your PIN or password." value={message} onChange={(e) => setMessage(e.target.value)} />
        <button disabled={busy || message.trim().length < 5} onClick={raiseTicket} style={gold}>Raise a ticket</button>
        {tickets.map((t) => (
          <p key={t.ticket_no} style={{ fontSize: 12, color: theme.textMuted, marginTop: 8 }}>
            <b style={{ color: theme.textPrimary }}>{t.ticket_no}</b> {t.category}, {t.status}
          </p>
        ))}
      </div>

      <button onClick={() => window.open("https://wa.me/254116644204", "_blank")} style={{ ...gold, background: "#12835C", color: "#FFFFFF" }}>WhatsApp us</button>
    </div>
  );
}
