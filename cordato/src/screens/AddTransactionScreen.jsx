import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import * as Haptics from 'expo-haptics';

import { Colors, Typography, Spacing, Radius } from '../lib/theme';
import { useExpenses, useIncome } from '../hooks/useFinancialData';

const CATEGORIES   = ['Housing', 'Food', 'Transport', 'Education', 'Health', 'Entertainment', 'Clothing', 'Savings', 'Subscriptions', 'Other'];
const INCOME_TYPES = ['Salary', 'Freelance', 'Investment', 'Rental', 'Gift', 'Other'];

export default function AddTransactionScreen() {
  const navigation = useNavigation();
  const { addExpense } = useExpenses();
  const { addIncome }  = useIncome();

  const [type, setType]           = useState('expense'); // 'expense' | 'income'
  const [name, setName]           = useState('');
  const [amount, setAmount]       = useState('');
  const [category, setCategory]   = useState('Food');
  const [incomeType, setIncomeType] = useState('Salary');
  const [date, setDate]           = useState(format(new Date(), 'yyyy-MM-dd'));
  const [notes, setNotes]         = useState('');
  const [recurring, setRecurring] = useState(false);
  const [saving, setSaving]       = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !amount.trim()) {
      Alert.alert('Missing fields', 'Please enter a name and amount.');
      return;
    }
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const form = { name: name.trim(), amount, date, notes, recurring };
    let error;
    if (type === 'expense') {
      ({ error } = await addExpense({ ...form, category }));
    } else {
      ({ error } = await addIncome({ source: name.trim(), amount, date, type: incomeType, notes, recurring }));
    }

    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.handle} />

      {/* Type toggle */}
      <View style={styles.typeRow}>
        <TouchableOpacity onPress={() => setType('expense')} style={[styles.typeBtn, type === 'expense' && styles.typeBtnActiveExp]}>
          <Ionicons name="arrow-up-outline" size={16} color={type === 'expense' ? '#fff' : Colors.textSecondary} />
          <Text style={[styles.typeBtnText, type === 'expense' && styles.typeBtnTextActive]}>Expense</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setType('income')} style={[styles.typeBtn, type === 'income' && styles.typeBtnActiveInc]}>
          <Ionicons name="arrow-down-outline" size={16} color={type === 'income' ? '#fff' : Colors.textSecondary} />
          <Text style={[styles.typeBtnText, type === 'income' && styles.typeBtnTextActive]}>Income</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
        {/* Amount — big center display */}
        <View style={styles.amountRow}>
          <Text style={styles.currencySign}>$</Text>
          <TextInput
            style={styles.amountInput}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={Colors.textMuted}
            autoFocus
          />
        </View>

        <View style={styles.fields}>
          <Field label="Description" value={name} onChange={setName} placeholder={type === 'expense' ? 'e.g. Whole Foods' : 'e.g. Freelance payment'} />
          <Field label="Date" value={date} onChange={setDate} placeholder="YYYY-MM-DD" />

          {type === 'expense' ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} contentContainerStyle={{ gap: 8 }}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity key={c} onPress={() => setCategory(c)}
                    style={[styles.catChip, category === c && styles.catChipActive]}>
                    <Text style={[styles.catChipText, category === c && styles.catChipTextActive]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Income Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} contentContainerStyle={{ gap: 8 }}>
                {INCOME_TYPES.map(t => (
                  <TouchableOpacity key={t} onPress={() => setIncomeType(t)}
                    style={[styles.catChip, incomeType === t && styles.catChipActive]}>
                    <Text style={[styles.catChipText, incomeType === t && styles.catChipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <Field label="Notes (optional)" value={notes} onChange={setNotes} placeholder="Add notes..." multiline />

          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleLabel}>Recurring monthly</Text>
              <Text style={styles.toggleSub}>Auto-include each month</Text>
            </View>
            <Switch value={recurring} onValueChange={setRecurring} trackColor={{ true: Colors.accent }} thumbColor="#fff" />
          </View>
        </View>

        <TouchableOpacity onPress={handleSave} disabled={saving} style={[styles.saveBtn, saving && { opacity: 0.6 }]}>
          <Text style={styles.saveBtnText}>{saving ? 'Saving...' : `Add ${type === 'expense' ? 'Expense' : 'Income'}`}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, placeholder, multiline }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, multiline && { height: 72, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bgCard },
  handle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8 },
  typeRow: { flexDirection: 'row', margin: Spacing['4'], gap: Spacing['3'], backgroundColor: Colors.bg, padding: 4, borderRadius: Radius.md },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: Radius.sm },
  typeBtnActiveExp: { backgroundColor: Colors.negative },
  typeBtnActiveInc: { backgroundColor: Colors.positive },
  typeBtnText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textSecondary },
  typeBtnTextActive: { color: '#fff' },
  form: { paddingHorizontal: Spacing['4'], paddingBottom: 40 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: Spacing['5'] },
  currencySign: { fontSize: 32, fontWeight: Typography.light, color: Colors.textSecondary, marginRight: 4 },
  amountInput: { fontSize: 52, fontWeight: Typography.bold, color: Colors.textPrimary, minWidth: 120, textAlign: 'center', fontFamily: 'System' },
  fields: { gap: Spacing['4'] },
  fieldGroup: { gap: 4 },
  fieldLabel: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textSecondary },
  fieldInput: { backgroundColor: Colors.bgInput, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['3'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily: 'System' },
  catChip: { paddingHorizontal: Spacing['3'], paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.bg, borderWidth: 1, borderColor: Colors.border },
  catChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  catChipText: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textSecondary },
  catChipTextActive: { color: '#fff' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.bg, borderRadius: Radius.md, padding: Spacing['4'], borderWidth: 1, borderColor: Colors.border },
  toggleLabel: { fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  toggleSub: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 2 },
  saveBtn: { backgroundColor: Colors.accent, borderRadius: Radius.md, padding: Spacing['4'], alignItems: 'center', marginTop: Spacing['6'] },
  saveBtnText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: '#fff' },
});
