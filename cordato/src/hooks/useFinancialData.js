import { useCallback } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { getAuthedClient } from '../lib/supabase';
import { useAppStore } from '../store/appStore';
import { fetchPlaidAccounts, isLiabilityAccount } from '../lib/plaid';
import { startOfMonth, endOfMonth, format } from 'date-fns';

// ─── useDashboard ─────────────────────────────────────────────────────────────
export function useDashboard() {
  const { getToken, userId } = useAuth();
  const store = useAppStore();

  const loadDashboard = useCallback(async () => {
    if (!userId) return;
    store.setDashboardLoading(true);

    try {
      const client = await getAuthedClient(getToken);
      const now  = new Date();
      const from = format(startOfMonth(now), 'yyyy-MM-dd');
      const to   = format(endOfMonth(now),   'yyyy-MM-dd');

      const [expensesRes, incomeRes, netWorthRes, goalsRes, billsRes, subsRes, debtsRes, settingsRes] =
        await Promise.allSettled([
          client.from('expenses').select('*').eq('user_id', userId)
            .gte('date', from).lte('date', to)
            .order('date', { ascending: false }).limit(20),

          client.from('income_entries').select('*').eq('user_id', userId)
            .gte('date', from).lte('date', to)
            .order('date', { ascending: false }),

          client.from('net_worth_items').select('*').eq('user_id', userId),

          client.from('savings_goals').select('*').eq('user_id', userId).limit(4),

          client.from('bills').select('*').eq('user_id', userId)
            .eq('paid', false).order('due_date', { ascending: true }).limit(5),

          client.from('subscriptions').select('*').eq('user_id', userId),

          client.from('debts').select('*').eq('user_id', userId),

          client.from('user_settings').select('*').eq('user_id', userId).single(),
        ]);

      if (expensesRes.status === 'fulfilled' && !expensesRes.value.error) {
        const exp = expensesRes.value.data || [];
        store.setTransactions(exp);
        store.setFinancialSummary({ monthlySpending: exp.reduce((s, e) => s + Number(e.amount), 0) });
      }

      if (incomeRes.status === 'fulfilled' && !incomeRes.value.error) {
        const inc = incomeRes.value.data || [];
        store.setIncome(inc);
        store.setFinancialSummary({ monthlyIncome: inc.reduce((s, i) => s + Number(i.amount), 0) });
      }

      if (netWorthRes.status === 'fulfilled' && !netWorthRes.value.error) {
        const items = netWorthRes.value.data || [];
        store.setNetWorthItems(items);
        const assets = items.filter(i => i.type === 'asset').reduce((s, i) => s + Number(i.value), 0);
        const liab   = items.filter(i => i.type === 'liability').reduce((s, i) => s + Number(i.value), 0);
        store.setFinancialSummary({ netWorth: assets - liab });
      }

      // Also factor in Plaid account balances for net worth
      const { accounts: plaidAccounts } = await fetchPlaidAccounts(userId, getToken);
      if (plaidAccounts.length > 0) {
        store.setPlaidAccounts(plaidAccounts);
        const plaidAssets = plaidAccounts.filter(a => !isLiabilityAccount(a.type))
          .reduce((s, a) => s + (a.balance_current || 0), 0);
        const plaidLiab   = plaidAccounts.filter(a => isLiabilityAccount(a.type))
          .reduce((s, a) => s + (a.balance_current || 0), 0);
        const manualNW = store.netWorth || 0;
        store.setFinancialSummary({ netWorth: manualNW + plaidAssets - plaidLiab });
      }

      if (goalsRes.status === 'fulfilled' && !goalsRes.value.error)
        store.setGoals(goalsRes.value.data || []);

      if (billsRes.status === 'fulfilled' && !billsRes.value.error)
        store.setBills(billsRes.value.data || []);

      if (subsRes.status === 'fulfilled' && !subsRes.value.error)
        store.setSubscriptions(subsRes.value.data || []);

      if (debtsRes.status === 'fulfilled' && !debtsRes.value.error)
        store.setDebts(debtsRes.value.data || []);

      if (settingsRes.status === 'fulfilled' && !settingsRes.value.error && settingsRes.value.data) {
        const s = settingsRes.value.data;
        if (s.tier)             store.setTier(s.tier);
        if (s.budget)           store.setBudget(Number(s.budget));
        if (s.category_budgets) store.setCategoryBudgets(s.category_budgets || {});
      }

    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      store.setDashboardLoading(false);
    }
  }, [userId, getToken]);

  return { loadDashboard };
}

