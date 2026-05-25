import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';
import { useBills, useDashboard } from '../../hooks/useFinancialData';
import { Card, Divider, StatusBadge, ScreenHeader, EmptyState, PrimaryButton } from '../../components/common';

const CATEGORIES = ['Housing','Food','Transport','Education','Health','Entertainment','Clothing','Utilities','Other'];

export default function BillsScreen({ navigation }) {
  const { bills } = useAppStore();
  const { addBill, markBillPaid, deleteBill } = useBills();
  const { loadDashboard } = useDashboard();
  const [showForm, setShowForm]   = useState(false);
  const [refreshing, setRefresh]  = useState(false);
  const [form, setForm]           = useState({ name:'', amount:'', due_date:'', category:'Housing', recurring:false });
  const [saving, setSaving]       = useState(false);

  const onRefresh = async () => { setRefresh(true); await loadDashboard(); setRefresh(false); };
  const upcomingCount = bills.filter(b => !b.paid).length;
  const totalDue = bills.reduce((s, b) => s + Number(b.amount), 0);

  const handleAdd = async () => {
    if (!form.name || !form.amount) { Alert.alert('Required', 'Name and amount are required.'); return; }
    setSaving(true);
    const { error } = await addBill(form);
    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setForm({ name:'', amount:'', due_date:'', category:'Housing', recurring:false });
    setShowForm(false);
  };

  const confirmPay = (bill) => {
    Alert.alert('Mark as Paid', `Mark "${bill.name}" as paid?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark Paid', onPress: () => markBillPaid(bill.id) },
    ]);
  };

  const confirmDelete = (bill) => {
    Alert.alert('Delete Bill', `Delete "${bill.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteBill(bill.id) },
    ]);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScreenHeader
        title="Bill Tracker"
        subtitle={`${upcomingCount} upcoming`}
        action="Add Bill"
        onAction={() => setShowForm(true)}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Summary */}
        <View style={s.summaryRow}>
          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>UPCOMING</Text>
            <Text style={s.summaryVal}>{upcomingCount}</Text>
          </View>
          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>TOTAL DUE</Text>
            <Text style={[s.summaryVal, { color: Colors.negative }]}>${totalDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
          </View>
        </View>

        {/* Add Form */}
        {showForm && (
          <Card style={{ marginBottom: Spacing['4'] }}>
            <Text style={s.formTitle}>New Bill</Text>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex: 2 }]}>
                <Text style={s.fieldLabel}>NAME</Text>
                <TextInput style={s.input} value={form.name} onChangeText={v => setForm(p => ({ ...p, name: v }))} placeholder="e.g. Rent" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex: 1 }]}>
                <Text style={s.fieldLabel}>AMOUNT ($)</Text>
                <TextInput style={s.input} value={form.amount} onChangeText={v => setForm(p => ({ ...p, amount: v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex: 1 }]}>
                <Text style={s.fieldLabel}>DUE DATE</Text>
                <TextInput style={s.input} value={form.due_date} onChangeText={v => setForm(p => ({ ...p, due_date: v }))} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex: 1 }]}>
                <Text style={s.fieldLabel}>CATEGORY</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop:6 }} contentContainerStyle={{ gap:6 }}>
                  {CATEGORIES.map(c => (
                    <TouchableOpacity key={c} onPress={() => setForm(p => ({ ...p, category: c }))} style={[s.chip, form.category === c && s.chipActive]}>
                      <Text style={[s.chipText, form.category === c && s.chipTextActive]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
            <View style={s.toggleRow}>
              <Text style={s.toggleLabel}>Recurring monthly</Text>
              <Switch value={form.recurring} onValueChange={v => setForm(p => ({ ...p, recurring: v }))} trackColor={{ true: Colors.accent }} thumbColor="#fff" />
            </View>
            <View style={s.formBtns}>
              <PrimaryButton label={saving ? 'Adding...' : 'Add Bill'} onPress={handleAdd} loading={saving} style={{ flex: 1 }} />
              <TouchableOpacity onPress={() => setShowForm(false)} style={s.cancelBtn}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Bills table header */}
        <View style={s.tableHeader}>
          <Text style={[s.tableHeaderCell, { flex: 1 }]}>STATUS</Text>
          <Text style={[s.tableHeaderCell, { flex: 2 }]}>BILL</Text>
          <Text style={[s.tableHeaderCell, { flex: 1.5 }]}>DUE</Text>
          <Text style={[s.tableHeaderCell, { flex: 1, textAlign:'right' }]}>AMOUNT</Text>
        </View>

        {bills.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No bills recorded"
            subtitle="Add bills to track upcoming payments and due dates."
            action="Add Bill"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <Card style={{ padding: 0, overflow:'hidden' }}>
            {bills.map((bill, i) => {
              const due = bill.due_date ? new Date(bill.due_date) : null;
              const days = due ? Math.ceil((due - new Date()) / 86400000) : null;
              const isOverdue = days !== null && days < 0;
              const isDueSoon = days !== null && days <= 3 && !isOverdue;
              const statusType = bill.paid ? 'success' : isOverdue ? 'danger' : isDueSoon ? 'warning' : 'neutral';
              const statusLabel = bill.paid ? 'Paid' : isOverdue ? 'Overdue' : isDueSoon ? 'Soon' : 'Upcoming';
              return (
                <React.Fragment key={bill.id}>
                  <TouchableOpacity
                    style={s.billRow}
                    onLongPress={() => confirmDelete(bill)}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1 }}>
                      <StatusBadge label={statusLabel} type={statusType} />
                    </View>
                    <View style={{ flex: 2 }}>
                      <Text style={s.billName}>{bill.name}{bill.recurring ? ' (R)' : ''}</Text>
                    </View>
                    <View style={{ flex: 1.5 }}>
                      <Text style={[s.billDue, { color: isOverdue ? Colors.negative : isDueSoon ? Colors.warning : Colors.textMuted }]}>
                        {due ? format(due, 'yyyy-MM-dd') : '--'}
                      </Text>
                    </View>
                    <View style={{ flex: 1, alignItems:'flex-end', flexDirection:'row', justifyContent:'flex-end', gap:8 }}>
                      <Text style={s.billAmt}>${Number(bill.amount).toFixed(2)}</Text>
                      {!bill.paid && (
                        <TouchableOpacity onPress={() => confirmPay(bill)} hitSlop={{ top:8, bottom:8, left:8, right:8 }}>
                          <Ionicons name="checkmark-circle-outline" size={18} color={Colors.positive} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                  {i < bills.length - 1 && <Divider />}
                </React.Fragment>
              );
            })}
          </Card>
        )}
        <Text style={s.hint}>Bills auto-log as expenses when marked paid. Long press to delete.</Text>
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex:1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing['4'] },
  summaryRow: { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['4'] },
  summaryCard: { flex:1, backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth:1, borderColor: Colors.border },
  summaryLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.5 },
  summaryVal: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary, marginTop:4 },
  formTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary, marginBottom: Spacing['4'] },
  formGrid: { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['3'] },
  formField: { gap:4 },
  fieldLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.5 },
  input: { backgroundColor: Colors.bgInput, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['3'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  chip: { paddingHorizontal: Spacing['3'], paddingVertical:6, borderRadius: Radius.full, backgroundColor: Colors.bgElevated, borderWidth:1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { fontSize: Typography.xs, fontWeight: Typography.medium, color: Colors.textSecondary },
  chipTextActive: { color:'#fff' },
  toggleRow: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingVertical: Spacing['3'], borderTopWidth:1, borderTopColor: Colors.border, marginTop: Spacing['2'] },
  toggleLabel: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  formBtns: { flexDirection:'row', gap: Spacing['3'], marginTop: Spacing['4'] },
  cancelBtn: { flex:1, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, alignItems:'center', justifyContent:'center' },
  cancelText: { fontSize: Typography.base, color: Colors.textSecondary, fontWeight: Typography.medium },
  tableHeader: { flexDirection:'row', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['2'], marginBottom:4 },
  tableHeaderCell: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textMuted, textTransform:'uppercase', letterSpacing:0.5 },
  billRow: { flexDirection:'row', alignItems:'center', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'] },
  billName: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary },
  billDue: { fontSize: Typography.xs },
  billAmt: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  hint: { fontSize: Typography.xs, color: Colors.textMuted, textAlign:'center', marginTop: Spacing['3'] },
});
