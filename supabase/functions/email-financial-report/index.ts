import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FinancialReport {
  user_name: string;
  monthly_income: number;
  total_expenses: number;
  remaining_balance: number;
  expense_categories: { name: string; amount: number; percentage: number }[];
  active_goals: { name: string; target: number; current: number; progress: number }[];
  net_worth: number;
  wealth_score: number;
  subscription_plan: string;
  recent_transactions: { date: string; description: string; amount: number; type: "credit" | "debit" }[];
}

function formatKES(amount: number): string {
  return `KES ${amount.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function generateEmailHTML(report: FinancialReport, userEmail: string): string {
  const spentPercentage = report.monthly_income > 0
    ? Math.round((report.total_expenses / report.monthly_income) * 100)
    : 0;

  const goalsHTML = report.active_goals.length > 0
    ? report.active_goals.map(goal => `
        <tr>
          <td style="padding: 12px 16px; color: #E8E0CC; font-size: 14px; border-bottom: 1px solid #1E1A14;">${goal.name}</td>
          <td style="padding: 12px 16px; color: #D4AF37; font-size: 14px; text-align: right; border-bottom: 1px solid #1E1A14;">${formatKES(goal.target)}</td>
          <td style="padding: 12px 16px; color: #D4AF37; font-size: 14px; text-align: right; border-bottom: 1px solid #1E1A14;">${formatKES(goal.current)}</td>
          <td style="padding: 12px 16px; text-align: right; border-bottom: 1px solid #1E1A14;">
            <span style="background: #1A1500; color: ${goal.progress >= 75 ? '#4CAF50' : '#D4AF37'}; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 700;">${goal.progress}%</span>
          </td>
        </tr>`).join("")
    : `<tr><td colspan="4" style="padding: 20px; text-align: center; color: #8B7D5A; font-size: 14px;">No active goals. Set your first goal in MILIKI AI.</td></tr>`;

  const categoryHTML = report.expense_categories.map(cat => `
    <tr>
      <td style="padding: 10px 16px; color: #E8E0CC; font-size: 14px; border-bottom: 1px solid #1E1A14;">${cat.name}</td>
      <td style="padding: 10px 16px; color: #D4AF37; font-size: 14px; text-align: right; border-bottom: 1px solid #1E1A14;">${formatKES(cat.amount)}</td>
      <td style="padding: 10px 16px; text-align: right; border-bottom: 1px solid #1E1A14;">
        <span style="color: #8B7D5A; font-size: 13px;">${cat.percentage}%</span>
      </td>
    </tr>`).join("");

  const transactionHTML = report.recent_transactions.slice(0, 5).map(tx => `
    <tr>
      <td style="padding: 10px 16px; color: #8B7D5A; font-size: 13px; border-bottom: 1px solid #1E1A14;">${tx.date}</td>
      <td style="padding: 10px 16px; color: #E8E0CC; font-size: 14px; border-bottom: 1px solid #1E1A14;">${tx.description}</td>
      <td style="padding: 10px 16px; text-align: right; font-size: 14px; font-weight: 700; border-bottom: 1px solid #1E1A14; color: ${tx.type === 'credit' ? '#4CAF50' : '#E57373'};">
        ${tx.type === 'credit' ? '+' : '-'}${formatKES(Math.abs(tx.amount))}
      </td>
    </tr>`).join("");

  const reportDate = new Date().toLocaleDateString("en-KE", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MILIKI AI — Financial Report</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0A0A0A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
  <div style="max-width: 640px; margin: 0 auto; background: #0A0A0A;">

    <!-- Header -->
    <div style="background: linear-gradient(135deg, #0A0A0A 0%, #111111 100%); border-bottom: 1px solid #D4AF37; padding: 40px 32px 32px;">
      <div style="display: flex; align-items: center; margin-bottom: 8px;">
        <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #D4AF37, #A8860C); border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-right: 12px; font-size: 20px;">🧠</div>
        <div>
          <div style="color: #D4AF37; font-size: 20px; font-weight: 800; letter-spacing: 0.08em;">MILIKI AI</div>
          <div style="color: #8B7D5A; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase;">Financial Intelligence Report</div>
        </div>
      </div>
      <div style="margin-top: 24px;">
        <div style="color: #E8E0CC; font-size: 22px; font-weight: 300;">Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${report.user_name.split(' ')[0]}.</div>
        <div style="color: #8B7D5A; font-size: 14px; margin-top: 4px;">${reportDate}</div>
      </div>
    </div>

    <!-- Summary Cards -->
    <div style="padding: 32px 24px 0; background: #0D0D0D;">
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 8px;">

        <div style="background: #111111; border: 1px solid #1E1A14; border-radius: 12px; padding: 20px 16px; text-align: center;">
          <div style="color: #8B7D5A; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;">Monthly Income</div>
          <div style="color: #D4AF37; font-size: 17px; font-weight: 800;">${formatKES(report.monthly_income)}</div>
        </div>

        <div style="background: #111111; border: 1px solid #1E1A14; border-radius: 12px; padding: 20px 16px; text-align: center;">
          <div style="color: #8B7D5A; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;">Total Spent</div>
          <div style="color: #E57373; font-size: 17px; font-weight: 800;">${formatKES(report.total_expenses)}</div>
          <div style="color: #8B7D5A; font-size: 11px; margin-top: 4px;">${spentPercentage}% of income</div>
        </div>

        <div style="background: #111111; border: 1px solid #1E1A14; border-radius: 12px; padding: 20px 16px; text-align: center;">
          <div style="color: #8B7D5A; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;">Remaining</div>
          <div style="color: ${report.remaining_balance >= 0 ? '#4CAF50' : '#E57373'}; font-size: 17px; font-weight: 800;">${formatKES(report.remaining_balance)}</div>
        </div>

      </div>

      <!-- Net Worth + Wealth Score -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; margin-bottom: 32px;">
        <div style="background: linear-gradient(135deg, #111111, #0D0D0D); border: 1px solid rgba(212,175,55,0.3); border-radius: 12px; padding: 20px;">
          <div style="color: #8B7D5A; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;">Net Worth</div>
          <div style="color: #D4AF37; font-size: 20px; font-weight: 800;">${formatKES(report.net_worth)}</div>
        </div>
        <div style="background: linear-gradient(135deg, #111111, #0D0D0D); border: 1px solid rgba(212,175,55,0.3); border-radius: 12px; padding: 20px; text-align: right;">
          <div style="color: #8B7D5A; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;">Wealth Score</div>
          <div style="color: #D4AF37; font-size: 20px; font-weight: 800;">${report.wealth_score}<span style="font-size: 14px; color: #8B7D5A;">/100</span></div>
          <div style="color: #8B7D5A; font-size: 11px;">${report.subscription_plan} Plan</div>
        </div>
      </div>
    </div>

    <!-- Expense Breakdown -->
    ${report.expense_categories.length > 0 ? `
    <div style="padding: 0 24px 32px; background: #0D0D0D;">
      <div style="color: #D4AF37; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 700; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #1E1A14;">Expense Breakdown</div>
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background: #111111; border-radius: 12px; overflow: hidden; border: 1px solid #1E1A14;">
        <thead>
          <tr style="background: #161616;">
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: left; letter-spacing: 0.08em; text-transform: uppercase;">Category</th>
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: right; letter-spacing: 0.08em; text-transform: uppercase;">Amount</th>
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: right; letter-spacing: 0.08em; text-transform: uppercase;">Share</th>
          </tr>
        </thead>
        <tbody>${categoryHTML}</tbody>
      </table>
    </div>` : ''}

    <!-- Active Goals -->
    <div style="padding: 0 24px 32px; background: #0D0D0D;">
      <div style="color: #D4AF37; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 700; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #1E1A14;">Active Goals</div>
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background: #111111; border-radius: 12px; overflow: hidden; border: 1px solid #1E1A14;">
        <thead>
          <tr style="background: #161616;">
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: left; letter-spacing: 0.08em; text-transform: uppercase;">Goal</th>
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: right; letter-spacing: 0.08em; text-transform: uppercase;">Target</th>
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: right; letter-spacing: 0.08em; text-transform: uppercase;">Saved</th>
            <th style="padding: 12px 16px; color: #8B7D5A; font-size: 11px; text-align: right; letter-spacing: 0.08em; text-transform: uppercase;">Progress</th>
          </tr>
        </thead>
        <tbody>${goalsHTML}</tbody>
      </table>
    </div>

    <!-- Recent Transactions -->
    ${report.recent_transactions.length > 0 ? `
    <div style="padding: 0 24px 32px; background: #0D0D0D;">
      <div style="color: #D4AF37; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 700; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #1E1A14;">Recent Transactions</div>
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background: #111111; border-radius: 12px; overflow: hidden; border: 1px solid #1E1A14;">
        <thead>
          <tr style="background: #161616;">
            <th style="padding: 10px 16px; color: #8B7D5A; font-size: 11px; text-align: left; letter-spacing: 0.08em; text-transform: uppercase;">Date</th>
            <th style="padding: 10px 16px; color: #8B7D5A; font-size: 11px; text-align: left; letter-spacing: 0.08em; text-transform: uppercase;">Description</th>
            <th style="padding: 10px 16px; color: #8B7D5A; font-size: 11px; text-align: right; letter-spacing: 0.08em; text-transform: uppercase;">Amount</th>
          </tr>
        </thead>
        <tbody>${transactionHTML}</tbody>
      </table>
    </div>` : ''}

    <!-- CTA -->
    <div style="padding: 0 24px 40px; background: #0D0D0D; text-align: center;">
      <a href="https://miliki.vtecgroup.co.ke" style="display: inline-block; background: linear-gradient(135deg, #D4AF37, #A8860C); color: #0A0A0A; text-decoration: none; padding: 16px 48px; border-radius: 50px; font-size: 14px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;">Open MILIKI AI →</a>
    </div>

    <!-- Footer -->
    <div style="padding: 24px 32px; background: #080808; border-top: 1px solid #1E1A14; text-align: center;">
      <div style="color: #D4AF37; font-size: 14px; font-weight: 700; letter-spacing: 0.1em; margin-bottom: 4px;">MILIKI AI · VTEC Group</div>
      <div style="color: #4A4033; font-size: 12px; line-height: 1.6;">Nairobi, Kenya · reports@vtecgroup.co.ke<br>This report is for informational purposes only. Not financial advice.</div>
    </div>

  </div>
</body>
</html>`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      throw new Error("Server misconfigured: RESEND_API_KEY not set");
    }

    // Validate JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Unauthorized: missing token");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized: invalid session");

    const userEmail = user.email!;
    const body: FinancialReport = await req.json();

    const html = generateEmailHTML(body, userEmail);

    const resendResp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "MILIKI AI <onboarding@resend.dev>",
        to: [userEmail],
        subject: `📊 Your MILIKI AI Financial Report — ${new Date().toLocaleDateString("en-KE", { month: "long", year: "numeric" })}`,
        html,
      }),
    });

    if (!resendResp.ok) {
      const err = await resendResp.json();
      throw new Error(`Resend error: ${JSON.stringify(err)}`);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Report sent successfully" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("email-financial-report error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

