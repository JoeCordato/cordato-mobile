// Deploy: supabase functions deploy plaid-link-token
// Secrets needed:
//   supabase secrets set PLAID_CLIENT_ID=your_id PLAID_SECRET=your_secret PLAID_ENV=sandbox
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const PLAID_BASE = {
  sandbox:     'https://sandbox.plaid.com',
  development: 'https://development.plaid.com',
  production:  'https://production.plaid.com',
}[Deno.env.get('PLAID_ENV') || 'sandbox']

serve(async (req) => {
  const authHeader = req.headers.get('Authorization')!
  const supabase   = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const res = await fetch(`${PLAID_BASE}/link/token/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id:    Deno.env.get('PLAID_CLIENT_ID'),
      secret:       Deno.env.get('PLAID_SECRET'),
      client_name:  'Cordato & Company',
      country_codes:['US'],
      language:     'en',
      user:         { client_user_id: user.id },
      products:     ['transactions', 'auth', 'identity'],
    }),
  })
  const data = await res.json()
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } })
})
