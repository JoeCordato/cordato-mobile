import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';
import { useDashboard } from '../../hooks/useFinancialData';
import { getAuthedClient } from '../../lib/supabase';
import { useAuth } from '@clerk/clerk-expo';
import { Card, Divider, ProgressBar, EmptyState, ScreenHeader, PrimaryButton } from '../../components/common';

function calcAvalanche(debts, extra = 0) {
  if (!debts.length) return [];
  let d = debts.map(x => ({ ...x, balance: Number(x.balance), min: Number(x.minimum_payment), apr: Number(x.apr) }));
  d.sort((a, b) => b.apr - a.apr);
  return d.map((debt, i) => {
    const monthly = debt.min + (i === 0 ? extra : 0);
    const months = monthly > (debt.balance * debt.apr / 1200) ? Math.ceil(Math.log(monthly / (monthly - debt.balance * debt.apr / 1200)) / Math.log(1 + debt.apr / 1200)) : 0;
    return { ...debt, order: i + 1, months: Math.max(months, 1), monthly };
  });
}

function calcSnowball(debts, extra = 0) {
  if (!debts.length) return [];
  let d = debts.map(x => ({ ...x, balance: Number(x.balance), min: Number(x.minimum_payment), apr: Number(x.apr) }));
  d.sort((a, b) => a.balance - b.balance);
  return d.map((debt, i) => {
    const monthly = debt.min + (i === 0 ? extra : 0);
    const months = monthly > (debt.balance * debt.apr / 1200) ? Math.ceil(Math.log(monthly / (monthly - debt.balance * debt.apr / 1200)) / Math.log(1 + debt.apr / 1200)) : 0;
    return { ...debt, order: i + 1, months: Math.max(months, 1), monthly };
  });
}

