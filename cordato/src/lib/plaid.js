// ─────────────────────────────────────────────────────────────────────────────
// Cordato Plaid Integration
//
// This file is Plaid-ready. To activate:
// 1. npm install react-native-plaid-link-sdk
// 2. Add PLAID_CLIENT_ID + PLAID_SECRET to your Supabase Edge Functions
// 3. Deploy the two edge functions below (link-token + exchange-token)
// 4. Set plaidEnv in app.json ("sandbox" → "production" when ready)
// 5. Remove the PLAID_DISABLED flag below
// ─────────────────────────────────────────────────────────────────────────────

import Constants from 'expo-constants';
import { getAuthedClient } from './supabase';

const PLAID_DISABLED = true; // flip to false once edge functions are deployed
const PLAID_ENV = Constants.expoConfig?.extra?.plaidEnv || 'sandbox';

// ─── Supabase Edge Function endpoints ─────────────────────────────────────────
// Deploy these two edge functions in your Supabase project:
//
// /functions/v1/plaid-link-token   → calls Plaid /link/token/create
// /functions/v1/plaid-exchange     → calls Plaid /item/public_token/exchange
//                                    then saves to plaid_items + plaid_accounts
//
// Edge function code is in /supabase/functions/ folder (see README)

const SUPABASE_URL = 'https://fbrqvybcvvpibxxwtzcc.supabase.co';

// ─── Create a Plaid Link token (call before opening Plaid Link UI) ───────────
export async function createLinkToken(getToken) {
  if (PLAID_DISABLED) return { link_token: null, error: 'Plaid not yet configured' };

  try {
    const supaToken = await getToken({ template: 'supabase' });
    const res = await fetch(`${SUPABASE_URL}/functions/v1/plaid-link-token`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supaToken}`,
        'Content-Type': 'application/json',
      },
    });
    return await res.json();
  } catch (err) {
    console.error('createLinkToken error:', err);
    return { error: err.message };
  }
}

// ─── Exchange public token after Plaid Link success ───────────────────────────
// Call this in the onSuccess callback of PlaidLink component
export async function exchangePublicToken(publicToken, metadata, getToken) {
  if (PLAID_DISABLED) return { error: 'Plaid not yet configured' };

  try {
    const supaToken = await getToken({ template: 'supabase' });
    const res = await fetch(`${SUPABASE_URL}/functions/v1/plaid-exchange`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ public_token: publicToken, metadata }),
    });
    return await res.json();
  } catch (err) {
    console.error('exchangePublicToken error:', err);
    return { error: err.message };
  }
}

// ─── Fetch connected accounts from Supabase (plaid_accounts table) ─────────────
// Schema: id, user_id, plaid_item_id, account_id, name, type, subtype,
//         balance_current, balance_available, mask, institution_name, institution_id
export async function fetchPlaidAccounts(userId, getToken) {
  try {
    const client = await getAuthedClient(getToken);
    const { data, error } = await client
      .from('plaid_accounts')
      .select('*, plaid_items(institution_name, institution_id, logo_url)')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return { accounts: data || [], error: null };
  } catch (err) {
    return { accounts: [], error: err.message };
  }
}

// ─── Fetch Plaid transactions ─────────────────────────────────────────────────
// Schema: id, user_id, plaid_account_id, transaction_id, name, amount,
//         date, category, merchant_name, pending
export async function fetchPlaidTransactions(userId, getToken, filters = {}) {
  try {
    const client = await getAuthedClient(getToken);
    let query = client
      .from('plaid_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    if (filters.from)       query = query.gte('date', filters.from);
    if (filters.to)         query = query.lte('date', filters.to);
    if (filters.account_id) query = query.eq('plaid_account_id', filters.account_id);
    if (filters.limit)      query = query.limit(filters.limit);

    const { data, error } = await query;
    if (error) throw error;
    return { transactions: data || [], error: null };
  } catch (err) {
    return { transactions: [], error: err.message };
  }
}

// ─── Remove a connected institution ──────────────────────────────────────────
export async function removePlaidItem(itemId, getToken) {
  try {
    const client = await getAuthedClient(getToken);
    const { error } = await client
      .from('plaid_items')
      .delete()
      .eq('id', itemId);
    return { error: error?.message || null };
  } catch (err) {
    return { error: err.message };
  }
}

// ─── Sync balances + transactions for all connected items ─────────────────────
export async function syncPlaidData(getToken) {
  if (PLAID_DISABLED) return { error: 'Plaid not yet configured' };

  try {
    const supaToken = await getToken({ template: 'supabase' });
    const res = await fetch(`${SUPABASE_URL}/functions/v1/plaid-sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supaToken}`,
        'Content-Type': 'application/json',
      },
    });
    return await res.json();
  } catch (err) {
    return { error: err.message };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
export function getAccountTypeLabel(type, subtype) {
  const map = {
    depository: { checking: 'Checking', savings: 'Savings', 'money market': 'Money Market', cd: 'CD' },
    credit:     { 'credit card': 'Credit Card', paypal: 'PayPal Credit' },
    loan:       { mortgage: 'Mortgage', student: 'Student Loan', auto: 'Auto Loan', personal: 'Personal Loan' },
    investment: { '401k': '401(k)', ira: 'IRA', brokerage: 'Brokerage', '403B': '403(b)' },
  };
  return map[type]?.[subtype] || subtype || type || 'Account';
}

export function isLiabilityAccount(type) {
  return type === 'credit' || type === 'loan';
}

export const PLAID_READY = !PLAID_DISABLED;
export const PLAID_ENV_NAME = PLAID_ENV;
