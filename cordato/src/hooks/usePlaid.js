import { useCallback, useState } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { useAppStore } from '../store/appStore';
import {
  createLinkToken,
  exchangePublicToken,
  fetchPlaidAccounts,
  fetchPlaidTransactions,
  removePlaidItem,
  syncPlaidData,
  isLiabilityAccount,
} from '../lib/plaid';
import { format, startOfMonth, endOfMonth } from 'date-fns';

export function usePlaid() {
  const { getToken, userId } = useAuth();
  const store = useAppStore();
  const [linkToken, setLinkToken] = useState(null);
  const [syncing, setSyncing] = useState(false);

  // ── Open Plaid Link flow ──────────────────────────────────────────────────
  const initPlaidLink = useCallback(async () => {
    const { link_token, error } = await createLinkToken(getToken);
    if (error) { console.error('Link token error:', error); return null; }
    setLinkToken(link_token);
    return link_token;
  }, [getToken]);

  // ── Called by PlaidLink onSuccess ─────────────────────────────────────────
  const onPlaidSuccess = useCallback(async (publicToken, metadata) => {
    const result = await exchangePublicToken(publicToken, metadata, getToken);
    if (!result.error) {
      await loadPlaidAccounts(); // refresh
    }
    return result;
  }, [getToken]);

  // ── Load all connected accounts ───────────────────────────────────────────
  const loadPlaidAccounts = useCallback(async () => {
    if (!userId) return;
    store.setPlaidLoading(true);
    const { accounts } = await fetchPlaidAccounts(userId, getToken);
    store.setPlaidAccounts(accounts);
    store.setPlaidLoading(false);

    // Update net worth from connected accounts
    if (accounts.length > 0) {
      const assets = accounts
        .filter(a => !isLiabilityAccount(a.type))
        .reduce((s, a) => s + (a.balance_current || 0), 0);
      const liabilities = accounts
        .filter(a => isLiabilityAccount(a.type))
        .reduce((s, a) => s + (a.balance_current || 0), 0);
      store.setFinancialSummary({ netWorth: assets - liabilities });
    }
  }, [userId, getToken]);

  // ── Load Plaid transactions ───────────────────────────────────────────────
  const loadPlaidTransactions = useCallback(async (filters = {}) => {
    if (!userId) return;
    const now  = new Date();
    const from = filters.from || format(startOfMonth(now), 'yyyy-MM-dd');
    const to   = filters.to   || format(endOfMonth(now),   'yyyy-MM-dd');
    const { transactions } = await fetchPlaidTransactions(userId, getToken, { from, to, ...filters });
    store.setPlaidTransactions(transactions);
    return transactions;
  }, [userId, getToken]);

  // ── Sync all accounts + transactions ─────────────────────────────────────
  const syncAll = useCallback(async () => {
    setSyncing(true);
    await syncPlaidData(getToken);
    await loadPlaidAccounts();
    await loadPlaidTransactions();
    setSyncing(false);
  }, [getToken, loadPlaidAccounts, loadPlaidTransactions]);

  // ── Remove institution ────────────────────────────────────────────────────
  const removeInstitution = useCallback(async (itemId) => {
    await removePlaidItem(itemId, getToken);
    await loadPlaidAccounts();
  }, [getToken, loadPlaidAccounts]);

  return {
    linkToken,
    syncing,
    initPlaidLink,
    onPlaidSuccess,
    loadPlaidAccounts,
    loadPlaidTransactions,
    syncAll,
    removeInstitution,
  };
}

export default usePlaid;
