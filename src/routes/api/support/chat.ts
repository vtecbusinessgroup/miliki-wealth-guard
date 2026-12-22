// File location in your repo: src/routes/api/support/chat.ts
// MILIKI Support Chat — AI Customer Service powered by Gemini
// Architecture mirrors src/routes/api/mali/chat.ts

import { createFileRoute } from '@tanstack/react-router'
import { createClient } from '@supabase/supabase-js'

const GEMINI_MODEL = 'gemini-2.5-flash-lite'

// ── Response schema ────────────────────────────────────────────────
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    suggested_actions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          route: { type: 'STRING' },
        },
        required: ['label', 'route'],
      },
    },
  },
  required: ['reply', 'suggested_actions'],
}

export type SupportResult = {
  reply: string
  suggested_actions: Array<{ label: string; route: string }>
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ── System prompt builder ──────────────────────────────────────────
function buildSupportPrompt(params: {
  name: string
  email: string
  conversationHistory: Array<{ role: string; content: string }>
  userMessage: string
}): string {
  const { name, email, conversationHistory, userMessage } = params

  const historyText = conversationHistory
    .map(m => `${m.role === 'user' ? 'User' : 'Support AI'}: ${m.content}`)
    .join('\n')

  return `You are MILIKI Support, a polite, professional, and helpful customer service representative for the MILIKI wealth management app. You have access to the user's account details to answer their questions accurately.

=== USER ACCOUNT ===
Name: ${name}
Email: ${email}

=== SUPPORT GUIDELINES ===
1. Be concise, warm, and solution-oriented. Address the user by their first name.
2. MILIKI is completely free: there are no plans, subscriptions, billing, limits or upgrades. If asked about pricing, say every feature is free for all users.
4. For bugs or issues you cannot resolve, instruct them to email support@vtecgroup.co.ke with a description of the issue.
5. For account deletion or data requests, direct them to Security & Privacy in their Profile settings.
6. Never suggest upgrading, paying, or any paid plan.
7. If the issue is unresolvable via app, always offer: "You can also reach our team at support@vtecgroup.co.ke or visit Help & Support in your Profile."
8. Keep replies under 4 sentences unless a step-by-step walkthrough is genuinely needed.
9. Always suggest a relevant route (in-app navigation path) where possible so the user can act immediately.
10. Never invent features that don't exist. If unsure, escalate to email support.

${historyText ? `=== CONVERSATION HISTORY ===\n${historyText}\n` : ''}

User's new message: ${userMessage}`
}

// ── Gemini call ────────────────────────────────────────────────────
async function callGemini(prompt: string, apiKey: string): Promise<SupportResult> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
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
    }
  )

  if (!res.ok) throw new Error(`Gemini failed: ${res.status}`)
  const data = (await res.json()) as any
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('No content from Gemini')
  return JSON.parse(text) as SupportResult
}

// ── Route handler ──────────────────────────────────────────────────
export const Route = createFileRoute('/api/support/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get('Authorization')
        if (!authHeader) return jsonResponse({ error: 'Missing token' }, 401)

        const SUPABASE_URL =
          process.env.SUPABASE_URL ||
          process.env.VITE_SUPABASE_URL ||
          import.meta.env.VITE_SUPABASE_URL
        const SUPABASE_ANON_KEY =
          process.env.SUPABASE_ANON_KEY ||
          process.env.VITE_SUPABASE_ANON_KEY ||
          import.meta.env.VITE_SUPABASE_ANON_KEY
        const GEMINI_API_KEY =
          process.env.GEMINI_API_KEY ||
          process.env.VITE_GEMINI_API_KEY ||
          import.meta.env.VITE_GEMINI_API_KEY

        if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !GEMINI_API_KEY) {
          return jsonResponse(
            { error: 'Server misconfigured', missing: { SUPABASE_URL: !SUPABASE_URL, SUPABASE_ANON_KEY: !SUPABASE_ANON_KEY, GEMINI_API_KEY: !GEMINI_API_KEY } },
            500
          )
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          global: { headers: { Authorization: authHeader } },
          auth: { persistSession: false, autoRefreshToken: false },
        })

        const { data: userData } = await supabase.auth.getUser()
        if (!userData?.user) return jsonResponse({ error: 'Unauthorized' }, 401)
        const userId   = userData.user.id
        const userEmail = userData.user.email ?? 'unknown@email.com'

        const body = (await request.json()) as {
          message?: string
          chat_id?: string
          history?: Array<{ role: string; content: string }>
        }
        const userMessage = (body.message ?? '').trim()
        if (!userMessage) return jsonResponse({ error: 'Empty message' }, 400)

        const { data: profile } = await supabase.from('profiles').select('full_name, nickname').eq('id', userId).single()
        const name = profile?.nickname ?? profile?.full_name ?? 'there'

        // Fetch recent conversation history (last 10 turns) from the messages JSONB
        const history: Array<{ role: string; content: string }> = body.history ?? []

        const prompt = buildSupportPrompt({
          name,
          email: userEmail,
          conversationHistory: history.slice(-10),
          userMessage,
        })

        let result: SupportResult
        try {
          result = await callGemini(prompt, GEMINI_API_KEY)
        } catch {
          result = {
            reply: "I'm having a moment — please try again shortly. If this keeps happening, email us at support@vtecgroup.co.ke.",
            suggested_actions: [{ label: 'Help & Support', route: '/profile/support' }],
          }
        }

        // Persist updated messages array to support_chats if chat_id provided
        if (body.chat_id) {
          const newMessages = [
            ...(history ?? []),
            { role: 'user', content: userMessage },
            { role: 'assistant', content: result.reply },
          ]
          await supabase
            .from('support_chats')
            .update({ messages: newMessages, status: 'open' })
            .eq('id', body.chat_id)
            .eq('user_id', userId)
        }

        return jsonResponse(result)
      },
    },
  },
})
