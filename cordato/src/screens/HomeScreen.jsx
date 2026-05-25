import React, { useEffect, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, StatusBar, Animated, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '@clerk/clerk-expo';
import { format } from 'date-fns';
import * as Haptics from 'expo-haptics';

import { Colors, Typography, Spacing, Radius } from '../lib/theme';
import { useAppStore }  from '../store/appStore';
import { useDashboard } from '../hooks/useFinancialData';
import {
  Card, SectionHeader, AmountText, ChangeIndicator,
  ProgressBar, Skeleton, Divider, IconBox, StatusBadge,
} from '../components/common';

const CAT_META = {
  Housing:       { icon: 'home-outline',       color: '#4B7BF5' },
  Food:          { icon: 'restaurant-outline',  color: '#F59E0B' },
  Transport:     { icon: 'car-outline',         color: '#14B8A6' },
  Shopping:      { icon: 'bag-outline',         color: '#8B5CF6' },
  Health:        { icon: 'heart-outline',       color: '#EF4444' },
  Entertainment: { icon: 'film-outline',        color: '#EC4899' },
  Education:     { icon: 'school-outline',      color: '#6366F1' },
  Clothing:      { icon: 'shirt-outline',       color: '#F97316' },
  Savings:       { icon: 'save-outline',        color: '#06B6D4' },
  Subscriptions: { icon: 'repeat-outline',      color: '#8B5CF6' },
  Other:         { icon: 'ellipse-outline',     color: '#6B7280' },
};

function catMeta(cat) { return CAT_META[cat] || CAT_META.Other; }
function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function HomeScreen() {
  const navigation       = useNavigation();
  const { user }         = useUser();
  const { loadDashboard } = useDashboard();
  const scrollY          = useRef(new Animated.Value(0)).current;

  const {
    netWorth, monthlySpending, monthlyIncome,
    transactions, income, goals, bills, subscriptions,
    dashboardLoading, hideAmounts, toggleHideAmounts,
    plaidAccounts,
  } = useAppStore();

  useEffect(() => { loadDashboard(); }, []);

  const onRefresh = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await loadDashboard();
  }, []);

  const firstName   = user?.firstName || 'there';
  const cashFlow    = (monthlyIncome || 0) - (monthlySpending || 0);
  const monthLabel  = format(new Date(), 'MMMM yyyy');

  const spendByCat = Object.entries(
    transactions.reduce((acc, t) => {
      const k = t.category || 'Other';
      acc[k] = (acc[k] || 0) + Number(t.amount);
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const totalSpend = monthlySpending || 1;

  const headerBg = scrollY.interpolate({
    inputRange: [0, 60], outputRange: [0, 1], extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />

      {/* Sticky header */}
      <Animated.View style={[s.stickyHeader, { opacity: headerBg }]}>
        <Text style={s.stickyTitle}>Cordato</Text>
        <TouchableOpacity onPress={toggleHideAmounts} style={s.iconBtn}>
          <Ionicons name={hideAmounts ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </Animated.View>

      <Animated.ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl refreshing={dashboardLoading} onRefresh={onRefresh} tintColor={Colors.accent} colors={[Colors.accent]} />
        }
      >
        {/* Header */}
        <View style={s.headerRow}>
          <View>
            <Text style={s.greeting}>{getGreeting()}</Text>
            <Text style={s.name}>{firstName}</Text>
          </View>
          <View style={s.headerActions}>
            <TouchableOpacity onPress={toggleHideAmounts} style={s.iconBtn}>
              <Ionicons name={hideAmounts ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('More', { screen: 'Settings' })} style={s.avatarWrap}>
              <Text style={s.avatarText}>{(user?.firstName?.[0] || 'C').toUpperCase()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Net Worth Hero */}
        <LinearGradient colors={['#162240','#1A2B50','#0F1D38']} start={{ x:0,y:0 }} end={{ x:1,y:1 }} style={s.nwCard}>
          <View style={s.nwDecor1} />
          <View style={s.nwDecor2} />
          <Text style={s.nwLabel}>NET WORTH</Text>
          {dashboardLoading
            ? <Skeleton width={220} height={48} radius={8} style={{ marginTop: 6 }} />
            : <AmountText amount={netWorth ?? 0} size="4xl" positive={(netWorth ?? 0) >= 0} style={s.nwAmount} />
          }
          <View style={s.nwFooter}>
            <Text style={s.nwSub}>{monthLabel}</Text>
            {!dashboardLoading && (
              <View style={[s.cfChip, { backgroundColor: cashFlow >= 0 ? Colors.positiveLight : Colors.negativeLight }]}>
                <Ionicons name={cashFlow >= 0 ? 'trending-up' : 'trending-down'} size={12} color={cashFlow >= 0 ? Colors.positive : Colors.negative} />
                <Text style={[s.cfChipText, { color: cashFlow >= 0 ? Colors.positive : Colors.negative }]}>
                  {hideAmounts ? '------' : `${cashFlow >= 0 ? '+' : '-'}$${Math.abs(cashFlow).toLocaleString('en-US', { maximumFractionDigits: 0 })} cash flow`}
                </Text>
              </View>
            )}
          </View>
        </LinearGradient>

        {/* Cash Flow Row */}
        <View style={s.cfRow}>
          <LinearGradient colors={['#112A1F','#0F2018']} start={{ x:0,y:0 }} end={{ x:1,y:1 }} style={s.cfCard}>
            <View style={s.cfDotRow}>
              <View style={[s.cfDot, { backgroundColor: Colors.positive }]} />
              <Text style={s.cfCardLabel}>INCOME</Text>
            </View>
            {dashboardLoading
              ? <Skeleton width={80} height={24} radius={4} style={{ marginTop: 6 }} />
              : <AmountText amount={monthlyIncome ?? 0} size="xl" positive style={{ marginTop: 4 }} />
            }
            <Text style={s.cfSub}>This month</Text>
          </LinearGradient>
          <LinearGradient colors={['#2A1214','#201010']} start={{ x:0,y:0 }} end={{ x:1,y:1 }} style={s.cfCard}>
            <View style={s.cfDotRow}>
              <View style={[s.cfDot, { backgroundColor: Colors.negative }]} />
              <Text style={s.cfCardLabel}>SPENDING</Text>
            </View>
            {dashboardLoading
              ? <Skeleton width={80} height={24} radius={4} style={{ marginTop: 6 }} />
              : <AmountText amount={monthlySpending ?? 0} size="xl" positive={false} style={{ marginTop: 4 }} />
            }
            <Text style={s.cfSub}>This month</Text>
          </LinearGradient>
        </View>

        {/* Connected Accounts strip */}
        {plaidAccounts.length > 0 && (
          <TouchableOpacity onPress={() => navigation.navigate('More', { screen: 'Accounts' })} style={s.accountsStrip}>
            <View style={s.accountsStripLeft}>
              <Ionicons name="link-outline" size={16} color={Colors.accent} />
              <Text style={s.accountsStripText}>{plaidAccounts.length} connected account{plaidAccounts.length !== 1 ? 's' : ''}</Text>
            </View>
            <View style={s.accountsStripRight}>
              {plaidAccounts.slice(0, 3).map((a, i) => (
                <View key={a.id} style={[s.accountDot, { zIndex: 3 - i, marginLeft: i > 0 ? -6 : 0 }]}>
                  <Text style={s.accountDotText}>{(a.institution_name || a.name || '?')[0]}</Text>
                </View>
              ))}
              <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} style={{ marginLeft: 6 }} />
            </View>
          </TouchableOpacity>
        )}

        {/* Spending Breakdown */}
        {spendByCat.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Spending Breakdown" action="All Categories" onAction={() => navigation.navigate('Budget')} />
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {spendByCat.map(([cat, amt], i) => {
                const meta = catMeta(cat);
                const pct  = amt / totalSpend;
                return (
                  <React.Fragment key={cat}>
                    <View style={s.catRow}>
                      <IconBox name={meta.icon} color={meta.color} size={36} iconSize={16} radius={8} />
                      <View style={s.catInfo}>
                        <View style={s.catTop}>
                          <Text style={s.catName}>{cat}</Text>
                          <Text style={s.catAmt}>${amt.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
                        </View>
                        <View style={s.catBarRow}>
                          <ProgressBar progress={pct} color={meta.color} height={4} style={{ flex: 1 }} />
                          <Text style={s.catPct}>{Math.round(pct * 100)}%</Text>
                        </View>
                      </View>
                    </View>
                    {i < spendByCat.length - 1 && <Divider />}
                  </React.Fragment>
                );
              })}
            </Card>
          </View>
        )}

        {/* Recent Transactions */}
        <View style={s.section}>
          <SectionHeader title="Recent Transactions" action="See All" onAction={() => navigation.navigate('Transactions')} />
          {dashboardLoading ? (
            <Card style={{ gap: 16 }}>
              {[1,2,3].map(i => (
                <View key={i} style={{ flexDirection:'row', alignItems:'center', gap:12 }}>
                  <Skeleton width={42} height={42} radius={21} />
                  <View style={{ flex:1, gap:6 }}><Skeleton width="65%" height={14} /><Skeleton width="40%" height={11} /></View>
                  <Skeleton width={56} height={14} />
                </View>
              ))}
            </Card>
          ) : transactions.length === 0 ? (
            <Card>
              <View style={{ alignItems:'center', paddingVertical: Spacing['5'] }}>
                <Ionicons name="receipt-outline" size={28} color={Colors.textMuted} />
                <Text style={[s.emptyText, { marginTop: 10 }]}>No transactions this month</Text>
              </View>
            </Card>
          ) : (
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {transactions.slice(0, 6).map((tx, i) => {
                const meta = catMeta(tx.category || 'Other');
                return (
                  <React.Fragment key={tx.id || i}>
                    <TouchableOpacity style={s.txRow} activeOpacity={0.7}>
                      <IconBox name={meta.icon} color={meta.color} size={42} iconSize={18} radius={21} />
                      <View style={s.txInfo}>
                        <Text style={s.txName} numberOfLines={1}>{tx.name || tx.description || 'Transaction'}</Text>
                        <View style={s.txMeta}>
                          <View style={[s.catBadge, { backgroundColor: `${meta.color}18` }]}>
                            <Text style={[s.catBadgeText, { color: meta.color }]}>{tx.category || 'Other'}</Text>
                          </View>
                          <Text style={s.txDate}>{tx.date ? format(new Date(tx.date), 'MMM d') : ''}</Text>
                          {tx.recurring && (
                            <View style={s.recurBadge}>
                              <Ionicons name="repeat" size={10} color={Colors.accent} />
                            </View>
                          )}
                        </View>
                      </View>
                      <AmountText amount={Number(tx.amount)} size="base" positive={false} />
                    </TouchableOpacity>
                    {i < Math.min(transactions.length, 6) - 1 && <Divider />}
                  </React.Fragment>
                );
              })}
            </Card>
          )}
        </View>

        {/* Savings Goals */}
        {(goals.length > 0 || dashboardLoading) && (
          <View style={s.section}>
            <SectionHeader title="Savings Goals" action="Manage" onAction={() => navigation.navigate('More', { screen: 'Goals' })} />
            {dashboardLoading ? (
              <View style={s.goalsGrid}>
                {[1,2].map(i => <Card key={i} style={[s.goalCard, { gap:8 }]}>
                  <Skeleton width="60%" height={14} /><Skeleton width="45%" height={11} /><Skeleton height={4} />
                </Card>)}
              </View>
            ) : (
              <View style={s.goalsGrid}>
                {goals.slice(0, 4).map(goal => {
                  const pct = goal.target > 0 ? Math.min(goal.current / goal.target, 1) : 0;
                  return (
                    <Card key={goal.id} style={s.goalCard}>
                      <Text style={s.goalCategory} numberOfLines={1}>{goal.name}</Text>
                      <AmountText amount={Number(goal.current)} size="base" positive style={{ marginTop: 2 }} />
                      <Text style={s.goalTarget}>of ${Number(goal.target).toLocaleString()}</Text>
                      <ProgressBar progress={pct} color={pct >= 1 ? Colors.positive : Colors.accent} height={4} style={{ marginTop: 8 }} />
                      <Text style={s.goalPct}>{Math.round(pct * 100)}%</Text>
                    </Card>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Upcoming Bills */}
        {bills.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Upcoming Bills" action="All Bills" onAction={() => navigation.navigate('More', { screen: 'Bills' })} />
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {bills.slice(0, 4).map((bill, i) => {
                const due   = bill.due_date ? new Date(bill.due_date) : null;
                const days  = due ? Math.ceil((due - new Date()) / 86400000) : null;
                const isOverdue  = days !== null && days < 0;
                const isDueSoon  = days !== null && days <= 3 && !isOverdue;
                const statusColor = isOverdue ? Colors.negative : isDueSoon ? Colors.warning : Colors.textMuted;
                const dateLabel   = isOverdue ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : due ? `Due ${format(due, 'MMM d')}` : '';
                return (
                  <React.Fragment key={bill.id || i}>
                    <View style={s.billRow}>
                      <View style={[s.billDot, { backgroundColor: statusColor }]} />
                      <View style={s.billInfo}>
                        <Text style={s.billName}>{bill.name}</Text>
                        <Text style={[s.billDate, { color: statusColor }]}>{dateLabel}</Text>
                      </View>
                      <AmountText amount={Number(bill.amount)} size="base" positive={false} />
                    </View>
                    {i < Math.min(bills.length, 4) - 1 && <Divider />}
                  </React.Fragment>
                );
              })}
            </Card>
          </View>
        )}

        {/* Quick Actions */}
        <View style={s.section}>
          <SectionHeader title="Quick Actions" />
          <View style={s.qaGrid}>
            {[
              { icon: 'add-circle-outline',    label: 'Add Transaction', screen: () => navigation.navigate('Transactions', { screen: 'AddTransaction' }) },
              { icon: 'bar-chart-outline',      label: 'Budget',          screen: () => navigation.navigate('Budget') },
              { icon: 'trending-up-outline',    label: 'Markets',         screen: () => navigation.navigate('More', { screen: 'Markets' }) },
              { icon: 'calculator-outline',     label: 'Calculators',     screen: () => navigation.navigate('More', { screen: 'Tools' }) },
            ].map(qa => (
              <TouchableOpacity key={qa.label} onPress={qa.screen} style={s.qaItem} activeOpacity={0.8}>
                <View style={s.qaCircle}>
                  <Ionicons name={qa.icon} size={22} color={Colors.accent} />
                </View>
                <Text style={s.qaLabel}>{qa.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:           { flex: 1, backgroundColor: Colors.bg },
  stickyHeader:   { position:'absolute', top:0, left:0, right:0, zIndex:100, flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal: Spacing['5'], paddingTop: Platform.OS === 'ios' ? 50 : 12, paddingBottom: 12, backgroundColor: Colors.bg, borderBottomWidth:1, borderBottomColor: Colors.border },
  stickyTitle:    { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary, letterSpacing: 0.5 },
  scroll:         { paddingHorizontal: Spacing['4'], paddingTop: Spacing['2'] },
  headerRow:      { flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom: Spacing['5'], marginTop: Spacing['2'] },
  greeting:       { fontSize: Typography.sm, color: Colors.textSecondary },
  name:           { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary, marginTop: 2 },
  headerActions:  { flexDirection:'row', alignItems:'center', gap: Spacing['3'] },
  iconBtn:        { padding: 4 },
  avatarWrap:     { width:36, height:36, borderRadius:18, backgroundColor: Colors.accent, alignItems:'center', justifyContent:'center' },
  avatarText:     { fontSize: Typography.base, fontWeight: Typography.bold, color:'#fff' },
  nwCard:         { borderRadius: Radius.xl, padding: Spacing['6'], marginBottom: Spacing['4'], borderWidth:1, borderColor: Colors.borderLight, overflow:'hidden', position:'relative' },
  nwDecor1:       { position:'absolute', top:-40, right:-40, width:140, height:140, borderRadius:70, backgroundColor:'rgba(75,123,245,0.07)' },
  nwDecor2:       { position:'absolute', bottom:-30, left:-20, width:100, height:100, borderRadius:50, backgroundColor:'rgba(75,123,245,0.04)' },
  nwLabel:        { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary, letterSpacing: 0.8 },
  nwAmount:       { marginTop: 4, letterSpacing: -1 },
  nwFooter:       { flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginTop: Spacing['4'] },
  nwSub:          { fontSize: Typography.sm, color: Colors.textMuted },
  cfChip:         { flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal: Spacing['3'], paddingVertical:5, borderRadius: Radius.full },
  cfChipText:     { fontSize: Typography.xs, fontWeight: Typography.semibold },
  cfRow:          { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['4'] },
  cfCard:         { flex:1, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth:1, borderColor: Colors.border },
  cfDotRow:       { flexDirection:'row', alignItems:'center', gap:6 },
  cfDot:          { width:7, height:7, borderRadius:4 },
  cfCardLabel:    { fontSize:10, color: Colors.textSecondary, fontWeight: Typography.semibold, letterSpacing: 0.5 },
  cfSub:          { fontSize: Typography.xs, color: Colors.textMuted, marginTop:3 },
  accountsStrip:  { flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['3'], marginBottom: Spacing['4'], borderWidth:1, borderColor: Colors.borderLight },
  accountsStripLeft: { flexDirection:'row', alignItems:'center', gap:8 },
  accountsStripText: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: Typography.medium },
  accountsStripRight:{ flexDirection:'row', alignItems:'center' },
  accountDot:     { width:26, height:26, borderRadius:13, backgroundColor: Colors.accent, alignItems:'center', justifyContent:'center', borderWidth:2, borderColor: Colors.bgCard },
  accountDotText: { fontSize:10, fontWeight: Typography.bold, color:'#fff' },
  section:        { marginBottom: Spacing['5'] },
  catRow:         { flexDirection:'row', alignItems:'center', gap:12, padding: Spacing['4'] },
  catInfo:        { flex:1 },
  catTop:         { flexDirection:'row', justifyContent:'space-between', marginBottom:4 },
  catName:        { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary },
  catAmt:         { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  catBarRow:      { flexDirection:'row', alignItems:'center', gap: Spacing['2'] },
  catPct:         { fontSize: Typography.xs, color: Colors.textMuted, width:28, textAlign:'right' },
  txRow:          { flexDirection:'row', alignItems:'center', paddingVertical: Spacing['3'], paddingHorizontal: Spacing['4'], gap: Spacing['3'] },
  txInfo:         { flex:1, gap:3 },
  txName:         { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary },
  txMeta:         { flexDirection:'row', alignItems:'center', gap: Spacing['2'] },
  catBadge:       { paddingHorizontal:6, paddingVertical:2, borderRadius: Radius.full },
  catBadgeText:   { fontSize:10, fontWeight: Typography.semibold },
  txDate:         { fontSize: Typography.xs, color: Colors.textMuted },
  recurBadge:     { backgroundColor: Colors.accentGlow, padding:3, borderRadius: Radius.full },
  goalsGrid:      { flexDirection:'row', flexWrap:'wrap', gap: Spacing['3'] },
  goalCard:       { flex:1, minWidth:'45%', padding: Spacing['4'] },
  goalCategory:   { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.4 },
  goalTarget:     { fontSize: Typography.xs, color: Colors.textMuted, marginTop:1 },
  goalPct:        { fontSize: Typography.xs, color: Colors.textSecondary, marginTop:4 },
  billRow:        { flexDirection:'row', alignItems:'center', gap:12, padding: Spacing['4'] },
  billDot:        { width:8, height:8, borderRadius:4, flexShrink:0 },
  billInfo:       { flex:1 },
  billName:       { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary },
  billDate:       { fontSize: Typography.xs, marginTop:2 },
  emptyText:      { fontSize: Typography.sm, color: Colors.textMuted },
  qaGrid:         { flexDirection:'row', justifyContent:'space-between' },
  qaItem:         { alignItems:'center', gap: Spacing['2'], flex:1 },
  qaCircle:       { width:54, height:54, borderRadius:27, backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border, alignItems:'center', justifyContent:'center' },
  qaLabel:        { fontSize:10, color: Colors.textSecondary, textAlign:'center', lineHeight:14 },
});