// ─── useExpenses ──────────────────────────────────────────────────────────────
export function useExpenses() {
  const { getToken, userId } = useAuth();
  const store = useAppStore();

  const fetchExpenses = useCallback(async (filters = {}) => {
    store.setTransactionsLoading(true);
    try {
      const client = await getAuthedClient(getToken);
      let q = client.from('expenses').select('*').eq('user_id', userId)
        .order('date', { ascending: false });
      if (filters.from)     q = q.gte('date', filters.from);
      if (filters.to)       q = q.lte('date', filters.to);
      if (filters.category) q = q.eq('category', filters.category);
      if (filters.limit)    q = q.limit(filters.limit);
      if (filters.recurring !== undefined) q = q.eq('recurring', filters.recurring);
      const { data, error } = await q;
      if (!error) store.setTransactions(data || []);
    } finally {
      store.setTransactionsLoading(false);
    }
  }, [userId, getToken]);

  const addExpense = useCallback(async (form) => {
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('expenses')
      .insert([{ ...form, amount: parseFloat(form.amount), user_id: userId }]).select();
    if (!error && data?.[0]) store.addTransaction(data[0]);
    return { data, error };
  }, [userId, getToken]);

  const updateExpense = useCallback(async (id, updates) => {
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('expenses')
      .update(updates).eq('id', id).select();
    if (!error && data?.[0]) {
      store.setTransactions(store.transactions.map(t => t.id === id ? data[0] : t));
    }
    return { data, error };
  }, [userId, getToken]);

  const deleteExpense = useCallback(async (id) => {
    const client = await getAuthedClient(getToken);
    const { error } = await client.from('expenses').delete().eq('id', id);
    if (!error) store.removeTransaction(id);
    return { error };
  }, [userId, getToken]);

  return { fetchExpenses, addExpense, updateExpense, deleteExpense };
}

// ─── useIncome ────────────────────────────────────────────────────────────────
export function useIncome() {
  const { getToken, userId } = useAuth();
  const store = useAppStore();

  const addIncome = useCallback(async (form) => {
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('income_entries')
      .insert([{ ...form, amount: parseFloat(form.amount), user_id: userId }]).select();
    if (!error && data?.[0]) store.addIncome(data[0]);
    return { data, error };
  }, [userId, getToken]);

  const deleteIncome = useCallback(async (id) => {
    const client = await getAuthedClient(getToken);
    const { error } = await client.from('income_entries').delete().eq('id', id);
    if (!error) store.removeIncome(id);
    return { error };
  }, [userId, getToken]);

  return { addIncome, deleteIncome };
}

// ─── useBills ─────────────────────────────────────────────────────────────────
export function useBills() {
  const { getToken, userId } = useAuth();
  const store = useAppStore();

  const addBill = useCallback(async (form) => {
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('bills')
      .insert([{ ...form, amount: parseFloat(form.amount), user_id: userId, paid: false }]).select();
    if (!error && data?.[0]) store.setBills([...store.bills, data[0]]);
    return { data, error };
  }, [userId, getToken]);

  const markBillPaid = useCallback(async (billId) => {
    const client = await getAuthedClient(getToken);
    await client.from('bills').update({ paid: true }).eq('id', billId);
    await client.from('bill_history').insert([{
      user_id: userId, bill_id: billId,
      paid_date: new Date().toISOString().slice(0, 10),
    }]);
    store.setBills(store.bills.filter(b => b.id !== billId));
  }, [userId, getToken]);

  const deleteBill = useCallback(async (id) => {
    const client = await getAuthedClient(getToken);
    await client.from('bills').delete().eq('id', id);
    store.setBills(store.bills.filter(b => b.id !== id));
  }, [userId, getToken]);

  return { addBill, markBillPaid, deleteBill };
}

// ─── useNetWorth ──────────────────────────────────────────────────────────────
export function useNetWorth() {
  const { getToken, userId } = useAuth();
  const store = useAppStore();

  const addItem = useCallback(async (form) => {
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('net_worth_items')
      .insert([{ ...form, value: parseFloat(form.value), user_id: userId }]).select();
    if (!error && data?.[0]) {
      const items = [...store.netWorthItems, data[0]];
      store.setNetWorthItems(items);
      const assets = items.filter(i => i.type === 'asset').reduce((s, i) => s + Number(i.value), 0);
      const liab   = items.filter(i => i.type === 'liability').reduce((s, i) => s + Number(i.value), 0);
      store.setFinancialSummary({ netWorth: assets - liab });
    }
    return { data, error };
  }, [userId, getToken]);

  const deleteItem = useCallback(async (id) => {
    const client = await getAuthedClient(getToken);
    await client.from('net_worth_items').delete().eq('id', id);
    const items = store.netWorthItems.filter(i => i.id !== id);
    store.setNetWorthItems(items);
    const assets = items.filter(i => i.type === 'asset').reduce((s, i) => s + Number(i.value), 0);
    const liab   = items.filter(i => i.type === 'liability').reduce((s, i) => s + Number(i.value), 0);
    store.setFinancialSummary({ netWorth: assets - liab });
  }, [userId, getToken]);

  return { addItem, deleteItem };
}

// ─── useUserSettings ──────────────────────────────────────────────────────────
export function useUserSettings() {
  const { getToken, userId } = useAuth();

  const updateSettings = useCallback(async (updates) => {
    const client = await getAuthedClient(getToken);
    const { error } = await client.from('user_settings')
      .upsert({ user_id: userId, ...updates }, { onConflict: 'user_id' });
    return { error };
  }, [userId, getToken]);

  return { updateSettings };
}
