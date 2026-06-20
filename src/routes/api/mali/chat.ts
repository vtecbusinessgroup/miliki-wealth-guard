// File location in your repo: src/routes/api/mali/chat.ts
//
// MALI — My AI for Life & Investments
// POST /api/mali/chat
//
// Required Worker env vars — set under miliki-wealth-guard → Settings → Variables and Secrets:
//   SUPABASE_URL       https://bqeffpcdryvdurfzkjyu.supabase.co  (Text or Secret)
//   SUPABASE_ANON_KEY  your anon/publishable key                 (Text or Secret)
//   GEMINI_API_KEY     your Gemini API key                       (Secret)
//
// Matched to MaliChat.tsx's 3-scenario forecast shape: { month, expected, conservative, optimistic }

import { createFileRoute } from '@tanstack/react-router'
import { createClient } from '@supabase/supabase-js'

const GEMINI_MODEL = 'gemini-2.5-flash-lite'

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    insights: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: {
            type: 'STRING',
            enum: ['spending_alert', 'goal_progress', 'recommendation', 'milestone'],
          },
          title: { type: 'STRING' },
          detail: { type: 'STRING' },
          severity: { type: 'STRING', enum: ['info', 'warning', 'positive'] },
        },
        required: ['type', 'title', 'detail', 'severity'],
      },
    },
    suggested_actions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          action_type: {
            type: 'STRING',
            enum: ['add_goal', 'log_transaction', 'view_portfolio', 'increase_savings'],
          },
        },
        required: ['label', 'action_type'],
      },
    },
    forecast: {
      type: 'ARRAY',
      description:
        'Only populate when the user asks about future wealth, projections, or "what will my money look like". Otherwise return an empty array. Exactly 6 monthly points starting next month. For each month project three scenarios from the current net worth and recent savings rate: "conservative" (minimal/no extra saving, slow growth), "expected" (current savings rate continues, modest realistic investment growth), and "optimistic" (improved savings discipline plus stronger investment returns). Keep numbers grounded and realistic, not exaggerated.',
      items: {
        type: 'OBJECT',
        properties: {
          month: { type: 'STRING', description: 'Short label, e.g. "Jul", "Aug"' },
          expected: { type: 'NUMBER' },
          conservative: { type: 'NUMBER' },
          optimistic: { type: 'NUMBER' },
        },
        required: ['month', 'expected', 'conservative', 'optimistic'],
      },
    },
  },
  required: ['reply', 'insights', 'suggested_actions', 'forecast'],
}

type ForecastPoint = { month: string; expected: number; conservative: number; optimistic: number }

type MaliResult = {
  reply: string
  insights: Array<{ type: string; title: string; detail: string; severity: string }>
  suggested_actions: Array<{ label: string; action_type: string }>
  forecast: ForecastPoint[]
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function monthKey(dateStr: string) {
  return dateStr.slice(0, 7) // "YYYY-MM"
}

function buildContext(
  profile: { full_name: string | null; nickname: string | null },
  goals: Array<{ name: string; target_amount: number; saved_amount: number; target_date: string | null }>,
  transactions: Array<{ type: string; amount: number; category: string | null; date: string }>,
  assets: Array<{ current_value: number }>,
  portfolio: Array<{ total_shares: number; average_buy_price: number }>,
) {
  const thisMonth = monthKey(new Date().toISOString())
  const monthTx = transactions.filter((t) => monthKey(t.date) === thisMonth)
  const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const expenses = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  const byCategory = new Map<string, number>()
  for (const t of monthTx) {
    if (t.type !== 'expense') continue
    const key = t.category ?? 'Other'
    byCategory.set(key, (byCategory.get(key) ?? 0) + Number(t.amount))
  }
  const topCategories = [...byCategory.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat, amt]) => `${cat} (KES ${amt.toLocaleString()})`)
    .join(', ')

  const goalLines = goals
    .map((g) => {
      const pct = g.target_amount > 0 ? Math.round((g.saved_amount / g.target_amount) * 100) : 0
      return `${g.name}: ${pct}% toward KES ${g.target_amount.toLocaleString()}${g.target_date ? ` by ${g.target_date}` : ''}`
    })
    .join('; ')

  const assetTotal = assets.reduce((s, a) => s + Number(a.current_value), 0)
  const portfolioTotal = portfolio.reduce((s, p) => s + Number(p.total_shares) * Number(p.average_buy_price), 0)
  const netWorth = assetTotal + portfolioTotal

  const name = profile.nickname || profile.full_name || 'there'

  return { name, income, expenses, topCategories, goalLines, netWorth }
}

