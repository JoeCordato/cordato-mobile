// Deploy: supabase functions deploy plaid-exchange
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

  const { public_token, metadata } = await req.json()

  // 1. Exchange public token for access token
  const exchRes = await fetch(`${PLAID_BASE}/item/public_token/exchange`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: Deno.env.get('PLAID_CLIENT_ID'), secret: Deno.env.get('PLAID_SECRET'), public_token }),
  })
  const { access_token, item_id } = await exchRes.json()

  // 2. Get institution info
  const instRes = await fetch(`${PLAID_BASE}/institutions/get_by_id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: Deno.env.get('PLAID_CLIENT_ID'), secret: Deno.env.get('PLAID_SECRET'),
      institution_id: metadata.institution.institution_id, country_codes: ['US'],
    }),
  })
  const instData = await instRes.json()

  // 3. Save plaid_item to Supabase
  const { data: itemRow } = await supabase.from('plaid_items').insert({
    user_id: user.id, access_token, item_id,
    institution_id:   metadata.institution.institution_id,
    institution_name: metadata.institution.name,
    logo_url:         instData.institution?.logo,
  }).select().single()

  // 4. Get accounts
  const acctRes = await fetch(`${PLAID_BASE}/accounts/get`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: Deno.env.get('PLAID_CLIENT_ID'), secret: Deno.env.get('PLAID_SECRET'), access_token }),
  })
  const { accounts } = await acctRes.json()

  // 5. Save accounts
  const accountRows = accounts.map((a: any) => ({
    user_id:           user.id,
    plaid_item_id:     itemRow.id,
    account_id:        a.account_id,
    name:              a.name,
    type:              a.type,
    subtype:           a.subtype,
    balance_current:   a.balances.current,
    balance_available: a.balances.available,
    mask:              a.mask,
    institution_name:  metadata.institution.name,
    institution_id:    metadata.institution.institution_id,
  }))
  await supabase.from('plaid_accounts').insert(accountRows)

  return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } })
})
