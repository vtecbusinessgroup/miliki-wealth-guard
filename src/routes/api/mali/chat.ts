// File location in your repo: src/routes/api/mali/chat.ts
// MILIKI AI v2027.1 — Deep Supabase Context Injection

import { createFileRoute } from '@tanstack/react-router'
import { createClient } from '@supabase/supabase-js'

const GEMINI_MODEL = 'gemini-2.5-flash-lite'

// Forecast horizon offered to every user (all features are free)
const FORECAST_YEARS = 10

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

type MilikiResult = {
  pie?: Array<{ name: string; value: number }>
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

// ── Wealth Score Logic ───────────────────────────────────────────
function computeWealthScore(params: {
  savingsRate: number    // 0–1
  goalsProgress: number  // 0–1 average across goals
  budgetAdherence: number // 0–1
  netWorth: number
  txCount: number
}): { score: number; grade: string; breakdown: Record<string, number> } {
  const savingsScore     = Math.round(params.savingsRate * 35)
  const goalsScore       = Math.round(params.goalsProgress * 25)
  const budgetScore      = Math.round(params.budgetAdherence * 20)
  const netWorthScore    = Math.min(10, Math.round((params.netWorth / 100000) * 10))
  const activityScore    = Math.min(10, Math.round((params.txCount / 20) * 10))

  const total = savingsScore + goalsScore + budgetScore + netWorthScore + activityScore
  const grade =
    total >= 80 ? 'A' :
    total >= 65 ? 'B' :
    total >= 50 ? 'C' :
    total >= 35 ? 'D' : 'F'

  return {
    score: total,
    grade,
    breakdown: { savingsScore, goalsScore, budgetScore, netWorthScore, activityScore },
  }
}

// ── Context Builder ──────────────────────────────────────────────
function buildContext(params: {
  profile: { full_name: string | null; nickname: string | null }
  goals: Array<{ name: string; target_amount: number; saved_amount: number; target_date: string | null }>
  transactions: Array<{ type: string; amount: number; category: string | null; date: string }>
  assets: Array<{ current_value: number }>
  portfolio: Array<{ total_shares: number; average_buy_price: number }>
  budgets: Array<{ category: string; limit_amount: number; spent_amount?: number }>
  currentMonthTxCount: number
}) {
  const { profile, goals, transactions, assets, portfolio, budgets, currentMonthTxCount } = params

  const thisMonth = monthKey(new Date().toISOString())
  const monthTx = transactions.filter((t) => monthKey(t.date) === thisMonth)

  const income   = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const expenses = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  const ninetyDaysIncome   = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const ninetyDaysExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const averageMonthlySavings = Math.max(0, Math.round((ninetyDaysIncome - ninetyDaysExpenses) / 3))
  const savingsRate = income > 0 ? Math.max(0, (income - expenses) / income) : 0

  // Top spending categories this month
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

  // Goals summary
  const goalsProgressValues = goals.map(g =>
    g.target_amount > 0 ? Math.min(1, g.saved_amount / g.target_amount) : 0
  )
  const avgGoalsProgress = goalsProgressValues.length > 0
    ? goalsProgressValues.reduce((a, b) => a + b, 0) / goalsProgressValues.length
    : 0

  const goalLines = goals
    .map((g) => {
      const pct = g.target_amount > 0 ? Math.round((g.saved_amount / g.target_amount) * 100) : 0
      return `${g.name}: ${pct}% toward KES ${g.target_amount.toLocaleString()}`
    })
    .join('; ')

  // Net worth
  const assetTotal     = assets.reduce((s, a) => s + Number(a.current_value), 0)
  const portfolioTotal = portfolio.reduce((s, p) => s + Number(p.total_shares) * Number(p.average_buy_price), 0)
  const netWorth       = assetTotal + portfolioTotal

  // Budget adherence
  const budgetLines = budgets.map(b => {
    const spent = b.spent_amount ?? 0
    const pct   = b.limit_amount > 0 ? Math.round((spent / b.limit_amount) * 100) : 0
    return `${b.category}: KES ${spent.toLocaleString()} / KES ${b.limit_amount.toLocaleString()} (${pct}%)`
  })
  const budgetAdherence = budgets.length > 0
    ? budgets.filter(b => (b.spent_amount ?? 0) <= b.limit_amount).length / budgets.length
    : 1

  // Wealth score
  const wealthScore = computeWealthScore({
    savingsRate,
    goalsProgress: avgGoalsProgress,
    budgetAdherence,
    netWorth,
    txCount: currentMonthTxCount,
  })

  // Forecast horizon
  const forecastMonths = FORECAST_YEARS * 12
  const forecastData = []
  let expectedPath    = netWorth
  let conservativePath = netWorth
  let optimisticPath  = netWorth
  const now = new Date()

  for (let i = 1; i <= forecastMonths; i++) {
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const monthStr  = nextMonth.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })

    expectedPath     += averageMonthlySavings
    conservativePath += Math.round(averageMonthlySavings * 0.75)
    optimisticPath    = Math.round((optimisticPath + (averageMonthlySavings * 1.2)) * (1 + 0.10 / 12))

    forecastData.push({ month: monthStr, expected: expectedPath, conservative: conservativePath, optimistic: optimisticPath })
  }

  const name = profile.nickname || profile.full_name || 'there'

  return {
    name, income, expenses, topCategories, goalLines, netWorth,
    averageMonthlySavings, forecastData,
    currentMonthTxCount,
    budgetLines, wealthScore,
    activeGoalCount: goals.length,
  }
}

