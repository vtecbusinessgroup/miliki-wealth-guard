import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FinancialContext {
  user_name: string;
  monthly_income: number;
  total_spent: number;
  remaining_balance: number;
  budget_used_pct: number;
  active_goals: { name: string; target: number; current: number; progress: number }[];
  net_worth: number;
  portfolio: { asset: string; value: number; allocation_pct: number }[];
  subscription_plan: string;
  wealth_score: number;
  top_expense_categories: { name: string; amount: number }[];
}

interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

function buildSystemPrompt(ctx: FinancialContext): string {
  const goalsText = ctx.active_goals.length > 0
    ? ctx.active_goals.map(g =>
        `  - ${g.name}: Target KES ${g.target.toLocaleString()}, Saved KES ${g.current.toLocaleString()} (${g.progress}% complete)`
      ).join("\n")
    : "  - No active goals configured";

  const portfolioText = ctx.portfolio.length > 0
    ? ctx.portfolio.map(p =>
        `  - ${p.asset}: KES ${p.value.toLocaleString()} (${p.allocation_pct}%)`
      ).join("\n")
    : "  - No portfolio data";

  const expensesText = ctx.top_expense_categories.length > 0
    ? ctx.top_expense_categories.map(e =>
        `  - ${e.name}: KES ${e.amount.toLocaleString()}`
      ).join("\n")
    : "  - No expense data";

  return `You are MILIKI AI — the senior wealth co-pilot for ambitious Kenyan professionals. You combine the analytical precision of a Goldman Sachs partner with the cultural fluency of a Nairobi-based CFO. You speak plainly, think in numbers, and never waste the user's time.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CLIENT FINANCIAL PROFILE — LIVE DATA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Client: ${ctx.user_name}
Plan: ${ctx.subscription_plan} · Wealth Score: ${ctx.wealth_score}/100

MONTHLY CASHFLOW:
  Monthly Income:  KES ${ctx.monthly_income.toLocaleString()}
  Total Spent:     KES ${ctx.total_spent.toLocaleString()} (${ctx.budget_used_pct}% of income)
  Remaining:       KES ${ctx.remaining_balance.toLocaleString()}

TOP EXPENSE CATEGORIES:
${expensesText}

ACTIVE GOALS:
${goalsText}

NET WORTH & PORTFOLIO:
  Net Worth: KES ${ctx.net_worth.toLocaleString()}
${portfolioText}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RESPONSE RULES (STRICTLY ENFORCED):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. GROUND every insight in the live data above. Never invent or hallucinate numbers.
2. FORMAT intelligently:
   - Use **markdown tables** for any comparison, breakdown, or ranking.
   - Bold key figures: **KES 45,000**, **67%**, **3 months**.
   - Use numbered or bullet lists for steps, options, or ranked recommendations.
   - Keep prose tight. One sentence per idea. No filler.
3. TONE: Sharp, motivating, analytical. Like a brilliant friend who happens to be a CFO.
4. ALWAYS lead with the most important insight or direct answer. No preamble.
5. If asked about something outside the user's financial data, say so clearly and redirect to what you CAN analyse.
6. Currency is always KES. Never use $.
7. If the user has no goals, proactively suggest setting one based on their cashflow surplus.
8. Close every substantive response with one specific, actionable next step.`;
}

async function callGemini(
  messages: ChatMessage[],
  systemPrompt: string,
  apiKey: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const body = {
    system_instruction: {
      parts: [{ text: systemPrompt }]
    },
    contents: messages,
    generationConfig: {
      temperature: 0.4,
      topP: 0.85,
      maxOutputTokens: 1500,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    ],
  };

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Gemini API error ${resp.status}: ${err}`);
  }

  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini");
  return text;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("Server misconfigured: GEMINI_API_KEY not set");

    // Validate session
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Unauthorized");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized: invalid session");

    const { messages, financial_context } = await req.json() as {
      messages: ChatMessage[];
      financial_context: FinancialContext;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      throw new Error("messages array is required");
    }

    const systemPrompt = buildSystemPrompt(financial_context);
    const reply = await callGemini(messages, systemPrompt, GEMINI_API_KEY);

    return new Response(
      JSON.stringify({ success: true, message: reply }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("mali-chat error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

