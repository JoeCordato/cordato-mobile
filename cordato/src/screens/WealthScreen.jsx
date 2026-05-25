import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { Colors, Typography, Spacing, Radius } from '../lib/theme';
import { useAppStore } from '../store/appStore';
import { Card, SectionHeader, AmountText, Divider, ProgressBar } from '../components/common';
import { useDashboard, useNetWorth } from '../hooks/useFinancialData';
import { getAccountTypeLabel, isLiabilityAccount } from '../lib/plaid';

export default function WealthScreen() {
  const navigation = useNavigation();
  const { loadDashboard } = useDashboard();
  const { deleteItem } = useNetWorth();
  const { netWorthItems, plaidAccounts, debts, goals, netWorth, dashboardLoading } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => { setRefreshing(true); await loadDashboard(); setRefreshing(false); };

  // Combined asset/liability view (manual net_worth_items + plaid accounts)
  const manualAssets = netWorthItems.filter(i => i.type === 'asset');
  const manualLiab   = netWorthItems.filter(i => i.type === 'liability');
  const plaidAssets  = plaidAccounts.filter(a => !isLiabilityAccount(a.type));
  const plaidLiab    = plaidAccounts.filter(a => isLiabilityAccount(a.type));

  const totalAssets =
    manualAssets.reduce((s, i) => s + Number(i.value), 0) +
    plaidAssets.reduce((s, a) => s + (a.balance_current || 0), 0);

  const totalLiab =
    manualLiab.reduce((s, i) => s + Number(i.value), 0) +
    plaidLiab.reduce((s, a) => s + (a.balance_current || 0), 0) +
    debts.reduce((s, d) => s + Number(d.balance), 0);

  const totalDebt = debts.reduce((s, d) => s + Number(d.balance), 0);

  const confirmDeleteItem = (item) => {
    Alert.alert('Remove Item', `Remove "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteItem(item.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wealth</Text>
        <TouchableOpacity onPress={() => navigation.navigate('More', { screen: 'Markets' })} style={styles.marketsBtn}>
          <Ionicons name="trending-up-outline" size={18} color={Colors.accent} />
          <Text style={styles.marketsBtnText}>Markets</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Net Worth Card */}
        <LinearGradient colors={['#162240','#1A2B50','#0F1D38']} start={{ x:0,y:0 }} end={{ x:1,y:1 }} style={styles.nwCard}>
          <Text style={styles.nwLabel}>Net Worth</Text>
          <AmountText amount={netWorth ?? 0} size="4xl" positive={(netWorth ?? 0) >= 0} style={{ letterSpacing: -1, marginTop: 4 }} />
          <View style={styles.nwRow}>
            <View style={styles.nwStat}>
              <Text style={styles.nwStatLabel}>Assets</Text>
              <Text style={[styles.nwStatVal, { color: Colors.positive }]}>${totalAssets.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
            </View>
            <View style={styles.nwDivider} />
            <View style={styles.nwStat}>
              <Text style={styles.nwStatLabel}>Liabilities</Text>
              <Text style={[styles.nwStatVal, { color: Colors.negative }]}>${totalLiab.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Connected Accounts (Plaid) */}
        {plaidAccounts.length > 0 && (
          <>
            <SectionHeader title="Connected Accounts" action="Manage" onAction={() => navigation.navigate('More', { screen: 'Accounts' })} />
            <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
              {plaidAccounts.map((acct, i) => (
                <React.Fragment key={acct.id}>
                  <View style={styles.acctRow}>
                    <View style={[styles.acctIcon, { backgroundColor: isLiabilityAccount(acct.type) ? Colors.negativeLight : Colors.positiveLight }]}>
                      <Ionicons name={isLiabilityAccount(acct.type) ? 'card-outline' : 'wallet-outline'} size={18} color={isLiabilityAccount(acct.type) ? Colors.negative : Colors.positive} />
                    </View>
                    <View style={styles.acctInfo}>
                      <Text style={styles.acctName}>{acct.name}</Text>
                      <Text style={styles.acctMeta}>{acct.plaid_items?.institution_name || acct.institution_name} •••{acct.mask}</Text>
                    </View>
                    <Text style={[styles.acctBal, { color: isLiabilityAccount(acct.type) ? Colors.negative : Colors.positive }]}>
                      ${(acct.balance_current || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                  {i < plaidAccounts.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </Card>
          </>
        )}

        {/* Manual Assets */}
        <SectionHeader title="Assets" action="Add Item" onAction={() => navigation.navigate('More', { screen: 'NetWorthAdd' })} />
        <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
          {manualAssets.length === 0 && plaidAssets.length === 0 ? (
            <View style={styles.empty}><Text style={styles.emptyText}>No assets recorded</Text></View>
          ) : (
            manualAssets.map((item, i) => (
              <React.Fragment key={item.id}>
                <TouchableOpacity style={styles.nwItemRow} onLongPress={() => confirmDeleteItem(item)}>
                  <View style={[styles.nwItemIcon, { backgroundColor: Colors.positiveLight }]}>
                    <Ionicons name="cube-outline" size={18} color={Colors.positive} />
                  </View>
                  <View style={styles.nwItemInfo}>
                    <Text style={styles.nwItemName}>{item.name}</Text>
                    <Text style={styles.nwItemType}>Asset</Text>
                  </View>
                  <Text style={[styles.nwItemVal, { color: Colors.positive }]}>${Number(item.value).toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                </TouchableOpacity>
                {i < manualAssets.length - 1 && <Divider />}
              </React.Fragment>
            ))
          )}
        </Card>

        {/* Liabilities */}
        <SectionHeader title="Liabilities" action="Add" onAction={() => navigation.navigate('More', { screen: 'NetWorthAdd' })} />
        <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
          {manualLiab.length === 0 && plaidLiab.length === 0 ? (
            <View style={styles.empty}><Text style={styles.emptyText}>No liabilities recorded</Text></View>
          ) : (
            manualLiab.map((item, i) => (
              <React.Fragment key={item.id}>
                <TouchableOpacity style={styles.nwItemRow} onLongPress={() => confirmDeleteItem(item)}>
                  <View style={[styles.nwItemIcon, { backgroundColor: Colors.negativeLight }]}>
                    <Ionicons name="alert-circle-outline" size={18} color={Colors.negative} />
                  </View>
                  <View style={styles.nwItemInfo}>
                    <Text style={styles.nwItemName}>{item.name}</Text>
                    <Text style={styles.nwItemType}>Liability</Text>
                  </View>
                  <Text style={[styles.nwItemVal, { color: Colors.negative }]}>${Number(item.value).toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                </TouchableOpacity>
                {i < manualLiab.length - 1 && <Divider />}
              </React.Fragment>
            ))
          )}
        </Card>

        {/* Debts */}
        {debts.length > 0 && (
          <>
            <SectionHeader title="Debt Tracker" action="Payoff Plan" onAction={() => navigation.navigate('More', { screen: 'Debt' })} />
            <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
              {debts.map((debt, i) => (
                <React.Fragment key={debt.id}>
                  <View style={styles.debtRow}>
                    <View style={[styles.debtIcon, { backgroundColor: Colors.negativeLight }]}>
                      <Ionicons name="card-outline" size={18} color={Colors.negative} />
                    </View>
                    <View style={styles.debtInfo}>
                      <Text style={styles.debtName}>{debt.name}</Text>
                      <Text style={styles.debtMeta}>{debt.apr}% APR · ${Number(debt.minimum_payment).toFixed(0)} min</Text>
                    </View>
                    <Text style={[styles.debtBal, { color: Colors.negative }]}>${Number(debt.balance).toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
                  </View>
                  {i < debts.length - 1 && <Divider />}
                </React.Fragment>
              ))}
              <View style={styles.debtTotalRow}>
                <Text style={styles.debtTotalLabel}>Total Debt</Text>
                <Text style={[styles.debtTotalVal, { color: Colors.negative }]}>${totalDebt.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
              </View>
            </Card>
          </>
        )}

        {/* Savings Goals */}
        {goals.length > 0 && (
          <>
            <SectionHeader title="Savings Goals" action="All Goals" onAction={() => navigation.navigate('More', { screen: 'Goals' })} />
            <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
              {goals.map((goal, i) => {
                const pct = goal.target > 0 ? Math.min(goal.current / goal.target, 1) : 0;
                return (
                  <React.Fragment key={goal.id}>
                    <View style={styles.goalRow}>
                      <View style={styles.goalInfo}>
                        <Text style={styles.goalName}>{goal.name}</Text>
                        <View style={styles.goalAmtRow}>
                          <Text style={styles.goalCur}>${Number(goal.current).toLocaleString()}</Text>
                          <Text style={styles.goalTgt}> / ${Number(goal.target).toLocaleString()}</Text>
                        </View>
                        <ProgressBar progress={pct} color={Colors.accent} height={4} style={{ marginTop: 6 }} />
                      </View>
                      <Text style={styles.goalPct}>{Math.round(pct * 100)}%</Text>
                    </View>
                    {i < goals.length - 1 && <Divider />}
                  </React.Fragment>
                );
              })}
            </Card>
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'], paddingBottom: Spacing['2'] },
  headerTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  marketsBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.accentGlow, paddingHorizontal: Spacing['3'], paddingVertical: 7, borderRadius: Radius.full },
  marketsBtnText: { fontSize: Typography.sm, color: Colors.accent, fontWeight: Typography.semibold },
  scroll: { paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'] },
  nwCard: { borderRadius: Radius.xl, padding: Spacing['6'], marginBottom: Spacing['5'], borderWidth: 1, borderColor: Colors.borderLight },
  nwLabel: { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  nwRow: { flexDirection: 'row', marginTop: Spacing['4'], paddingTop: Spacing['4'], borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  nwStat: { flex: 1 },
  nwStatLabel: { fontSize: Typography.xs, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4 },
  nwStatVal: { fontSize: Typography.xl, fontWeight: Typography.bold, marginTop: 4 },
  nwDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: Spacing['4'] },
  acctRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  acctIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  acctInfo: { flex: 1 },
  acctName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  acctMeta: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  acctBal: { fontSize: Typography.base, fontWeight: Typography.bold },
  nwItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  nwItemIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nwItemInfo: { flex: 1 },
  nwItemName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  nwItemType: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  nwItemVal: { fontSize: Typography.base, fontWeight: Typography.bold },
  debtRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  debtIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  debtInfo: { flex: 1 },
  debtName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  debtMeta: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  debtBal: { fontSize: Typography.base, fontWeight: Typography.bold },
  debtTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing['4'], borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.bgElevated },
  debtTotalLabel: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  debtTotalVal: { fontSize: Typography.base, fontWeight: Typography.bold },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  goalInfo: { flex: 1 },
  goalName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  goalAmtRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 2 },
  goalCur: { fontSize: Typography.sm, fontWeight: Typography.bold, color: Colors.textPrimary },
  goalTgt: { fontSize: Typography.xs, color: Colors.textMuted },
  goalPct: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.accent },
  empty: { padding: Spacing['5'], alignItems: 'center' },
  emptyText: { fontSize: Typography.sm, color: Colors.textMuted },
});