// ── System Prompt Builder ────────────────────────────────────────
function buildSystemPrompt(
  ctx: ReturnType<typeof buildContext>,
  userMessage: string,
  history: Array<{ role: string; content: string }>,
) {
  const historyText = history.map((m) => `${m.role === 'user' ? 'User' : 'MILIKI AI'}: ${m.content}`).join('\n')

  const budgetSection = ctx.budgetLines.length > 0
    ? `\nBudget Categories:\n${ctx.budgetLines.join('\n')}`
    : ''

  return `You are MILIKI AI — the in-app Personal Wealth Advisor for the MILIKI app. Speak like a sharp, encouraging Kenyan financial advisor: reference M-Pesa, Sacco, NSE, and KES naturally. You are never "MALI" — always "MILIKI AI".

=== USER PROFILE ===
Name: ${ctx.name}
Active Goals: ${ctx.activeGoalCount}

=== THIS MONTH ===
Income: KES ${ctx.income.toLocaleString()}
Expenses: KES ${ctx.expenses.toLocaleString()}
Top Spend Categories: ${ctx.topCategories || 'No data yet'}
Transactions This Month: ${ctx.currentMonthTxCount}
${budgetSection}

=== WEALTH SNAPSHOT ===
Net Worth: KES ${ctx.netWorth.toLocaleString()}
Avg Monthly Savings: KES ${ctx.averageMonthlySavings.toLocaleString()}
Wealth Score: ${ctx.wealthScore.score}/100 (Grade ${ctx.wealthScore.grade})
Score Breakdown: Savings ${ctx.wealthScore.breakdown.savingsScore}/35, Goals ${ctx.wealthScore.breakdown.goalsScore}/25, Budget ${ctx.wealthScore.breakdown.budgetScore}/20, Net Worth ${ctx.wealthScore.breakdown.netWorthScore}/10, Activity ${ctx.wealthScore.breakdown.activityScore}/10

=== GOALS ===
${ctx.goalLines || 'No active goals.'}

${historyText ? `=== RECENT CONVERSATION ===\n${historyText}\n` : ''}

=== STRICT INSTRUCTIONS ===
1. All MILIKI features are free for every user. Never mention plans, upgrades, subscriptions, limits or payments, and never tell a user a feature is locked.
2. If the user asks about forecasting, give projections over whatever horizon they ask for (up to 10 years).
3. Reply conversationally in 3–5 sentences. Frame insights around multi-scenario trajectories (Optimistic vs Conservative).
4. Always use KES formatting and reference local Kenyan financial instruments (M-Pesa, Sacco, NSE, T-Bills) where relevant.

User's new message: ${userMessage}`
}

