import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';
import { useDashboard } from '../../hooks/useFinancialData';
import { getAuthedClient } from '../../lib/supabase';
import { useAuth } from '@clerk/clerk-expo';
import { Card, Divider, EmptyState, ScreenHeader, PrimaryButton } from '../../components/common';

const BILLING_CYCLE = ['Monthly', 'Annually', 'Weekly', 'Quarterly'];
const CATEGORIES    = ['Entertainment','Utilities','Software','Health','Finance','Other'];

export default function SubscriptionsScreen({ navigation }) {
  const { subscriptions, setSubscriptions } = useAppStore();
  const { getToken, userId } = useAuth();
  const { loadDashboard } = useDashboard();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState({ name:'', amount:'', renewal_date:'', category:'Entertainment', billing_cycle:'Monthly' });
  const [saving, setSaving]     = useState(false);
  const [refreshing, setRefresh] = useState(false);

  const onRefresh = async () => { setRefresh(true); await loadDashboard(); setRefresh(false); };
  const monthlyTotal = subscriptions.reduce((s, sub) => {
    const amt = Number(sub.amount);
    if (sub.billing_cycle === 'Annually') return s + amt / 12;
    if (sub.billing_cycle === 'Weekly')   return s + amt * 4.33;
    if (sub.billing_cycle === 'Quarterly') return s + amt / 3;
    return s + amt;
  }, 0);

  const handleAdd = async () => {
    if (!form.name || !form.amount) { Alert.alert('Required', 'Name and amount are required.'); return; }
    setSaving(true);
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('subscriptions').insert([{
      name: form.name, amount: parseFloat(form.amount),
      renewal_date: form.renewal_date || null,
      category: form.category,
      billing_cycle: form.billing_cycle,
      user_id: userId,
    }]).select();
    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setSubscriptions([...subscriptions, data[0]]);
    setForm({ name:'', amount:'', renewal_date:'', category:'Entertainment', billing_cycle:'Monthly' });
    setShowForm(false);
  };

  const handleDelete = (sub) => {
    Alert.alert('Remove Subscription', `Remove "${sub.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        const client = await getAuthedClient(getToken);
        await client.from('subscriptions').delete().eq('id', sub.id);
        setSubscriptions(subscriptions.filter(s => s.id !== sub.id));
      }},
    ]);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScreenHeader title="Subscription Manager" subtitle={`$${monthlyTotal.toFixed(2)}/month total`} action="Add" onAction={() => setShowForm(true)} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}>
        {/* Add Form */}
        {showForm && (
          <Card style={{ marginBottom: Spacing['4'] }}>
            <Text style={s.formTitle}>New Subscription</Text>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex:2 }]}>
                <Text style={s.fieldLabel}>SERVICE</Text>
                <TextInput style={s.input} value={form.name} onChangeText={v => setForm(p => ({ ...p, name:v }))} placeholder="e.g. Netflix" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>AMOUNT ($)</Text>
                <TextInput style={s.input} value={form.amount} onChangeText={v => setForm(p => ({ ...p, amount:v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={[s.formField, { marginBottom: Spacing['3'] }]}>
              <Text style={s.fieldLabel}>BILLING CYCLE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop:6 }} contentContainerStyle={{ gap:6 }}>
                {BILLING_CYCLE.map(c => (
                  <TouchableOpacity key={c} onPress={() => setForm(p => ({ ...p, billing_cycle:c }))} style={[s.chip, form.billing_cycle === c && s.chipActive]}>
                    <Text style={[s.chipText, form.billing_cycle === c && s.chipTextActive]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>NEXT RENEWAL</Text>
                <TextInput style={s.input} value={form.renewal_date} onChangeText={v => setForm(p => ({ ...p, renewal_date:v }))} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>CATEGORY</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop:6 }} contentContainerStyle={{ gap:6 }}>
                  {CATEGORIES.map(c => (
                    <TouchableOpacity key={c} onPress={() => setForm(p => ({ ...p, category:c }))} style={[s.chip, form.category === c && s.chipActive]}>
                      <Text style={[s.chipText, form.category === c && s.chipTextActive]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
            <View style={s.formBtns}>
              <PrimaryButton label={saving ? 'Saving...' : 'Add Subscription'} onPress={handleAdd} loading={saving} style={{ flex:1 }} />
              <TouchableOpacity onPress={() => setShowForm(false)} style={s.cancelBtn}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Table header */}
        <View style={s.tableHeader}>
          <Text style={[s.tableHeaderCell, { flex:2 }]}>SERVICE</Text>
          <Text style={[s.tableHeaderCell, { flex:1 }]}>BILLING</Text>
          <Text style={[s.tableHeaderCell, { flex:1.5 }]}>NEXT RENEWAL</Text>
          <Text style={[s.tableHeaderCell, { flex:1, textAlign:'right' }]}>AMOUNT</Text>
        </View>

        {subscriptions.length === 0 ? (
          <EmptyState icon="repeat-outline" title="No subscriptions tracked" subtitle="Add your recurring subscriptions to track monthly spend." action="Add Subscription" onAction={() => setShowForm(true)} />
        ) : (
          <Card style={{ padding:0, overflow:'hidden' }}>
            {subscriptions.map((sub, i) => {
              const renew = sub.renewal_date ? new Date(sub.renewal_date) : null;
              const days  = renew ? Math.ceil((renew - new Date()) / 86400000) : null;
              const isSoon = days !== null && days <= 7 && days >= 0;
              return (
                <React.Fragment key={sub.id}>
                  <TouchableOpacity style={s.subRow} onLongPress={() => handleDelete(sub)} activeOpacity={0.75}>
                    <View style={{ flex:2 }}>
                      <Text style={s.subName}>{sub.name}</Text>
                      {sub.category && <Text style={s.subCat}>{sub.category}</Text>}
                    </View>
                    <Text style={[s.subCell, { flex:1 }]}>{sub.billing_cycle || 'Monthly'}</Text>
                    <Text style={[s.subCell, { flex:1.5, color: isSoon ? Colors.warning : Colors.textMuted }]}>
                      {renew ? format(renew, 'yyyy-MM-dd') : '--'}{isSoon ? ' (soon)' : ''}
                    </Text>
                    <Text style={[s.subCell, { flex:1, textAlign:'right', color: Colors.textPrimary, fontWeight: Typography.semibold }]}>
                      ${Number(sub.amount).toFixed(2)}
                    </Text>
                  </TouchableOpacity>
                  {i < subscriptions.length - 1 && <Divider />}
                </React.Fragment>
              );
            })}
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Monthly equivalent total</Text>
              <Text style={s.totalVal}>${monthlyTotal.toFixed(2)}/mo</Text>
            </View>
          </Card>
        )}
        <Text style={s.hint}>Long press to remove. Billing cycle normalizes to monthly equivalent.</Text>
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex:1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing['4'] },
  formTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary, marginBottom: Spacing['4'] },
  formGrid: { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['3'] },
  formField: { gap:4 },
  fieldLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.5 },
  input: { backgroundColor: Colors.bgInput, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['3'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  chip: { paddingHorizontal: Spacing['3'], paddingVertical:6, borderRadius: Radius.full, backgroundColor: Colors.bgElevated, borderWidth:1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { fontSize: Typography.xs, fontWeight: Typography.medium, color: Colors.textSecondary },
  chipTextActive: { color:'#fff' },
  formBtns: { flexDirection:'row', gap: Spacing['3'], marginTop: Spacing['4'] },
  cancelBtn: { flex:1, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, alignItems:'center', justifyContent:'center', paddingVertical: Spacing['3'] },
  cancelText: { fontSize: Typography.base, color: Colors.textSecondary, fontWeight: Typography.medium },
  tableHeader: { flexDirection:'row', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['2'], marginBottom:4 },
  tableHeaderCell: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textMuted, textTransform:'uppercase', letterSpacing:0.5 },
  subRow: { flexDirection:'row', alignItems:'center', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'] },
  subName: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary },
  subCat:  { fontSize: Typography.xs, color: Colors.textMuted, marginTop:2 },
  subCell: { fontSize: Typography.sm, color: Colors.textSecondary },
  totalRow: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', padding: Spacing['4'], borderTopWidth:1, borderTopColor: Colors.border, backgroundColor: Colors.bgElevated },
  totalLabel: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  totalVal: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary },
  hint: { fontSize: Typography.xs, color: Colors.textMuted, textAlign:'center', marginTop: Spacing['3'] },
});
