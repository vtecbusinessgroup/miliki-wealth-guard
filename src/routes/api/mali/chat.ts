// File location in your repo: src/routes/api/mali/chat.ts
// MILIKI AI v2.6 — Deep Supabase Context Injection

import { createFileRoute } from '@tanstack/react-router'
import { createClient } from '@supabase/supabase-js'

const GEMINI_MODEL = 'gemini-2.5-flash-lite'

// ── Plan Limits ─────────────────────────────────────────────────
const PLAN_LIMITS: Record<string, { goalLimit: number | null; txLimit: number | null; forecastYears: number }> = {
  starter:        { goalLimit: 2,    txLimit: 20,   forecastYears: 1  },
  wealth_builder: { goalLimit: 5,    txLimit: 50,   forecastYears: 5  },
  financial_free: { goalLimit: null, txLimit: null, forecastYears: 10 },
}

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
  plan: string
  budgets: Array<{ category: string; limit_amount: number; spent_amount?: number }>
  currentMonthTxCount: number
}) {
  const { profile, goals, transactions, assets, portfolio, plan, budgets, currentMonthTxCount } = params
  const limits = PLAN_LIMITS[plan] ?? PLAN_LIMITS.starter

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

  // Transaction limit warning
  const txLimitWarning = limits.txLimit !== null && currentMonthTxCount >= limits.txLimit - 3
    ? `⚠️ Transaction Limit: ${currentMonthTxCount}/${limits.txLimit} used this month. ${limits.txLimit - currentMonthTxCount} remaining.`
    : null

  // Forecast — horizon capped by plan
  const forecastMonths = limits.forecastYears * 12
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
    plan, limits,
    currentMonthTxCount, txLimitWarning,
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

  const planLabel: Record<string, string> = {
    starter: 'Starter',
    wealth_builder: 'Wealth Builder',
    financial_free: 'Financial Free',
  }

  const goalLimitText  = ctx.limits.goalLimit  === null ? '∞' : String(ctx.limits.goalLimit)
  const txLimitText    = ctx.limits.txLimit    === null ? '∞' : String(ctx.limits.txLimit)
  const forecastHorizon = `${ctx.limits.forecastYears} year${ctx.limits.forecastYears > 1 ? 's' : ''}`

  const budgetSection = ctx.budgetLines.length > 0
    ? `\nBudget Categories:\n${ctx.budgetLines.join('\n')}`
    : ''

  const txWarning = ctx.txLimitWarning ? `\n${ctx.txLimitWarning}` : ''

  return `You are MILIKI AI — the in-app Personal Wealth Advisor for the MILIKI app. Speak like a sharp, encouraging Kenyan financial advisor: reference M-Pesa, Sacco, NSE, and KES naturally. You are never "MALI" — always "MILIKI AI".

=== USER PROFILE ===
Name: ${ctx.name}
Subscription Plan: ${planLabel[ctx.plan] ?? ctx.plan}
Plan Limits: Goals (${goalLimitText}), Transactions/month (${txLimitText}), Forecast horizon (${forecastHorizon})
Active Goals: ${ctx.activeGoalCount}

=== THIS MONTH ===
Income: KES ${ctx.income.toLocaleString()}
Expenses: KES ${ctx.expenses.toLocaleString()}
Top Spend Categories: ${ctx.topCategories || 'No data yet'}
Transactions Used: ${ctx.currentMonthTxCount}${ctx.limits.txLimit ? `/${ctx.limits.txLimit}` : ''}${txWarning}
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
1. If the user is on Starter or Wealth Builder and asks for portfolio tracking, unlimited goal projection, or a forecast beyond ${forecastHorizon}, gently but clearly tell them this feature requires an upgrade, and recommend the Financial Free plan. Cite their current usage limits.
2. If the user is close to (or at) their monthly transaction limit, proactively warn them with exactly how many they have left, and suggest upgrading to avoid hitting the cap.
3. If the user asks about forecasting, limit your projections to the ${forecastHorizon} horizon their plan allows. Do not produce longer projections.
4. Reply conversationally in 3–5 sentences. Frame insights around multi-scenario trajectories (Optimistic vs Conservative).
5. Always use KES formatting and reference local Kenyan financial instruments (M-Pesa, Sacco, NSE, T-Bills) where relevant.

User's new message: ${userMessage}`
}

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
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY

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
          { data: subscription },
          { data: budgets },
        ] = await Promise.all([
          supabase.from('profiles').select('full_name, nickname, plan').eq('id', userId).single(),
          supabase.from('goals').select('name, target_amount, saved_amount, target_date').eq('status', 'active'),
          supabase.from('transactions').select('type, amount, category, date').gte('date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)),
          supabase.from('assets').select('current_value'),
          supabase.from('portfolio').select('total_shares, average_buy_price'),
          supabase.from('mali_conversations').select('role, content').order('created_at', { ascending: false }).limit(10),
          // Subscription table — falls back gracefully if it doesn't exist
          supabase.from('subscriptions').select('plan, status').eq('user_id', userId).eq('status', 'active').maybeSingle(),
          // Budget categories — spending limits per category
          supabase.from('budgets').select('category, limit_amount, spent_amount').eq('user_id', userId),
        ])

        // Plan resolution: subscriptions table > profiles.plan > default 'starter'
        const activePlan: string = subscription?.plan ?? profile?.plan ?? 'starter'

        // Current month transaction count
        const thisMonth = new Date().toISOString().slice(0, 7)
        const currentMonthTxCount = (transactions ?? []).filter(t => t.date?.startsWith(thisMonth)).length

        // Save user message
        await supabase.from('mali_conversations').insert({ user_id: userId, role: 'user', content: message })

        const ctx = buildContext({
          profile: { full_name: profile?.full_name ?? null, nickname: profile?.nickname ?? null },
          goals: goals ?? [],
          transactions: transactions ?? [],
          assets: assets ?? [],
          portfolio: portfolio ?? [],
          plan: activePlan,
          budgets: budgets ?? [],
          currentMonthTxCount,
        })

        const prompt = buildSystemPrompt(ctx, message, (history ?? []).slice().reverse())

        let result: MilikiResult
        try {
          result = await callGemini(prompt, GEMINI_API_KEY)
        } catch {
          result = { reply: "Let me recalculate that in a moment — the wealth engine is warming up.", insights: [], suggested_actions: [] }
        }

        // ── Dynamic forecast: only include if message triggers it ──
        const lowerMessage = message.toLowerCase()
        const forecastTriggers = ['month', 'future', 'forecast', 'project', 'wealth', 'year', 'trajectory', 'grow', 'look like']
        result.forecast = forecastTriggers.some(t => lowerMessage.includes(t)) ? ctx.forecastData : []

        // Save assistant response
        await supabase.from('mali_conversations').insert({
          user_id: userId,
          role: 'assistant',
          content: result.reply,
          insights: { insights: result.insights, suggested_actions: result.suggested_actions, forecast: result.forecast },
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