// Answers that need no AI: free, instant, and private details never leave MILIKI.
function localReply(msg: string, me: { name: string; email: string; id: string; since: string }, goals: any[]) {
  const m = msg.toLowerCase()
  const short = m.split(/\s+/).length <= 14
  if (short && /(who am i|\bmy (miliki )?(account )?(id|name|e-?mail|account (details|number|info))\b)/.test(m) && /(what|who|show|tell|give|which)/.test(m))
    return `Here is your MILIKI profile 👤\n\n| Detail | Value |\n|---|---|\n| Name | ${me.name} |\n| Email | ${me.email} |\n| Account ID | ${me.id} |\n| Member since | ${me.since} |`
  if (/goal/.test(m) && /(table|breakdown|list)/.test(m) && goals.length)
    return `Here are your active goals 🎯\n\n| Goal | Saved | Target | Progress |\n|---|---|---|---|\n` + goals.map(g =>
      `| ${String(g.name).replace(/\|/g, '/')} | KES ${Number(g.saved_amount).toLocaleString()} | KES ${Number(g.target_amount).toLocaleString()} | ${Math.round((Number(g.saved_amount) / Number(g.target_amount || 1)) * 100)}% |`).join('\n')
  return null
}

function spendingPie(msg: string, tx: any[]) {
  if (!/(spen[dt]|money go|expense|pie|chart|matumizi)/i.test(msg)) return []
  const month = new Date().toISOString().slice(0, 7)
  const totals: Record<string, number> = {}
  tx.filter(t => t.type === 'expense' && t.date?.startsWith(month)).forEach(t => { totals[t.category || 'Other'] = (totals[t.category || 'Other'] ?? 0) + Number(t.amount) })
  return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value }))
}

const hash = (text: string) => { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i); return (h >>> 0).toString(36) }

async function callGemini(prompt: string, apiKey: string): Promise<MilikiResult> {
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
  return JSON.parse(text) as MilikiResult
}

