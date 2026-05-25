import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  TextInput, RefreshControl, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import * as Haptics from 'expo-haptics';

import { Colors, Typography, Spacing, Radius } from '../lib/theme';
import { useAppStore } from '../store/appStore';
import { useExpenses, useIncome } from '../hooks/useFinancialData';
import { Card, SectionHeader, Divider } from '../components/common';

const CATEGORIES = ['All', 'Housing', 'Food', 'Transport', 'Education', 'Health', 'Entertainment', 'Clothing', 'Savings', 'Subscriptions', 'Other'];
const CAT_COLORS = { Housing:'#4B7BF5', Food:'#F59E0B', Transport:'#14B8A6', Education:'#8B5CF6', Health:'#EF4444', Entertainment:'#EC4899', Clothing:'#F97316', Savings:'#06B6D4', Subscriptions:'#6366F1', Other:'#6B7280' };
const INCOME_TYPES = ['Salary', 'Freelance', 'Investment', 'Rental', 'Gift', 'Other'];

export default function TransactionsScreen() {
  const navigation = useNavigation();
  const { transactions, income, transactionsLoading } = useAppStore();
  const { fetchExpenses, deleteExpense } = useExpenses();
  const { deleteIncome } = useIncome();

  const [search, setSearch]     = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [tab, setTab]           = useState('expenses'); // 'expenses' | 'income' | 'all'
  const [refreshing, setRefreshing] = useState(false);

  const now   = new Date();
  const from  = format(startOfMonth(now), 'yyyy-MM-dd');
  const to    = format(endOfMonth(now),   'yyyy-MM-dd');

  useEffect(() => {
    fetchExpenses({ from, to });
  }, []);

  const onRefresh = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await fetchExpenses({ from, to });
    setRefreshing(false);
  }, []);

  const filtered = useMemo(() => {
    let data = tab === 'income' ? income : tab === 'expenses' ? transactions : [...transactions, ...income];
    if (search) data = data.filter(t => (t.name || t.description || t.source || '').toLowerCase().includes(search.toLowerCase()));
    if (activeFilter !== 'All') data = data.filter(t => t.category === activeFilter || t.type === activeFilter);
    return data.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, income, search, activeFilter, tab]);

  const totalExpenses = transactions.reduce((s, t) => s + Number(t.amount), 0);
  const totalIncome   = income.reduce((s, i) => s + Number(i.amount), 0);

  const confirmDelete = (item, isIncome) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('Delete Entry', `Remove "${item.name || item.source}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => isIncome ? deleteIncome(item.id) : deleteExpense(item.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activity</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('AddTransaction')}
          style={styles.addBtn}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Summary chips */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryChip, { backgroundColor: Colors.positiveLight }]}>
          <Text style={[styles.summaryLabel, { color: Colors.positive }]}>Income</Text>
          <Text style={[styles.summaryAmt, { color: Colors.positive }]}>${totalIncome.toFixed(0)}</Text>
        </View>
        <View style={[styles.summaryChip, { backgroundColor: Colors.negativeLight }]}>
          <Text style={[styles.summaryLabel, { color: Colors.negative }]}>Spent</Text>
          <Text style={[styles.summaryAmt, { color: Colors.negative }]}>${totalExpenses.toFixed(0)}</Text>
        </View>
        <View style={[styles.summaryChip, { backgroundColor: Colors.accentGlow }]}>
          <Text style={[styles.summaryLabel, { color: Colors.accent }]}>Net</Text>
          <Text style={[styles.summaryAmt, { color: totalIncome - totalExpenses >= 0 ? Colors.positive : Colors.negative }]}>
            ${Math.abs(totalIncome - totalExpenses).toFixed(0)}
          </Text>
        </View>
      </View>

      {/* Tab row */}
      <View style={styles.tabRow}>
        {['expenses', 'income', 'all'].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'all' ? 'All' : t === 'expenses' ? 'Expenses' : 'Income'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search transactions..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category filter chips */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={i => i}
        showsHorizontalScrollIndicator={false}
        style={styles.filterList}
        contentContainerStyle={{ paddingHorizontal: Spacing['4'], gap: 8 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => setActiveFilter(item)}
            style={[styles.filterChip, activeFilter === item && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, activeFilter === item && styles.filterTextActive]}>{item}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Transaction list */}
      <FlatList
        data={filtered}
        keyExtractor={(item, i) => item.id?.toString() || i.toString()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No transactions found</Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const isIncome = income.some(i => i.id === item.id);
          const cat = item.category || item.type || 'Other';
          const color = CAT_COLORS[cat] || Colors.textMuted;
          const dateStr = item.date ? format(new Date(item.date), 'MMM d') : '';
          return (
            <TouchableOpacity
              style={styles.txRow}
              onLongPress={() => confirmDelete(item, isIncome)}
              activeOpacity={0.7}
            >
              <View style={[styles.txIcon, { backgroundColor: `${color}18` }]}>
                <Ionicons
                  name={isIncome ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'}
                  size={22}
                  color={isIncome ? Colors.positive : color}
                />
              </View>
              <View style={styles.txInfo}>
                <Text style={styles.txName} numberOfLines={1}>{item.name || item.source || item.description || '—'}</Text>
                <View style={styles.txMeta}>
                  <View style={[styles.catBadge, { backgroundColor: `${color}18` }]}>
                    <Text style={[styles.catBadgeText, { color }]}>{cat}</Text>
                  </View>
                  <Text style={styles.txDate}>{dateStr}</Text>
                  {item.recurring && (
                    <View style={styles.recurBadge}>
                      <Ionicons name="repeat" size={10} color={Colors.accent} />
                      <Text style={styles.recurText}>R</Text>
                    </View>
                  )}
                </View>
              </View>
              <Text style={[styles.txAmt, { color: isIncome ? Colors.positive : Colors.negative }]}>
                {isIncome ? '+' : '-'}${Number(item.amount).toFixed(2)}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'], paddingBottom: Spacing['2'] },
  headerTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  summaryRow: { flexDirection: 'row', gap: Spacing['3'], paddingHorizontal: Spacing['4'], marginBottom: Spacing['3'] },
  summaryChip: { flex: 1, borderRadius: Radius.md, padding: Spacing['3'] },
  summaryLabel: { fontSize: Typography.xs, fontWeight: Typography.medium, textTransform: 'uppercase', letterSpacing: 0.4 },
  summaryAmt: { fontSize: Typography.lg, fontWeight: Typography.bold, marginTop: 2 },
  tabRow: { flexDirection: 'row', paddingHorizontal: Spacing['4'], gap: Spacing['2'], marginBottom: Spacing['3'] },
  tab: { flex: 1, paddingVertical: Spacing['2'], borderRadius: Radius.md, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  tabActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  tabText: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textSecondary },
  tabTextActive: { color: '#fff' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing['2'], backgroundColor: Colors.bgCard, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, marginHorizontal: Spacing['4'], paddingHorizontal: Spacing['3'], paddingVertical: Spacing['3'], marginBottom: Spacing['3'] },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: Typography.base, fontFamily: 'System' },
  filterList: { marginBottom: Spacing['3'] },
  filterChip: { paddingHorizontal: Spacing['3'], paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  filterText: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textSecondary },
  filterTextActive: { color: '#fff' },
  listContent: { paddingHorizontal: Spacing['4'], paddingBottom: 100 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing['3'], paddingVertical: Spacing['3'], borderBottomWidth: 1, borderBottomColor: Colors.border },
  txIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  txInfo: { flex: 1, gap: 4 },
  txName: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  txMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing['2'] },
  catBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full },
  catBadgeText: { fontSize: 10, fontWeight: Typography.semibold },
  txDate: { fontSize: Typography.xs, color: Colors.textMuted },
  recurBadge: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: Colors.accentGlow, paddingHorizontal: 5, paddingVertical: 2, borderRadius: Radius.full },
  recurText: { fontSize: 9, color: Colors.accent, fontWeight: Typography.bold },
  txAmt: { fontSize: Typography.base, fontWeight: Typography.semibold },
  empty: { alignItems: 'center', paddingTop: 60, gap: Spacing['3'] },
  emptyText: { fontSize: Typography.base, color: Colors.textMuted },
});
