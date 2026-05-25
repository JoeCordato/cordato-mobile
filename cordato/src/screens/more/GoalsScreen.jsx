import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';
import { useDashboard } from '../../hooks/useFinancialData';
import { getAuthedClient } from '../../lib/supabase';
import { useAuth } from '@clerk/clerk-expo';
import { Card, Divider, ProgressBar, EmptyState, ScreenHeader, PrimaryButton } from '../../components/common';

export default function GoalsScreen({ navigation }) {
  const { goals, setGoals } = useAppStore();
  const { loadDashboard } = useDashboard();
  const { getToken, userId } = useAuth();
  const [showForm, setShowForm]   = useState(false);
  const [fundsModal, setFundsModal] = useState(null); // goal id
  const [addAmount, setAddAmount]  = useState('');
  const [form, setForm]           = useState({ name:'', target:'', current:'0', deadline:'' });
  const [saving, setSaving]       = useState(false);
  const [refreshing, setRefresh]  = useState(false);

  const onRefresh = async () => { setRefresh(true); await loadDashboard(); setRefresh(false); };

  const handleAdd = async () => {
    if (!form.name || !form.target) { Alert.alert('Required', 'Name and target are required.'); return; }
    setSaving(true);
    const client = await getAuthedClient(getToken);
    const { data, error } = await client.from('savings_goals')
      .insert([{ name: form.name, target: parseFloat(form.target), current: parseFloat(form.current || '0'), deadline: form.deadline || null, user_id: userId }]).select();
    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setGoals([...goals, data[0]]);
    setForm({ name:'', target:'', current:'0', deadline:'' });
    setShowForm(false);
  };

  const handleAddFunds = async (goalId) => {
    const amt = parseFloat(addAmount);
    if (!amt || amt <= 0) { Alert.alert('Invalid', 'Enter a valid amount.'); return; }
    setSaving(true);
    const goal = goals.find(g => g.id === goalId);
    const newCurrent = Number(goal.current) + amt;
    const client = await getAuthedClient(getToken);
    const { error } = await client.from('savings_goals').update({ current: newCurrent }).eq('id', goalId);
    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setGoals(goals.map(g => g.id === goalId ? { ...g, current: newCurrent } : g));
    setFundsModal(null);
    setAddAmount('');
  };

  const handleDelete = (goal) => {
    Alert.alert('Delete Goal', `Delete "${goal.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const client = await getAuthedClient(getToken);
        await client.from('savings_goals').delete().eq('id', goal.id);
        setGoals(goals.filter(g => g.id !== goal.id));
      }},
    ]);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScreenHeader title="Savings Goals" subtitle={`${goals.length} goal${goals.length !== 1 ? 's' : ''}`} action="Add Goal" onAction={() => setShowForm(true)} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}>

        {/* Add Form */}
        {showForm && (
          <Card style={{ marginBottom: Spacing['4'] }}>
            <Text style={s.formTitle}>New Goal</Text>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex:2 }]}>
                <Text style={s.fieldLabel}>NAME</Text>
                <TextInput style={s.input} value={form.name} onChangeText={v => setForm(p => ({ ...p, name:v }))} placeholder="e.g. New Car" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>CURRENT ($)</Text>
                <TextInput style={s.input} value={form.current} onChangeText={v => setForm(p => ({ ...p, current:v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={s.formGrid}>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>TARGET ($)</Text>
                <TextInput style={s.input} value={form.target} onChangeText={v => setForm(p => ({ ...p, target:v }))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={Colors.textMuted} />
              </View>
              <View style={[s.formField, { flex:1 }]}>
                <Text style={s.fieldLabel}>DEADLINE</Text>
                <TextInput style={s.input} value={form.deadline} onChangeText={v => setForm(p => ({ ...p, deadline:v }))} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textMuted} />
              </View>
            </View>
            <View style={s.formBtns}>
              <PrimaryButton label={saving ? 'Saving...' : 'Add Goal'} onPress={handleAdd} loading={saving} style={{ flex:1 }} />
              <TouchableOpacity onPress={() => setShowForm(false)} style={s.cancelBtn}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {goals.length === 0 ? (
          <EmptyState icon="flag-outline" title="No savings goals" subtitle="Set a goal and track your progress toward it." action="Add Goal" onAction={() => setShowForm(true)} />
        ) : (
          goals.map(goal => {
            const pct = goal.target > 0 ? Math.min(Number(goal.current) / Number(goal.target), 1) : 0;
            const isComplete = pct >= 1;
            const isFundsOpen = fundsModal === goal.id;
            return (
              <Card key={goal.id} style={{ marginBottom: Spacing['3'], padding: 0, overflow:'hidden' }}>
                <View style={s.goalHeader}>
                  <View style={s.goalTitleRow}>
                    <Text style={s.goalName}>{goal.name}</Text>
                    {isComplete && (
                      <View style={s.completeBadge}>
                        <Ionicons name="checkmark" size={10} color={Colors.positive} />
                        <Text style={s.completeText}>Complete</Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleDelete(goal)} hitSlop={{ top:8, bottom:8, left:8, right:8 }}>
                    <Ionicons name="close" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                </View>

                <View style={s.goalBody}>
                  <View style={s.goalAmtRow}>
                    <Text style={s.goalSaved}>${Number(goal.current).toLocaleString('en-US', { minimumFractionDigits: 2 })} saved</Text>
                    <Text style={s.goalTarget}>${Number(goal.target).toLocaleString('en-US', { minimumFractionDigits: 2 })} goal</Text>
                  </View>
                  <ProgressBar progress={pct} color={isComplete ? Colors.positive : Colors.accent} height={6} style={{ marginVertical: Spacing['2'] }} />
                  <Text style={s.goalPct}>{Math.round(pct * 100)}% complete{goal.deadline ? ` · Deadline ${goal.deadline}` : ''}</Text>

                  {/* Add Funds inline */}
                  {!isFundsOpen ? (
                    <TouchableOpacity onPress={() => { setFundsModal(goal.id); setAddAmount(''); }} style={s.addFundsBtn}>
                      <Ionicons name="add" size={14} color={Colors.accent} />
                      <Text style={s.addFundsText}>Add Funds</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={s.fundsForm}>
                      <TextInput
                        style={[s.input, { flex:1 }]}
                        value={addAmount}
                        onChangeText={setAddAmount}
                        keyboardType="decimal-pad"
                        placeholder="Amount to add"
                        placeholderTextColor={Colors.textMuted}
                        autoFocus
                      />
                      <TouchableOpacity onPress={() => handleAddFunds(goal.id)} style={s.fundsAddBtn}>
                        <Text style={s.fundsAddText}>{saving ? '...' : 'Add'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setFundsModal(null)} style={s.fundsCancelBtn}>
                        <Ionicons name="close" size={16} color={Colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </Card>
            );
          })
        )}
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
  formBtns: { flexDirection:'row', gap: Spacing['3'], marginTop: Spacing['4'] },
  cancelBtn: { flex:1, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, alignItems:'center', justifyContent:'center', paddingVertical: Spacing['3'] },
  cancelText: { fontSize: Typography.base, color: Colors.textSecondary, fontWeight: Typography.medium },
  goalHeader: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal: Spacing['5'], paddingTop: Spacing['4'], paddingBottom: Spacing['2'] },
  goalTitleRow: { flexDirection:'row', alignItems:'center', gap: Spacing['2'] },
  goalName: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  completeBadge: { flexDirection:'row', alignItems:'center', gap:3, backgroundColor: Colors.positiveLight, paddingHorizontal:7, paddingVertical:2, borderRadius: Radius.full },
  completeText: { fontSize:10, color: Colors.positive, fontWeight: Typography.semibold },
  goalBody: { paddingHorizontal: Spacing['5'], paddingBottom: Spacing['4'] },
  goalAmtRow: { flexDirection:'row', justifyContent:'space-between', marginBottom: Spacing['2'] },
  goalSaved: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  goalTarget: { fontSize: Typography.sm, color: Colors.textMuted },
  goalPct: { fontSize: Typography.xs, color: Colors.textSecondary, marginBottom: Spacing['3'] },
  addFundsBtn: { flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, borderWidth:1, borderColor: Colors.accent, borderRadius: Radius.md, paddingVertical: Spacing['3'] },
  addFundsText: { fontSize: Typography.sm, color: Colors.accent, fontWeight: Typography.semibold },
  fundsForm: { flexDirection:'row', alignItems:'center', gap: Spacing['2'] },
  fundsAddBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'], borderRadius: Radius.md },
  fundsAddText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color:'#fff' },
  fundsCancelBtn: { padding: Spacing['2'] },
});