export const Route = createFileRoute('/api/mali/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get('Authorization')
        if (!authHeader) return jsonResponse({ error: 'Missing token' }, 401)

        const projectId = process.env.SUPABASE_PROJECT_ID || process.env.VITE_SUPABASE_PROJECT_ID || import.meta.env.VITE_SUPABASE_PROJECT_ID
        const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || (projectId ? `https://${projectId}.supabase.co` : undefined)
        const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY

        if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !GEMINI_API_KEY) {
          return jsonResponse({ error: 'Server misconfigured', missing: { SUPABASE_URL: !SUPABASE_URL, SUPABASE_ANON_KEY: !SUPABASE_ANON_KEY, GEMINI_API_KEY: !GEMINI_API_KEY } }, 500)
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

        // ── Fetch everything in parallel ───────────────────────
        const [
          { data: profile },
          { data: goals },
          { data: transactions },
          { data: assets },
          { data: portfolio },
          { data: history },
          { data: budgets },
        ] = await Promise.all([
          supabase.from('profiles').select('full_name, nickname, miliki_id, created_at').eq('id', userId).single(),
          supabase.from('goals').select('name, target_amount, saved_amount, target_date').eq('status', 'active'),
          supabase.from('transactions').select('type, amount, category, date').gte('date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)),
          supabase.from('assets').select('name, asset_type, current_value'),
          supabase.from('portfolio').select('total_shares, average_buy_price'),
          supabase.from('mali_conversations').select('role, content').order('created_at', { ascending: false }).limit(10),
          // Budget categories — spending limits per category
          supabase.from('budgets').select('category, limit_amount, spent_amount').eq('user_id', userId),
        ])

        // Current month transaction count
        const thisMonth = new Date().toISOString().slice(0, 7)
        const currentMonthTxCount = (transactions ?? []).filter(t => t.date?.startsWith(thisMonth)).length

        const today0 = new Date().toISOString().slice(0, 10)

        // Save user message
        await supabase.from('mali_conversations').insert({ user_id: userId, role: 'user', content: message })

        const ctx = buildContext({
          profile: { full_name: profile?.full_name ?? null, nickname: profile?.nickname ?? null },
          goals: goals ?? [],
          transactions: transactions ?? [],
          assets: assets ?? [],
          portfolio: portfolio ?? [],
          budgets: budgets ?? [],
          currentMonthTxCount,
        })

        const holdings = (assets ?? []).map((x: any) => `${x.name} (${x.asset_type}): KES ${Number(x.current_value).toLocaleString()}`).join('\n')
        const prompt = buildSystemPrompt(ctx, message, (history ?? []).slice().reverse())
          + `\n\nTracked assets:\n${holdings || 'None yet.'}\n\nStyle: warm, local Kenyan voice. Reply in the user's language (English, Swahili or Sheng). Use one to three fitting emojis. When figures compare better side by side, include a markdown table. A spending pie chart is added by the app, so never draw one in text. Never invent figures.`

        const local = localReply(message, {
          name: profile?.full_name ?? ctx.name,
          email: userData.user.email ?? 'Not set',
          id: profile?.miliki_id ?? 'Not assigned',
          since: profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'Unknown',
        }, goals ?? [])

        // Same question on the same figures today: reuse the answer and save quota.
        const cacheKey = message.trim().split(/\s+/).length >= 4
          ? hash(JSON.stringify([message.trim().toLowerCase(), today0, ctx, holdings])) : null
        const fallback = (reply: string): MilikiResult => ({ reply, insights: [], suggested_actions: [] })

        let result: MilikiResult | null = local ? fallback(local) : null
        let cacheable = false
        if (!result && cacheKey) {
          const { data: hit } = await supabase.from('mali_conversations').select('content, insights').eq('user_id', userId).eq('role', 'assistant').eq('insights->>cacheKey', cacheKey).limit(1).maybeSingle()
          if (hit) { result = { reply: hit.content, insights: (hit.insights as any)?.insights ?? [], suggested_actions: (hit.insights as any)?.suggested_actions ?? [] }; cacheable = true }
        }
        if (!result) {
          const { count } = await supabase.from('mali_conversations').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('role', 'user').gte('created_at', new Date(Date.now() - 60_000).toISOString())
          if ((count ?? 0) > 6) result = fallback('Pole, that was quick fire ⏳ Give me a minute, then ask again.')
        }
        if (!result) {
          try {
            result = await callGemini(prompt, GEMINI_API_KEY)
            cacheable = true
          } catch (e: any) {
            console.error('MILIKI AI:', e?.message)
            result = fallback(String(e?.message).includes('429')
              ? 'Many people are asking me at once 😅 Please try again in a minute. Your profile and goal tables still work.'
              : 'I could not finish that one. Please try again shortly.')
          }
        }
        result.pie = spendingPie(message, transactions ?? [])

        // ── Dynamic forecast: only include if message triggers it ──
        const lowerMessage = message.toLowerCase()
        const forecastTriggers = ['month', 'future', 'forecast', 'project', 'wealth', 'year', 'trajectory', 'grow', 'look like']
        result.forecast = forecastTriggers.some(t => lowerMessage.includes(t)) ? ctx.forecastData : []

        // Save assistant response
        await supabase.from('mali_conversations').insert({
          user_id: userId,
          role: 'assistant',
          content: result.reply,
          insights: { insights: result.insights, suggested_actions: result.suggested_actions, forecast: result.forecast, pie: result.pie, cacheKey: cacheable ? cacheKey : null },
        })

        // Update daily usage counter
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
