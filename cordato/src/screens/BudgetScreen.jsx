import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import { Colors, Typography, Spacing, Radius } from '../lib/theme';
import { useAppStore } from '../store/appStore';
import { Card, SectionHeader, ProgressBar, AmountText, Divider } from '../components/common';
import { useDashboard } from '../hooks/useFinancialData';

const CAT_COLORS = { Housing:'#4B7BF5', Food:'#F59E0B', Transport:'#14B8A6', Education:'#8B5CF6', Health:'#EF4444', Entertainment:'#EC4899', Clothing:'#F97316', Savings:'#06B6D4', Subscriptions:'#6366F1', Other:'#6B7280' };

export default function BudgetScreen() {
  const navigation = useNavigation();
  const { loadDashboard } = useDashboard();
  const { transactions, subscriptions, budget, categoryBudgets, monthlySpending, monthlyIncome, dashboardLoading, tier } = useAppStore();

  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = async () => { setRefreshing(true); await loadDashboard(); setRefreshing(false); };

  const usedPct = budget > 0 ? Math.min((monthlySpending || 0) / budget, 1) : 0;
  const remaining = budget - (monthlySpending || 0);

  // Group expenses by category
  const byCategory = transactions.reduce((acc, t) => {
    const cat = t.category || 'Other';
    acc[cat] = (acc[cat] || 0) + Number(t.amount);
    return acc;
  }, {});

  const subTotal = subscriptions.reduce((s, sub) => s + Number(sub.amount), 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Budget</Text>
        <Text style={styles.headerSub}>{format(new Date(), 'MMMM yyyy')}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Monthly budget hero */}
        <View style={styles.budgetHero}>
          <Text style={styles.heroLabel}>Monthly Budget Used</Text>
          <Text style={[styles.heroPct, { color: usedPct > 0.9 ? Colors.negative : usedPct > 0.75 ? Colors.warning : Colors.textPrimary }]}>
            {Math.round(usedPct * 100)}%
          </Text>
          <View style={styles.budgetBarTrack}>
            <View style={[styles.budgetBarFill, {
              width: `${usedPct * 100}%`,
              backgroundColor: usedPct > 0.9 ? Colors.negative : usedPct > 0.75 ? Colors.warning : Colors.accent,
            }]} />
          </View>
          <View style={styles.budgetMeta}>
            <Text style={styles.budgetMetaText}>${(monthlySpending || 0).toFixed(0)} spent</Text>
            <Text style={[styles.budgetMetaText, { color: remaining >= 0 ? Colors.positive : Colors.negative }]}>
              ${Math.abs(remaining).toFixed(0)} {remaining >= 0 ? 'remaining' : 'over'}
            </Text>
          </View>
        </View>

        {/* Category breakdown */}
        <SectionHeader
          title="By Category"
          action={tier !== 'free' ? 'Edit Limits' : 'Upgrade for Limits'}
          onAction={() => tier === 'free' ? navigation.navigate('More', { screen: 'Settings' }) : null}
        />
        <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
          {Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([cat, amt], i, arr) => {
            const limit = categoryBudgets[cat];
            const pct = limit ? Math.min(amt / limit, 1) : null;
            const color = CAT_COLORS[cat] || Colors.textMuted;
            const overBudget = pct && pct >= 1;
            return (
              <React.Fragment key={cat}>
                <View style={styles.catRow}>
                  <View style={[styles.catDot, { backgroundColor: color }]} />
                  <View style={styles.catInfo}>
                    <View style={styles.catTopRow}>
                      <Text style={styles.catName}>{cat}</Text>
                      <Text style={styles.catAmt}>
                        ${amt.toFixed(0)}{limit ? ` / $${limit}` : ''}
                      </Text>
                    </View>
                    {limit ? (
                      <View style={styles.barRow}>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${Math.min(pct, 1) * 100}%`, backgroundColor: overBudget ? Colors.negative : color }]} />
                        </View>
                        <Text style={[styles.barPct, overBudget && { color: Colors.negative }]}>{Math.round(pct * 100)}%</Text>
                      </View>
                    ) : (
                      <View style={styles.barRow}>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${Math.min(amt / (monthlySpending || 1), 1) * 100}%`, backgroundColor: color }]} />
                        </View>
                        <Text style={styles.barPct}>{Math.round((amt / (monthlySpending || 1)) * 100)}%</Text>
                      </View>
                    )}
                  </View>
                </View>
                {i < arr.length - 1 && <Divider />}
              </React.Fragment>
            );
          })}
          {Object.keys(byCategory).length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No expenses this month</Text>
            </View>
          )}
        </Card>

        {/* Subscriptions summary */}
        {subscriptions.length > 0 && (
          <>
            <SectionHeader title="Subscriptions" action="Manage" onAction={() => navigation.navigate('More', { screen: 'Subscriptions' })} />
            <Card style={{ marginBottom: Spacing['4'], padding: 0, overflow: 'hidden' }}>
              {subscriptions.map((sub, i) => (
                <React.Fragment key={sub.id}>
                  <View style={styles.subRow}>
                    <View style={styles.subIconCircle}>
                      <Ionicons name="repeat-outline" size={18} color={Colors.accent} />
                    </View>
                    <View style={styles.subInfo}>
                      <Text style={styles.subName}>{sub.name}</Text>
                      <Text style={styles.subRenewal}>Renews {sub.renewal_date ? format(new Date(sub.renewal_date), 'MMM d') : '—'}</Text>
                    </View>
                    <Text style={styles.subAmt}>${Number(sub.amount).toFixed(2)}/mo</Text>
                  </View>
                  {i < subscriptions.length - 1 && <Divider />}
                </React.Fragment>
              ))}
              <View style={[styles.subTotalRow]}>
                <Text style={styles.subTotalLabel}>Total monthly</Text>
                <Text style={styles.subTotalAmt}>${subTotal.toFixed(2)}/mo</Text>
              </View>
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
  header: { paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'], paddingBottom: Spacing['2'] },
  headerTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  headerSub: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  scroll: { paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'] },
  budgetHero: { backgroundColor: Colors.bgCard, borderRadius: Radius.xl, padding: Spacing['6'], marginBottom: Spacing['5'], borderWidth: 1, borderColor: Colors.border },
  heroLabel: { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  heroPct: { fontSize: Typography['4xl'], fontWeight: Typography.bold, letterSpacing: -1, marginTop: 4 },
  budgetBarTrack: { height: 8, backgroundColor: Colors.bgElevated, borderRadius: Radius.full, overflow: 'hidden', marginVertical: Spacing['3'] },
  budgetBarFill: { height: 8, borderRadius: Radius.full },
  budgetMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetMetaText: { fontSize: Typography.sm, color: Colors.textSecondary },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  catDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  catInfo: { flex: 1 },
  catTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  catName: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary },
  catAmt: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barTrack: { flex: 1, height: 4, backgroundColor: Colors.bgElevated, borderRadius: Radius.full, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: Radius.full },
  barPct: { fontSize: Typography.xs, color: Colors.textMuted, width: 30, textAlign: 'right' },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  subIconCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.accentGlow, alignItems: 'center', justifyContent: 'center' },
  subInfo: { flex: 1 },
  subName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  subRenewal: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  subAmt: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  subTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing['4'], borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.bgElevated },
  subTotalLabel: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  subTotalAmt: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary },
  empty: { padding: Spacing['6'], alignItems: 'center' },
  emptyText: { fontSize: Typography.sm, color: Colors.textMuted },
});
