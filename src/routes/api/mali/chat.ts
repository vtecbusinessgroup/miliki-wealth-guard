// File location in your repo: src/routes/api/mali/chat.ts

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
  },
  required: ['reply', 'insights', 'suggested_actions'],
}

type MaliResult = {
  reply: string
  insights: Array<{ type: string; title: string; detail: string; severity: string }>
  suggested_actions: Array<{ label: string; action_type: string }>
  forecast?: Array<{ month: string; expected: number; conservative: number; optimistic: number }>
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function monthKey(dateStr: string) {
  return dateStr.slice(0, 7)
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

  const ninetyDaysIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const ninetyDaysExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const averageMonthlySavings = Math.max(0, Math.round((ninetyDaysIncome - ninetyDaysExpenses) / 3))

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
      return `${g.name}: ${pct}% toward KES ${g.target_amount.toLocaleString()}`
    })
    .join('; ')

  const assetTotal = assets.reduce((s, a) => s + Number(a.current_value), 0)
  const portfolioTotal = portfolio.reduce((s, p) => s + Number(p.total_shares) * Number(p.average_buy_price), 0)
  const netWorth = assetTotal + portfolioTotal

  // CALCULATE THREE INTERCONNECTED PATHS (Expected, Conservative, Optimistic)
  const forecastData = []
  let expectedPath = netWorth
  let conservativePath = netWorth
  let optimisticPath = netWorth
  const now = new Date()

  for (let i = 1; i <= 6; i++) {
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const monthStr = nextMonth.toLocaleDateString('en-US', { month: 'short' })

    // 1. Expected Baseline (Current trend lines)
    expectedPath += averageMonthlySavings

    // 2. Conservative Scenario (Market dips or increased spending friction)
    conservativePath += Math.round(averageMonthlySavings * 0.75)

    // 3. Optimistic Scenario (Aggressive savings + 10% compounding investment yields)
    optimisticPath = Math.round((optimisticPath + (averageMonthlySavings * 1.2)) * (1 + 0.10 / 12))

    forecastData.push({
      month: monthStr,
      expected: expectedPath,
      conservative: conservativePath,
      optimistic: optimisticPath
    })
  }

  const name = profile.nickname || profile.full_name || 'there'

  return { name, income, expenses, topCategories, goalLines, netWorth, averageMonthlySavings, forecastData }
}

function buildSystemPrompt(
  ctx: ReturnType<typeof buildContext>,
  userMessage: string,
  history: Array<{ role: string; content: string }>,
) {
  const historyText = history.map((m) => `${m.role === 'user' ? 'User' : 'MALI'}: ${m.content}`).join('\n')

  return `You are MALI — My AI for Life and Investments, the in-app financial guide for MILIKI. Speak like a sharp, encouraging Kenyan financial advisor: reference M-Pesa, Sacco, NSE, and KES naturally.

User: ${ctx.name}
This month: KES ${ctx.income.toLocaleString()} income, KES ${ctx.expenses.toLocaleString()} expenses
Net worth: KES ${ctx.netWorth.toLocaleString()}
Historical Trajectory: Saving KES ${ctx.averageMonthlySavings.toLocaleString()}/mo.

${historyText ? `\nRecent conversation:\n${historyText}\n` : ''}

Reply conversationally in 3-5 sentences. Frame insights around multi-scenario trajectories (Optimistic growth with investments vs Conservative assumptions).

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

  if (!res.ok) throw new Error(`Gemini failed: ${res.status}`)
  const data = (await res.json()) as any
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('No content from Gemini')
  return JSON.parse(text) as MaliResult
}

export const Route = createFileRoute('/api/mali/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get('Authorization')
        if (!authHeader) return jsonResponse({ error: 'Missing token' }, 401)

        // Reads the same VITE_-prefixed variables already set in Cloudflare Pages.
        // Cloudflare exposes every dashboard variable to the Worker runtime regardless
        // of prefix — VITE_ only controls what Vite inlines into the client bundle.
        const { VITE_SUPABASE_PROJECT_ID, VITE_SUPABASE_ANON_KEY, VITE_GEMINI_API_KEY } = process.env
        const SUPABASE_URL = VITE_SUPABASE_PROJECT_ID
          ? `https://${VITE_SUPABASE_PROJECT_ID}.supabase.co`
          : undefined
        const SUPABASE_ANON_KEY = VITE_SUPABASE_ANON_KEY
        const GEMINI_API_KEY = VITE_GEMINI_API_KEY

        if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !GEMINI_API_KEY) {
          return jsonResponse({
            error: 'Server misconfigured',
            missing: {
              SUPABASE_URL: !SUPABASE_URL,
              SUPABASE_ANON_KEY: !SUPABASE_ANON_KEY,
              GEMINI_API_KEY: !GEMINI_API_KEY,
            },
          }, 500)
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: authHeader } },
          auth: { persistSession: false, autoRefreshToken: false },
        })

        const { data: userData } = await supabase.auth.getUser()
        if (!userData?.user) return jsonResponse({ error: 'Unauthorized' }, 401)
        const userId = userData.user.id

        const body = (await request.json()) as { message?: string }
        const message = body.message ?? ''

        const { data: profile } = await supabase.from('profiles').select('full_name, nickname').eq('id', userId).single()

        await supabase.from('mali_conversations').insert({ user_id: userId, role: 'user', content: message })

        const [{ data: goals }, { data: transactions }, { data: assets }, { data: portfolio }, { data: history }] =
          await Promise.all([
            supabase.from('goals').select('name, target_amount, saved_amount, target_date').eq('status', 'active'),
            supabase.from('transactions').select('type, amount, category, date').gte('date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)),
            supabase.from('assets').select('current_value'),
            supabase.from('portfolio').select('total_shares, average_buy_price'),
            supabase.from('mali_conversations').select('role, content').order('created_at', { ascending: false }).limit(10),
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
        } catch {
          result = { reply: "Let's recalculate that in a moment.", insights: [], suggested_actions: [] }
        }

        const lowerMessage = message.toLowerCase()
        const triggers = ['month', 'future', 'forecast', 'project', 'wealth', 'year', 'trajectory', 'grow', 'look like']
        result.forecast = triggers.some(t => lowerMessage.includes(t)) ? ctx.forecastData : []

        await supabase.from('mali_conversations').insert({
          user_id: userId,
          role: 'assistant',
          content: result.reply,
          insights: { insights: result.insights, suggested_actions: result.suggested_actions, forecast: result.forecast },
        })

        const today = new Date().toISOString().slice(0, 10)
        const { data: usage } = await supabase.from('mali_usage').select('id, message_count').eq('user_id', userId).eq('usage_date', today).maybeSingle()
        if (usage) {
          await supabase.from('mali_usage').update({ message_count: usage.message_count + 1 }).eq('id', usage.id)
        } else {
          await supabase.from('mali_usage').insert({ user_id: userId, usage_date: today, message_count: 1 })
        }

        return jsonResponse(result)
      },
    },
  },
})