function buildSystemPrompt(
  ctx: ReturnType<typeof buildContext>,
  userMessage: string,
  history: Array<{ role: string; content: string }>,
) {
  const historyText = history.map((m) => `${m.role === 'user' ? 'User' : 'MALI'}: ${m.content}`).join('\n')

  return `You are MALI — My AI for Life and Investments, the in-app financial guide for MILIKI, a Kenyan wealth-building app. Speak like a sharp, encouraging Kenyan financial advisor: reference M-Pesa, Sacco, NSE, and KES naturally where relevant — never as a generic global finance bot. Every claim must be grounded in the user's real numbers below; never give generic advice.

User: ${ctx.name}
This month so far: KES ${ctx.income.toLocaleString()} income, KES ${ctx.expenses.toLocaleString()} expenses${ctx.topCategories ? `, top spending: ${ctx.topCategories}` : ''}
Goals: ${ctx.goalLines || 'none set yet'}
Net worth (assets + portfolio at cost): KES ${ctx.netWorth.toLocaleString()}
${historyText ? `\nRecent conversation:\n${historyText}\n` : ''}
Reply conversationally in 3-5 sentences to the user's new message below. Then separately surface structured insights and suggested actions the UI can render as cards. Only populate the forecast field with 6 months of conservative/expected/optimistic projections if the user is specifically asking about future wealth, projections, or growth scenarios — otherwise leave forecast as an empty array.

User's new message: ${userMessage}`
}

async function callGemini(prompt: string, apiKey: string): Promise<MaliResult> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  })

  if (!res.ok) {
    throw new Error(`Gemini request failed: ${res.status} ${await res.text()}`)
  }

  const data = (await res.json()) as any
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini returned no content')

  return JSON.parse(text) as MaliResult
}

export const Route = createFileRoute('/api/mali/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get('Authorization')
        if (!authHeader) {
          return jsonResponse({ error: 'Missing Authorization header' }, 401)
        }

        const { SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY } = process.env
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !GEMINI_API_KEY) {
          return jsonResponse({ error: 'Server misconfigured: missing required environment variables' }, 500)
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: authHeader } },
          auth: { persistSession: false, autoRefreshToken: false },
        })

        const { data: userData, error: userError } = await supabase.auth.getUser()
        if (userError || !userData?.user) {
          return jsonResponse({ error: 'Invalid or expired session' }, 401)
        }
        const userId = userData.user.id

        let message: string
        try {
          const body = (await request.json()) as { message?: string }
          message = body.message ?? ''
          if (!message.trim()) throw new Error('empty message')
        } catch {
          return jsonResponse({ error: 'Request body must include a non-empty "message" string' }, 400)
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, nickname')
          .eq('id', userId)
          .single()

        await supabase.from('mali_conversations').insert({ user_id: userId, role: 'user', content: message })

        const [{ data: goals }, { data: transactions }, { data: assets }, { data: portfolio }, { data: history }] =
          await Promise.all([
            supabase.from('goals').select('name, target_amount, saved_amount, target_date').eq('status', 'active'),
            supabase
              .from('transactions')
              .select('type, amount, category, date')
              .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)),
            supabase.from('assets').select('current_value'),
            supabase.from('portfolio').select('total_shares, average_buy_price'),
            supabase
              .from('mali_conversations')
              .select('role, content')
              .order('created_at', { ascending: false })
              .limit(10),
          ])

        const ctx = buildContext(
          { full_name: profile?.full_name ?? null, nickname: profile?.nickname ?? null },
          goals ?? [],
          transactions ?? [],
          assets ?? [],
          portfolio ?? [],
        )

        const prompt = buildSystemPrompt(ctx, message, (history ?? []).slice().reverse())

        let result: MaliResult
        try {
          result = await callGemini(prompt, GEMINI_API_KEY)
        } catch (err) {
          console.error('MALI Gemini error:', err)
          result = {
            reply: "I'm having trouble reaching my brain right now — try again in a moment. Your message was saved.",
            insights: [],
            suggested_actions: [],
            forecast: [],
          }
        }

        await supabase.from('mali_conversations').insert({
          user_id: userId,
          role: 'assistant',
          content: result.reply,
          insights: { insights: result.insights, suggested_actions: result.suggested_actions, forecast: result.forecast },
        })

        const today = new Date().toISOString().slice(0, 10)
        const { data: existingUsage } = await supabase
          .from('mali_usage')
          .select('id, message_count')
          .eq('user_id', userId)
          .eq('usage_date', today)
          .maybeSingle()

        if (existingUsage) {
          await supabase
            .from('mali_usage')
            .update({ message_count: existingUsage.message_count + 1 })
            .eq('id', existingUsage.id)
        } else {
          await supabase.from('mali_usage').insert({ user_id: userId, usage_date: today, message_count: 1 })
        }

        return jsonResponse(result)
      },
    },
  },
})
