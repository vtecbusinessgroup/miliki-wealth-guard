// Supabase Edge Function: support-ticket
// Identity comes from the signed-in session, never from the request body.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: auth } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
  const user = auth?.user;
  if (!user) return reply({ error: "Please sign in again." }, 401);

  const { category, message } = await req.json().catch(() => ({}));
  const text = String(message ?? "").trim();
  if (text.length < 5 || text.length > 2000) return reply({ error: "Describe the issue in 5 to 2000 characters." }, 400);

  const { count } = await db.from("support_tickets").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 3) return reply({ error: "You already have recent tickets with us. We will get back to you." }, 429);

  const { data: p } = await db.from("profiles").select("full_name, miliki_id").eq("id", user.id).single();
  const { data: t, error } = await db.from("support_tickets").insert({
    user_id: user.id, name: p?.full_name, email: user.email, account_id: p?.miliki_id,
    category: String(category ?? "Other").slice(0, 40), message: text,
  }).select("ticket_no, category").single();
  if (error) return reply({ error: "Could not save your ticket. Please try again." }, 500);

  const key = Deno.env.get("RESEND_API_KEY");
  const send = async (to: string, subject: string, html: string, replyTo: string) => {
    if (!key) return false;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "MILIKI Support <info@vtecgroup.co.ke>", to, subject, html, reply_to: replyTo }),
    });
    if (!r.ok) console.error(await r.text());
    return r.ok;
  };
  const body = esc(text).replace(/\n/g, "<br>");
  const alerted = await send("support@vtecgroup.co.ke", `[${t.ticket_no}] ${t.category}`,
    `<p><b>Ticket:</b> ${t.ticket_no}<br><b>Name:</b> ${esc(p?.full_name ?? "")}<br><b>Email:</b> ${esc(user.email ?? "")}<br><b>Account ID:</b> ${p?.miliki_id ?? ""}</p><p>${body}</p>`, user.email!);
  await send(user.email!, `We received your ticket ${t.ticket_no}`,
    `<p>Your ticket number is <b>${t.ticket_no}</b>.</p><p>Our support team will respond to you as soon as possible.</p>`, "support@vtecgroup.co.ke");
  if (!alerted) console.error("Support alert email not sent for", t.ticket_no);
  return reply({ ticket: t.ticket_no });
});
