const { SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !GEMINI_API_KEY) {
  return jsonResponse({ error: 'Server misconfigured: missing required environment variables' }, 500)
}