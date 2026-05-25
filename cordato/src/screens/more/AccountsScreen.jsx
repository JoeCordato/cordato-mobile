import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';
import { usePlaid } from '../../hooks/usePlaid';
import { getAccountTypeLabel, isLiabilityAccount, PLAID_READY } from '../../lib/plaid';
import { Divider } from '../../components/common';

// Group accounts by institution
function groupByInstitution(accounts) {
  return accounts.reduce((groups, acct) => {
    const inst = acct.plaid_items?.institution_name || acct.institution_name || 'Unknown';
    if (!groups[inst]) groups[inst] = [];
    groups[inst].push(acct);
    return groups;
  }, {});
}

export default function AccountsScreen() {
  const navigation = useNavigation();
  const { plaidAccounts, plaidLoading } = useAppStore();
  const { loadPlaidAccounts, syncAll, removeInstitution, initPlaidLink, onPlaidSuccess, syncing } = usePlaid();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadPlaidAccounts(); }, []);

  const onRefresh = async () => { setRefreshing(true); await syncAll(); setRefreshing(false); };

  const handleConnect = async () => {
    if (!PLAID_READY) {
      Alert.alert(
        'Plaid Not Configured',
        'To connect bank accounts:\n\n1. Deploy the Supabase edge functions\n2. Add PLAID_CLIENT_ID + PLAID_SECRET to edge function secrets\n3. Set PLAID_DISABLED = false in src/lib/plaid.js\n\nSee README for full instructions.',
        [{ text: 'OK' }]
      );
      return;
    }
    const token = await initPlaidLink();
    if (!token) return;
    // PlaidLink component opens here — wire up in production
    // <PlaidLink token={token} onSuccess={onPlaidSuccess} />
  };

  const confirmRemove = (institutionName, itemId) => {
    Alert.alert(
      'Disconnect Account',
      `Disconnect all accounts from ${institutionName}? This won't delete your manually entered data.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Disconnect', style: 'destructive', onPress: () => removeInstitution(itemId) },
      ]
    );
  };

  const totalBalance = plaidAccounts
    .filter(a => !isLiabilityAccount(a.type))
    .reduce((s, a) => s + (a.balance_current || 0), 0);

  const totalDebt = plaidAccounts
    .filter(a => isLiabilityAccount(a.type))
    .reduce((s, a) => s + (a.balance_current || 0), 0);

  const grouped = groupByInstitution(plaidAccounts);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Connected Accounts</Text>
        <TouchableOpacity onPress={syncAll} style={styles.syncBtn} disabled={syncing}>
          <Ionicons name={syncing ? 'hourglass-outline' : 'refresh-outline'} size={20} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Summary */}
        {plaidAccounts.length > 0 && (
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { borderColor: `${Colors.positive}30` }]}>
              <Text style={styles.summaryLabel}>Cash &amp; Investments</Text>
              <Text style={[styles.summaryAmt, { color: Colors.positive }]}>${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={[styles.summaryCard, { borderColor: `${Colors.negative}30` }]}>
              <Text style={styles.summaryLabel}>Credit &amp; Loans</Text>
              <Text style={[styles.summaryAmt, { color: Colors.negative }]}>${totalDebt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
          </View>
        )}

        {/* Connect button */}
        <TouchableOpacity onPress={handleConnect} style={styles.connectBtn} activeOpacity={0.85}>
          <View style={styles.connectBtnInner}>
            <View style={styles.connectBtnIcon}>
              <Ionicons name="add" size={22} color={Colors.accent} />
            </View>
            <View style={styles.connectBtnText}>
              <Text style={styles.connectBtnTitle}>Add Account</Text>
              <Text style={styles.connectBtnSub}>
                {PLAID_READY ? 'Connect via Plaid — 13,000+ institutions' : 'Plaid ready — configure to activate'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </View>
        </TouchableOpacity>

        {plaidAccounts.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="business-outline" size={36} color={Colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No accounts connected</Text>
            <Text style={styles.emptySub}>Connect your bank, credit cards, loans, and investments to automatically sync balances and transactions.</Text>

            {/* Institution logos preview */}
            <View style={styles.institutionRow}>
              {['Chase', 'Capital One', 'Wells Fargo', 'Amex', 'Citi', 'Apple'].map((name) => (
                <View key={name} style={styles.institutionChip}>
                  <Text style={styles.institutionName}>{name}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.plaidNote}>Powered by Plaid · 13,000+ institutions</Text>
          </View>
        ) : (
          Object.entries(grouped).map(([institution, accounts]) => (
            <View key={institution} style={styles.institutionGroup}>
              <View style={styles.institutionHeader}>
                <View style={styles.institutionLogo}>
                  <Text style={styles.institutionLogoText}>{institution[0]}</Text>
                </View>
                <Text style={styles.institutionTitle}>{institution}</Text>
                <TouchableOpacity
                  onPress={() => confirmRemove(institution, accounts[0]?.plaid_item_id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="ellipsis-horizontal" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.accountsCard}>
                {accounts.map((acct, i) => (
                  <React.Fragment key={acct.id}>
                    <View style={styles.accountRow}>
                      <View style={[styles.accountTypeIcon, {
                        backgroundColor: isLiabilityAccount(acct.type) ? Colors.negativeLight : Colors.positiveLight
                      }]}>
                        <Ionicons
                          name={isLiabilityAccount(acct.type) ? 'card-outline' : acct.subtype === 'savings' ? 'save-outline' : 'wallet-outline'}
                          size={16}
                          color={isLiabilityAccount(acct.type) ? Colors.negative : Colors.positive}
                        />
                      </View>
                      <View style={styles.accountInfo}>
                        <Text style={styles.accountName}>{acct.name}</Text>
                        <Text style={styles.accountMeta}>
                          {getAccountTypeLabel(acct.type, acct.subtype)} •••{acct.mask}
                        </Text>
                      </View>
                      <View style={styles.accountBalCol}>
                        <Text style={[styles.accountBal, { color: isLiabilityAccount(acct.type) ? Colors.negative : Colors.textPrimary }]}>
                          ${(acct.balance_current || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </Text>
                        {acct.balance_available != null && !isLiabilityAccount(acct.type) && (
                          <Text style={styles.accountAvail}>
                            ${(acct.balance_available || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} avail.
                          </Text>
                        )}
                      </View>
                    </View>
                    {i < accounts.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </View>
            </View>
          ))
        )}

        {/* Manual account types info */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={16} color={Colors.textMuted} style={{ marginTop: 1 }} />
          <Text style={styles.infoText}>
            Net worth, debts, and assets you've entered manually are tracked separately under Wealth.
          </Text>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'], gap: Spacing['3'] },
  backBtn: { padding: 2 },
  headerTitle: { flex: 1, fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  syncBtn: { padding: 4 },
  scroll: { paddingHorizontal: Spacing['4'] },
  summaryRow: { flexDirection: 'row', gap: Spacing['3'], marginBottom: Spacing['4'] },
  summaryCard: { flex: 1, backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth: 1 },
  summaryLabel: { fontSize: Typography.xs, color: Colors.textSecondary, fontWeight: Typography.medium, textTransform: 'uppercase', letterSpacing: 0.4 },
  summaryAmt: { fontSize: Typography.xl, fontWeight: Typography.bold, marginTop: 4 },
  connectBtn: { marginBottom: Spacing['4'] },
  connectBtnInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing['3'], backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth: 1, borderColor: Colors.borderLight, borderStyle: 'dashed' },
  connectBtnIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.accentGlow, alignItems: 'center', justifyContent: 'center' },
  connectBtnText: { flex: 1 },
  connectBtnTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  connectBtnSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: Spacing['8'], gap: Spacing['3'] },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.bgCard, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  emptyTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  emptySub: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, paddingHorizontal: Spacing['4'] },
  institutionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: Spacing['2'] },
  institutionChip: { backgroundColor: Colors.bgCard, borderRadius: Radius.full, paddingHorizontal: Spacing['3'], paddingVertical: 5, borderWidth: 1, borderColor: Colors.border },
  institutionName: { fontSize: Typography.xs, color: Colors.textSecondary, fontWeight: Typography.medium },
  plaidNote: { fontSize: Typography.xs, color: Colors.textMuted },
  institutionGroup: { marginBottom: Spacing['4'] },
  institutionHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing['3'], marginBottom: Spacing['2'] },
  institutionLogo: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  institutionLogoText: { fontSize: Typography.sm, fontWeight: Typography.bold, color: '#fff' },
  institutionTitle: { flex: 1, fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  accountsCard: { backgroundColor: Colors.bgCard, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  accountTypeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  accountInfo: { flex: 1 },
  accountName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  accountMeta: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  accountBalCol: { alignItems: 'flex-end' },
  accountBal: { fontSize: Typography.base, fontWeight: Typography.bold },
  accountAvail: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  infoBox: { flexDirection: 'row', gap: 8, backgroundColor: Colors.bgCard, borderRadius: Radius.md, padding: Spacing['4'], borderWidth: 1, borderColor: Colors.border, marginTop: Spacing['4'] },
  infoText: { flex: 1, fontSize: Typography.xs, color: Colors.textMuted, lineHeight: 18 },
});
