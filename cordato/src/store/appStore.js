import { create } from 'zustand';

export const useAppStore = create((set, get) => ({
  // ── User / Auth ───────────────────────────────────────────────────────────
  user: null,
  tier: 'free', // 'free' | 'pro' | 'premium'
  setUser: (user) => set({ user }),
  setTier:  (tier) => set({ tier }),

  // ── Financial Summary ─────────────────────────────────────────────────────
  netWorth:        null,
  monthlySpending: null,
  monthlyIncome:   null,
  setFinancialSummary: (data) => set((s) => ({
    netWorth:        data.netWorth        ?? s.netWorth,
    monthlySpending: data.monthlySpending ?? s.monthlySpending,
    monthlyIncome:   data.monthlyIncome   ?? s.monthlyIncome,
  })),

  // ── Expenses (expenses table) ─────────────────────────────────────────────
  transactions:           [],
  transactionsLoading:    false,
  setTransactions:        (t)  => set({ transactions: t }),
  setTransactionsLoading: (v)  => set({ transactionsLoading: v }),
  addTransaction:    (tx)  => set((s) => ({ transactions: [tx, ...s.transactions] })),
  removeTransaction: (id)  => set((s) => ({ transactions: s.transactions.filter(t => t.id !== id) })),

  // ── Income (income_entries table) ─────────────────────────────────────────
  income:       [],
  setIncome:    (income) => set({ income }),
  addIncome:    (e)      => set((s) => ({ income: [e, ...s.income] })),
  removeIncome: (id)     => set((s) => ({ income: s.income.filter(i => i.id !== id) })),

  // ── Plaid Connected Accounts ──────────────────────────────────────────────
  // plaid_accounts table: id, user_id, plaid_item_id, name, type, subtype,
  //   balance_current, balance_available, mask, institution_name, institution_id, logo_url
  plaidAccounts:       [],
  plaidLoading:        false,
  setPlaidAccounts:    (a) => set({ plaidAccounts: a }),
  setPlaidLoading:     (v) => set({ plaidLoading: v }),
  addPlaidAccount:     (a) => set((s) => ({ plaidAccounts: [...s.plaidAccounts, a] })),
  removePlaidAccount:  (id) => set((s) => ({ plaidAccounts: s.plaidAccounts.filter(a => a.id !== id) })),
  updatePlaidAccount:  (id, updates) => set((s) => ({
    plaidAccounts: s.plaidAccounts.map(a => a.id === id ? { ...a, ...updates } : a),
  })),

  // ── Plaid Transactions ────────────────────────────────────────────────────
  plaidTransactions:    [],
  setPlaidTransactions: (t) => set({ plaidTransactions: t }),

  // ── Net Worth Items (net_worth_items table) ───────────────────────────────
  netWorthItems:    [],
  setNetWorthItems: (items) => set({ netWorthItems: items }),

  // ── Savings Goals ─────────────────────────────────────────────────────────
  goals:    [],
  setGoals: (goals) => set({ goals }),

  // ── Bills ─────────────────────────────────────────────────────────────────
  bills:    [],
  setBills: (bills) => set({ bills }),

  // ── Subscriptions ─────────────────────────────────────────────────────────
  subscriptions:    [],
  setSubscriptions: (s) => set({ subscriptions: s }),

  // ── Debts ─────────────────────────────────────────────────────────────────
  debts:    [],
  setDebts: (d) => set({ debts: d }),

  // ── Insurance Policies ────────────────────────────────────────────────────
  policies:    [],
  setPolicies: (p) => set({ policies: p }),

  // ── Budget (from user_settings) ───────────────────────────────────────────
  budget:             5000,
  categoryBudgets:    {},
  setBudget:          (b) => set({ budget: b }),
  setCategoryBudgets: (c) => set({ categoryBudgets: c }),

  // ── UI State ──────────────────────────────────────────────────────────────
  hideAmounts: false,
  toggleHideAmounts: () => set((s) => ({ hideAmounts: !s.hideAmounts })),
  selectedMonth: new Date().toISOString().slice(0, 7),
  setSelectedMonth: (m) => set({ selectedMonth: m }),

  // ── Loading ───────────────────────────────────────────────────────────────
  dashboardLoading: true,
  setDashboardLoading: (v) => set({ dashboardLoading: v }),

  // ── Computed: total balance across all Plaid accounts ─────────────────────
  getTotalBalance: () => {
    const accs = get().plaidAccounts;
    const assets = accs
      .filter(a => a.type !== 'credit' && a.type !== 'loan')
      .reduce((s, a) => s + (a.balance_current || 0), 0);
    const debts = accs
      .filter(a => a.type === 'credit' || a.type === 'loan')
      .reduce((s, a) => s + (a.balance_current || 0), 0);
    return { assets, debts, net: assets - debts };
  },

  // ── Reset on sign-out ─────────────────────────────────────────────────────
  reset: () => set({
    user: null, tier: 'free',
    netWorth: null, monthlySpending: null, monthlyIncome: null,
    transactions: [], income: [], plaidAccounts: [], plaidTransactions: [],
    netWorthItems: [], goals: [], bills: [], subscriptions: [],
    debts: [], policies: [],
    budget: 5000, categoryBudgets: {},
    dashboardLoading: true,
  }),
}));

export default useAppStore;