export default function DebtScreen({ navigation }) {
  const { debts, setDebts } = useAppStore();
  const { getToken, userId } = useAuth();
  const { loadDashboard } = useDashboard();
  const [method, setMethod]   = useState('avalanche');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]       = useState({ name:'', balance:'', apr:'', minimum_payment:'' });
  const [saving, setSaving]   = useState(false);
  const [refreshing, setRefresh] = useState(false);
  const [extra, setExtra]     = useState('0');

  const onRefresh = async () => { setRefresh(true); await loadDashboard(); setRefresh(false); };
  const totalDebt = debts.reduce((s, d) => s + Number(d.balance), 0);
  const totalMin  = debts.reduce((s, d) => s + Number(d.minimum_payment), 0);

  const plan = useMemo(() => {
    const e = parseFloat(extra) || 0;
    return method === 'avalanche' ? calcAvalanche(debts, e) : calcSnowball(debts, e);
  }, [debts, method, extra]);

  const handleAdd = async () => {
    if (!form.name || !form.balance) { Alert.alert('Required', 'Name and balance are required.'); return; }
    setSaving(true);
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('debts').insert([{
      name: form.name, balance: parseFloat(form.balance),
      apr: parseFloat(form.apr || '0'), minimum_payment: parseFloat(form.minimum_payment || '0'),
      user_id: userId,
    }]).select();
    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setDebts([...debts, data[0]]);
    setForm({ name:'', balance:'', apr:'', minimum_payment:'' });
    setShowForm(false);
  };

  const handleDelete = (debt) => {
    Alert.alert('Delete Debt', `Delete "${debt.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const client = await getAuthedClient(getToken);
        await client.from('debts').delete().eq('id', debt.id);
        setDebts(debts.filter(d => d.id !== debt.id));
      }},
    ]);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScreenHeader title="Debt Payoff Planner" subtitle={`Total: $${totalDebt.toLocaleString('en-US', { minimumFractionDigits: 2 })}`} action="Add Debt" onAction={() => setShowForm(true)} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}>
        {/* Method toggle */}
        <View style={s.methodRow}>
          <TouchableOpacity onPress={() => setMethod('avalanche')} style={[s.methodBtn, method === 'avalanche' && s.methodActive]}>
            <Text style={[s.methodText, method === 'avalanche' && s.methodTextActive]}>Avalanche</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMethod('snowball')} style={[s.methodBtn, method === 'snowball' && s.methodActive]}>
            <Text style={[s.methodText, method === 'snowball' && s.methodTextActive]}>Snowball</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.methodDesc}>
          {method === 'avalanche' ? 'Pay highest APR first. Minimizes total interest paid.' : 'Pay smallest balance first. Builds momentum with quick wins.'}
        </Text>

        {/* Add Form */}
        {showForm && (
          <Card style={{ marginBottom: Spacing['4'] }}>
            <Text style={s.formTitle}>New Debt</Text>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex:2 }]}>
                <Text style={s.fieldLabel}>NAME</Text>
                <TextInput style={s.input} value={form.name} onChangeText={v => setForm(p => ({ ...p, name:v }))} placeholder="e.g. Chase Card" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>BALANCE ($)</Text>
                <TextInput style={s.input} value={form.balance} onChangeText={v => setForm(p => ({ ...p, balance:v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>APR (%)</Text>
                <TextInput style={s.input} value={form.apr} onChangeText={v => setForm(p => ({ ...p, apr:v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>MIN PAYMENT ($)</Text>
                <TextInput style={s.input} value={form.minimum_payment} onChangeText={v => setForm(p => ({ ...p, minimum_payment:v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={s.formBtns}>
              <PrimaryButton label={saving ? 'Adding...' : 'Add Debt'} onPress={handleAdd} loading={saving} style={{ flex:1 }} variant="danger" />
              <TouchableOpacity onPress={() => setShowForm(false)} style={s.cancelBtn}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Summary cards */}
        {debts.length > 0 && (
          <>
            <View style={s.summaryRow}>
              <View style={s.summaryCard}>
                <Text style={s.summaryLabel}>TOTAL DEBT</Text>
                <Text style={[s.summaryVal, { color: Colors.negative }]}>${totalDebt.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
              </View>
              <View style={s.summaryCard}>
                <Text style={s.summaryLabel}>MIN PAYMENTS</Text>
                <Text style={s.summaryVal}>${totalMin.toFixed(0)}/mo</Text>
              </View>
            </View>

            {/* Extra payment input */}
            <View style={s.extraRow}>
              <Text style={s.extraLabel}>Extra monthly payment</Text>
              <View style={s.extraInput}>
                <Text style={s.extraDollar}>$</Text>
                <TextInput style={s.extraField} value={extra} onChangeText={setExtra} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>

            {/* Debt table */}
            <View style={s.tableHeader}>
              <Text style={[s.tableHeaderCell, { flex:2 }]}>DEBT</Text>
              <Text style={[s.tableHeaderCell, { flex:1 }]}>BALANCE</Text>
              <Text style={[s.tableHeaderCell, { flex:0.6 }]}>APR</Text>
              <Text style={[s.tableHeaderCell, { flex:0.6 }]}>MIN</Text>
            </View>
            <Card style={{ padding:0, overflow:'hidden', marginBottom: Spacing['4'] }}>
              {plan.map((debt, i) => (
                <React.Fragment key={debt.id}>
                  <TouchableOpacity style={s.debtRow} onLongPress={() => handleDelete(debt)} activeOpacity={0.75}>
                    <View style={{ flex:2 }}>
                      <View style={s.debtOrderRow}>
                        <View style={s.orderBadge}><Text style={s.orderText}>{debt.order}</Text></View>
                        <Text style={s.debtName} numberOfLines={1}>{debt.name}</Text>
                      </View>
                      {debt.months > 0 && <Text style={s.debtMonths}>{debt.months} months payoff</Text>}
                    </View>
                    <Text style={[s.debtCell, { flex:1, color: Colors.negative }]}>${Number(debt.balance).toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
                    <Text style={[s.debtCell, { flex:0.6 }]}>{debt.apr}%</Text>
                    <Text style={[s.debtCell, { flex:0.6 }]}>${debt.monthly.toFixed(0)}</Text>
                  </TouchableOpacity>
                  {i < plan.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </Card>
            <Text style={s.hint}>Long press to delete. Payoff estimates assume consistent payments.</Text>
          </>
        )}

        {debts.length === 0 && !showForm && (
          <EmptyState icon="card-outline" title="No debts recorded" subtitle="Add debts to see your payoff plan and estimated timeline." action="Add Debt" onAction={() => setShowForm(true)} />
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex:1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing['4'] },
  methodRow: { flexDirection:'row', backgroundColor: Colors.bgCard, padding:3, borderRadius: Radius.md, marginBottom: Spacing['2'] },
  methodBtn: { flex:1, paddingVertical: Spacing['3'], alignItems:'center', borderRadius: Radius.sm },
  methodActive: { backgroundColor: Colors.accent },
  methodText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  methodTextActive: { color:'#fff' },
  methodDesc: { fontSize: Typography.xs, color: Colors.textMuted, marginBottom: Spacing['4'] },
  formTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary, marginBottom: Spacing['4'] },
  formGrid: { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['3'] },
  formField: { gap:4 },
  fieldLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.5 },
  input: { backgroundColor: Colors.bgInput, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['3'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  formBtns: { flexDirection:'row', gap: Spacing['3'], marginTop: Spacing['4'] },
  cancelBtn: { flex:1, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, alignItems:'center', justifyContent:'center', paddingVertical: Spacing['3'] },
  cancelText: { fontSize: Typography.base, color: Colors.textSecondary, fontWeight: Typography.medium },
  summaryRow: { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['4'] },
  summaryCard: { flex:1, backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth:1, borderColor: Colors.border },
  summaryLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.5 },
  summaryVal: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary, marginTop:4 },
  extraRow: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth:1, borderColor: Colors.border, marginBottom: Spacing['4'] },
  extraLabel: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  extraInput: { flexDirection:'row', alignItems:'center', backgroundColor: Colors.bgInput, borderRadius: Radius.md, borderWidth:1, borderColor: Colors.border, paddingHorizontal: Spacing['3'] },
  extraDollar: { fontSize: Typography.base, color: Colors.textSecondary, marginRight:2 },
  extraField: { fontSize: Typography.base, color: Colors.textPrimary, width:70, paddingVertical: Spacing['2'], fontFamily:'System' },
  tableHeader: { flexDirection:'row', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['2'], marginBottom:4 },
  tableHeaderCell: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textMuted, textTransform:'uppercase', letterSpacing:0.5 },
  debtRow: { flexDirection:'row', alignItems:'center', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'] },
  debtOrderRow: { flexDirection:'row', alignItems:'center', gap:8 },
  orderBadge: { width:20, height:20, borderRadius:10, backgroundColor: Colors.accent, alignItems:'center', justifyContent:'center' },
  orderText: { fontSize:10, fontWeight: Typography.bold, color:'#fff' },
  debtName: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary, flex:1 },
  debtMonths: { fontSize: Typography.xs, color: Colors.textMuted, marginTop:2, marginLeft:28 },
  debtCell: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textSecondary },
  hint: { fontSize: Typography.xs, color: Colors.textMuted, textAlign:'center', marginTop: Spacing['2'] },
});
