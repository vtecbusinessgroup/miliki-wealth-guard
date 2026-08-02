// File location in your repo: src/routes/api/mali/send-report.ts
// MILIKI AI v2.6 — Email Wealth Report Endpoint

import { createFileRoute } from '@tanstack/react-router'
import { createClient } from '@supabase/supabase-js'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ── HTML Email Template ──────────────────────────────────────────
function buildEmailHtml(params: {
  userName: string
  userEmail: string
  netWorth: number
  income: number
  expenses: number
  wealthScore: number
  wealthGrade: string
  activeGoals: Array<{ name: string; target_amount: number; saved_amount: number }>
  budgets: Array<{ category: string; limit_amount: number; spent_amount: number }>
  recentMessages: Array<{ role: string; content: string }>
  generatedAt: string
}): string {
  const {
    userName, netWorth, income, expenses,
    wealthScore, wealthGrade,
    activeGoals, budgets, recentMessages, generatedAt,
  } = params

  const gradeColor: Record<string, string> = {
    A: '#10B981', B: '#6B98C9', C: '#D4AF6A', D: '#F97316', F: '#EF4444',
  }
  const scoreColor = gradeColor[wealthGrade] ?? '#D4AF6A'

  const goalsRows = activeGoals.map(g => {
    const pct = g.target_amount > 0 ? Math.round((g.saved_amount / g.target_amount) * 100) : 0
    return `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:#F1EEE6;">${g.name}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:#D4AF6A;font-family:monospace;">KES ${g.saved_amount.toLocaleString()}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:#9A9A9F;font-family:monospace;">KES ${g.target_amount.toLocaleString()}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:${pct >= 80 ? '#10B981' : pct >= 50 ? '#D4AF6A' : '#F97316'};">${pct}%</td>
      </tr>`
  }).join('')

  const budgetRows = budgets.map(b => {
    const pct = b.limit_amount > 0 ? Math.round((b.spent_amount / b.limit_amount) * 100) : 0
    const statusColor = pct >= 100 ? '#EF4444' : pct >= 85 ? '#F97316' : '#10B981'
    const status = pct >= 100 ? 'Over Budget' : pct >= 85 ? 'Near Limit' : 'On Track'
    return `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:#F1EEE6;">${b.category}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:#9A9A9F;font-family:monospace;">KES ${b.spent_amount.toLocaleString()}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:#9A9A9F;font-family:monospace;">KES ${b.limit_amount.toLocaleString()}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #1C1D24;color:${statusColor};">${status}</td>
      </tr>`
  }).join('')

  const chatSummary = recentMessages.slice(-6).map(m => {
    const isUser = m.role === 'user'
    const bg    = isUser ? '#1A1C24' : '#111218'
    const label = isUser ? 'You' : 'MILIKI AI'
    const color = isUser ? '#F1EEE6' : '#D4AF6A'
    return `
      <div style="margin-bottom:10px;padding:12px 14px;background:${bg};border-radius:10px;border-left:3px solid ${color};">
        <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:0.05em;">${label}</p>
        <p style="margin:0;font-size:13px;color:#C8C5BD;line-height:1.55;">${m.content.slice(0, 300)}${m.content.length > 300 ? '…' : ''}</p>
      </div>`
  }).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your MILIKI AI Wealth Report</title>
</head>
<body style="margin:0;padding:0;background:#07080B;font-family:Inter,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#07080B;">
    <tr><td align="center" style="padding:32px 16px;">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1A1A0F,#0B0C10);border-radius:16px 16px 0 0;padding:32px 32px 24px;border-bottom:1px solid #2A2C38;text-align:center;">
            <p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#10B981;text-transform:uppercase;letter-spacing:0.12em;">MILIKI — Personal Wealth Advisor</p>
            <h1 style="margin:0 0 8px;font-size:26px;font-weight:800;color:#D4AF6A;letter-spacing:0.02em;">Your Wealth Report</h1>
            <p style="margin:0;font-size:13px;color:#9A9A9F;">Generated for <strong style="color:#F1EEE6;">${userName}</strong> on ${generatedAt}</p>
          </td>
        </tr>

        <!-- Score + Net Worth -->
        <tr>
          <td style="background:#0B0C10;padding:24px 32px;border-bottom:1px solid #1C1D24;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="50%" style="padding-right:12px;">
                  <div style="background:#111218;border:1px solid #1C1D24;border-radius:12px;padding:20px;text-align:center;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.08em;">Wealth Score</p>
                    <p style="margin:0;font-size:40px;font-weight:900;color:${scoreColor};line-height:1;">${wealthScore}</p>
                    <p style="margin:4px 0 0;font-size:13px;font-weight:700;color:${scoreColor};">Grade ${wealthGrade}</p>
                  </div>
                </td>
                <td width="50%" style="padding-left:12px;">
                  <div style="background:#111218;border:1px solid #1C1D24;border-radius:12px;padding:20px;text-align:center;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.08em;">Net Worth</p>
                    <p style="margin:0;font-size:22px;font-weight:900;color:#D4AF6A;line-height:1.2;font-family:monospace;">KES ${netWorth.toLocaleString()}</p>
                  </div>
                </td>
              </tr>
              <tr>
                <td colspan="2" style="padding-top:16px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="background:#111218;border:1px solid #1C1D24;border-radius:10px;padding:14px;text-align:center;">
                        <p style="margin:0 0 2px;font-size:10px;color:#9A9A9F;text-transform:uppercase;">This Month Income</p>
                        <p style="margin:0;font-size:16px;font-weight:700;color:#10B981;font-family:monospace;">KES ${income.toLocaleString()}</p>
                      </td>
                      <td width="12"></td>
                      <td style="background:#111218;border:1px solid #1C1D24;border-radius:10px;padding:14px;text-align:center;">
                        <p style="margin:0 0 2px;font-size:10px;color:#9A9A9F;text-transform:uppercase;">This Month Expenses</p>
                        <p style="margin:0;font-size:16px;font-weight:700;color:#F97316;font-family:monospace;">KES ${expenses.toLocaleString()}</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        ${activeGoals.length > 0 ? `
        <!-- Goals -->
        <tr>
          <td style="background:#0B0C10;padding:0 32px 24px;border-bottom:1px solid #1C1D24;">
            <p style="margin:0 0 12px;font-size:12px;font-weight:700;color:#D4AF6A;text-transform:uppercase;letter-spacing:0.08em;">Active Goals</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#111218;border:1px solid #1C1D24;border-radius:12px;overflow:hidden;">
              <thead>
                <tr style="background:#14151C;">
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Goal</th>
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Saved</th>
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Target</th>
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Progress</th>
                </tr>
              </thead>
              <tbody>${goalsRows}</tbody>
            </table>
          </td>
        </tr>` : ''}

        ${budgets.length > 0 ? `
        <!-- Budget -->
        <tr>
          <td style="background:#0B0C10;padding:0 32px 24px;border-bottom:1px solid #1C1D24;">
            <p style="margin:0 0 12px;font-size:12px;font-weight:700;color:#D4AF6A;text-transform:uppercase;letter-spacing:0.08em;">Budget Categories</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#111218;border:1px solid #1C1D24;border-radius:12px;overflow:hidden;">
              <thead>
                <tr style="background:#14151C;">
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Category</th>
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Spent</th>
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Limit</th>
                  <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;color:#9A9A9F;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #1C1D24;">Status</th>
                </tr>
              </thead>
              <tbody>${budgetRows}</tbody>
            </table>
          </td>
        </tr>` : ''}

        ${recentMessages.length > 0 ? `
        <!-- Chat Summary -->
        <tr>
          <td style="background:#0B0C10;padding:0 32px 24px;border-bottom:1px solid #1C1D24;">
            <p style="margin:0 0 12px;font-size:12px;font-weight:700;color:#D4AF6A;text-transform:uppercase;letter-spacing:0.08em;">Recent AI Session Highlights</p>
            ${chatSummary}
          </td>
        </tr>` : ''}

        <!-- Footer -->
        <tr>
          <td style="background:#0B0C10;border-radius:0 0 16px 16px;padding:20px 32px;text-align:center;border-top:1px solid #1C1D24;">
            <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#D4AF6A;">MILIKI — Your Wealth Journey Starts Here</p>
            <p style="margin:0;font-size:11px;color:#555;line-height:1.6;">This report is for informational purposes only. Not financial advice.<br/>© VTEC Group · reports@vtecgroup.co.ke</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

export const Route = createFileRoute('/api/mali/send-report')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get('Authorization')
        if (!authHeader) return jsonResponse({ error: 'Missing token' }, 401)

        const projectId = process.env.SUPABASE_PROJECT_ID || process.env.VITE_SUPABASE_PROJECT_ID || import.meta.env.VITE_SUPABASE_PROJECT_ID
        const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || (projectId ? `https://${projectId}.supabase.co` : undefined)
        const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
        const RESEND_API_KEY = process.env.RESEND_API_KEY || import.meta.env.RESEND_API_KEY

        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
          return jsonResponse({ error: 'Server misconfigured: missing Supabase credentials' }, 500)
        }
        if (!RESEND_API_KEY) {
          return jsonResponse({ error: 'Server misconfigured: RESEND_API_KEY not set' }, 500)
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: authHeader } },
          auth: { persistSession: false, autoRefreshToken: false },
        })

        const { data: userData } = await supabase.auth.getUser()
        if (!userData?.user) return jsonResponse({ error: 'Unauthorized' }, 401)

        const userId    = userData.user.id
        const userEmail = userData.user.email
        if (!userEmail) return jsonResponse({ error: 'No email on file for this account' }, 400)

        // ── Fetch financial snapshot + last 50 chat messages ────
        const thisMonth = new Date().toISOString().slice(0, 7)

        const [
          { data: profile },
          { data: goals },
          { data: transactions },
          { data: assets },
          { data: portfolio },
          { data: budgets },
          { data: recentMessages },
        ] = await Promise.all([
          supabase.from('profiles').select('full_name, nickname, plan').eq('id', userId).single(),
          supabase.from('goals').select('name, target_amount, saved_amount').eq('status', 'active'),
          supabase.from('transactions').select('type, amount, date').gte('date', `${thisMonth}-01`),
          supabase.from('assets').select('current_value'),
          supabase.from('portfolio').select('total_shares, average_buy_price'),
          supabase.from('budgets').select('category, limit_amount, spent_amount').eq('user_id', userId),
          supabase.from('mali_conversations')
            .select('role, content')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(50),
        ])

        // Compute summary stats
        const income   = (transactions ?? []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
        const expenses = (transactions ?? []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
        const assetTotal     = (assets ?? []).reduce((s, a) => s + Number(a.current_value), 0)
        const portfolioTotal = (portfolio ?? []).reduce((s, p) => s + Number(p.total_shares) * Number(p.average_buy_price), 0)
        const netWorth       = assetTotal + portfolioTotal

        const savingsRate    = income > 0 ? Math.max(0, (income - expenses) / income) : 0
        const avgGoalProgress = (goals ?? []).length > 0
          ? (goals ?? []).map(g => g.target_amount > 0 ? Math.min(1, g.saved_amount / g.target_amount) : 0)
              .reduce((a, b) => a + b, 0) / (goals ?? []).length
          : 0
        const budgetAdherence = (budgets ?? []).length > 0
          ? (budgets ?? []).filter(b => (b.spent_amount ?? 0) <= b.limit_amount).length / (budgets ?? []).length
          : 1

        // Simple score for email (mirrors chat.ts logic)
        const wealthScore = Math.min(100, Math.round(
          savingsRate * 35 + avgGoalProgress * 25 + budgetAdherence * 20 +
          Math.min(10, (netWorth / 100000) * 10) + 10
        ))
        const wealthGrade = wealthScore >= 80 ? 'A' : wealthScore >= 65 ? 'B' : wealthScore >= 50 ? 'C' : wealthScore >= 35 ? 'D' : 'F'

        const userName = profile?.nickname || profile?.full_name || userEmail.split('@')[0]
        const generatedAt = new Date().toLocaleDateString('en-KE', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
          hour: '2-digit', minute: '2-digit',
        })

        const htmlBody = buildEmailHtml({
          userName,
          userEmail,
          netWorth,
          income,
          expenses,
          wealthScore,
          wealthGrade,
          activeGoals: goals ?? [],
          budgets: (budgets ?? []).map(b => ({ ...b, spent_amount: b.spent_amount ?? 0 })),
          recentMessages: (recentMessages ?? []).slice().reverse(),
          generatedAt,
        })

        // ── Send via Resend ──────────────────────────────────────
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: 'MILIKI AI Reports <reports@vtecgroup.co.ke>',
            to: [userEmail],
            subject: 'Your MILIKI AI Wealth Report',
            html: htmlBody,
          }),
        })

        if (!resendRes.ok) {
          const resendError = await resendRes.json().catch(() => ({}))
          console.error('Resend error:', resendError)
          return jsonResponse({ error: 'Failed to send email', detail: resendError }, 502)
        }

        const resendData = await resendRes.json()
        return jsonResponse({ success: true, messageId: resendData.id, sentTo: userEmail })
      },
    },
  },
})
