import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Switch, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';
import { useUserSettings } from '../../hooks/useFinancialData';
import { getAuthedClient } from '../../lib/supabase';
import { Card, Divider, ScreenHeader, PrimaryButton, StatBox } from '../../components/common';

const STRIPE = {
  pro_monthly:     'https://buy.stripe.com/eVq6oG89y5xd5h45rhgYU01',
  premium_monthly: 'https://buy.stripe.com/bJe9ASdtS9Nt8tgg5VgYU02',
  pro_annual:      'https://buy.stripe.com/28E5kCexWbVBfVIdXNgYU03',
  premium_annual:  'https://buy.stripe.com/14A7sKexWf7N7pc2f5gYU04',
  portal:          'https://billing.stripe.com/p/login/eVq7sK4Xm7FlfVIdXNgYU00',
};

export default function SettingsScreen({ navigation }) {
  const { signOut } = useAuth();
  const { user }    = useUser();
  const { updateSettings } = useUserSettings();
  const { getToken, userId } = useAuth();
  const { tier, budget, categoryBudgets, setBudget, setCategoryBudgets } = useAppStore();

  const [budgetInput, setBudgetInput]   = useState(String(budget));
  const [categories, setCategories]     = useState([]);
  const [newCat, setNewCat]             = useState('');
  const [saving, setSaving]             = useState(false);

  const DEFAULT_CATS = ['Housing','Food','Transport','Education','Health','Entertainment','Clothing','Savings','Subscriptions','Other'];

  useEffect(() => {
    (async () => {
      const client = await getAuthedClient(getToken);
      const { data } = await client.from('user_settings').select('categories,budget').eq('user_id', userId).single();
      if (data?.categories) setCategories(data.categories);
      else setCategories(DEFAULT_CATS);
      if (data?.budget) setBudgetInput(String(data.budget));
    })();
  }, []);

  const saveBudget = async () => {
    const val = parseFloat(budgetInput);
    if (!val || val <= 0) { Alert.alert('Invalid', 'Enter a valid budget amount.'); return; }
    setSaving(true);
    await updateSettings({ budget: val });
    setBudget(val);
    setSaving(false);
    Alert.alert('Saved', 'Monthly budget updated.');
  };

  const handleAddCategory = async () => {
    if (!newCat.trim()) return;
    const updated = [...categories, newCat.trim()];
    setCategories(updated);
    setNewCat('');
    await updateSettings({ categories: updated });
  };

  const handleRemoveCategory = async (cat) => {
    if (DEFAULT_CATS.includes(cat)) { Alert.alert('Cannot remove', 'Default categories cannot be removed.'); return; }
    const updated = categories.filter(c => c !== cat);
    setCategories(updated);
    await updateSettings({ categories: updated });
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const tierLabel = tier === 'premium' ? 'Cordato Premium' : tier === 'pro' ? 'Cordato Pro' : 'Free Plan';
  const tierPrice = tier === 'premium' ? '$19.99/month' : tier === 'pro' ? '$9.99/month' : 'Free';

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScreenHeader title="Account Settings" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Subscription */}
        <Text style={s.sectionLabel}>SUBSCRIPTION</Text>
        <Card style={{ marginBottom: Spacing['5'] }}>
          <View style={s.subRow}>
            <View>
              <Text style={s.subTier}>{tierLabel}</Text>
              <Text style={s.subPrice}>{tierPrice}</Text>
            </View>
            {tier !== 'free' && (
              <TouchableOpacity onPress={() => Linking.openURL(STRIPE.portal)} style={s.manageBtn}>
                <Text style={s.manageBtnText}>Manage</Text>
              </TouchableOpacity>
            )}
          </View>
          {tier === 'free' && (
            <>
              <Divider style={{ marginVertical: Spacing['4'] }} />
              <Text style={s.upgradeTitle}>Upgrade to unlock full features</Text>
              <View style={s.plansRow}>
                <TouchableOpacity onPress={() => Linking.openURL(STRIPE.pro_monthly)} style={[s.planCard, { borderColor: Colors.accent }]}>
                  <Text style={s.planName}>Pro</Text>
                  <Text style={s.planPrice}>$9.99/mo</Text>
                  <Text style={s.planFeature}>Category budget limits</Text>
                  <Text style={s.planFeature}>Advanced analytics</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => Linking.openURL(STRIPE.premium_monthly)} style={[s.planCard, { borderColor: Colors.warning }]}>
                  <Text style={[s.planName, { color: Colors.warning }]}>Premium</Text>
                  <Text style={s.planPrice}>$19.99/mo</Text>
                  <Text style={s.planFeature}>All Pro features</Text>
                  <Text style={s.planFeature}>Wedding, dividends, tax</Text>
                </TouchableOpacity>
              </View>
              <View style={s.annualRow}>
                <TouchableOpacity onPress={() => Linking.openURL(STRIPE.pro_annual)} style={s.annualBtn}>
                  <Text style={s.annualBtnText}>Pro Annual</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => Linking.openURL(STRIPE.premium_annual)} style={[s.annualBtn, { borderColor: Colors.warning }]}>
                  <Text style={[s.annualBtnText, { color: Colors.warning }]}>Premium Annual</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </Card>

        {/* Monthly Budget */}
        <Text style={s.sectionLabel}>MONTHLY BUDGET</Text>
        <Card style={{ marginBottom: Spacing['5'] }}>
          <Text style={s.fieldLabel}>BUDGET AMOUNT ($)</Text>
          <View style={s.budgetRow}>
            <TextInput
              style={[s.input, { flex:1 }]}
              value={budgetInput}
              onChangeText={setBudgetInput}
              keyboardType="decimal-pad"
              placeholder="e.g. 5000"
              placeholderTextColor={Colors.textMuted}
            />
            <TouchableOpacity onPress={saveBudget} style={s.updateBtn}>
              <Text style={s.updateBtnText}>{saving ? 'Saving...' : 'Update'}</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Expense Categories */}
        <Text style={s.sectionLabel}>EXPENSE CATEGORIES</Text>
        <Card style={{ marginBottom: Spacing['5'] }}>
          <View style={s.catGrid}>
            {categories.map(cat => (
              <TouchableOpacity key={cat} onPress={() => handleRemoveCategory(cat)} style={[s.catChip, DEFAULT_CATS.includes(cat) && s.catChipDefault]}>
                <Text style={s.catChipText}>{cat}</Text>
                {!DEFAULT_CATS.includes(cat) && <Ionicons name="close" size={12} color={Colors.textMuted} style={{ marginLeft:4 }} />}
              </TouchableOpacity>
            ))}
          </View>
          <View style={s.addCatRow}>
            <TextInput
              style={[s.input, { flex:1 }]}
              value={newCat}
              onChangeText={setNewCat}
              placeholder="New category name"
              placeholderTextColor={Colors.textMuted}
              onSubmitEditing={handleAddCategory}
            />
            <TouchableOpacity onPress={handleAddCategory} style={s.addCatBtn}>
              <Text style={s.addCatBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Account */}
        <Text style={s.sectionLabel}>ACCOUNT</Text>
        <Card style={{ padding:0, overflow:'hidden', marginBottom: Spacing['5'] }}>
          <View style={s.acctRow}>
            <View style={s.acctIcon}><Ionicons name="person-outline" size={18} color={Colors.textSecondary} /></View>
            <View style={{ flex:1 }}>
              <Text style={s.acctLabel}>Name</Text>
              <Text style={s.acctVal}>{user?.fullName || user?.firstName || 'Not set'}</Text>
            </View>
          </View>
          <Divider />
          <View style={s.acctRow}>
            <View style={s.acctIcon}><Ionicons name="mail-outline" size={18} color={Colors.textSecondary} /></View>
            <View style={{ flex:1 }}>
              <Text style={s.acctLabel}>Email</Text>
              <Text style={s.acctVal}>{user?.primaryEmailAddress?.emailAddress || 'Not set'}</Text>
            </View>
          </View>
          <Divider />
          <TouchableOpacity style={s.acctRow} onPress={() => Linking.openURL('mailto:Support@cordatoandcompany.com')}>
            <View style={s.acctIcon}><Ionicons name="help-circle-outline" size={18} color={Colors.textSecondary} /></View>
            <Text style={[s.acctLabel, { flex:1 }]}>Support</Text>
            <Text style={s.acctVal}>Support@cordatoandcompany.com</Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Sign Out */}
        <TouchableOpacity onPress={handleSignOut} style={s.signOutBtn}>
          <Ionicons name="log-out-outline" size={18} color={Colors.negative} />
          <Text style={s.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex:1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing['4'] },
  sectionLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.6, marginBottom: Spacing['2'] },
  subRow: { flexDirection:'row', alignItems:'center', justifyContent:'space-between' },
  subTier: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary },
  subPrice: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop:2 },
  manageBtn: { borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing['4'], paddingVertical:8 },
  manageBtnText: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textSecondary },
  upgradeTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary, marginBottom: Spacing['3'] },
  plansRow: { flexDirection:'row', gap: Spacing['3'], marginBottom: Spacing['3'] },
  planCard: { flex:1, borderWidth:1.5, borderRadius: Radius.lg, padding: Spacing['4'], gap:4 },
  planName: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.accent },
  planPrice: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textPrimary },
  planFeature: { fontSize: Typography.xs, color: Colors.textSecondary },
  annualRow: { flexDirection:'row', gap: Spacing['3'] },
  annualBtn: { flex:1, borderWidth:1, borderColor: Colors.accent, borderRadius: Radius.md, paddingVertical:8, alignItems:'center' },
  annualBtnText: { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.accent },
  fieldLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.5, marginBottom:6 },
  budgetRow: { flexDirection:'row', gap: Spacing['3'], alignItems:'center' },
  input: { backgroundColor: Colors.bgInput, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['3'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  updateBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'], borderRadius: Radius.md },
  updateBtnText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color:'#fff' },
  catGrid: { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom: Spacing['4'] },
  catChip: { paddingHorizontal: Spacing['3'], paddingVertical:6, borderRadius: Radius.full, borderWidth:1, borderColor: Colors.accent, flexDirection:'row', alignItems:'center' },
  catChipDefault: { borderColor: Colors.border },
  catChipText: { fontSize: Typography.xs, fontWeight: Typography.medium, color: Colors.textSecondary },
  addCatRow: { flexDirection:'row', gap: Spacing['3'], alignItems:'center' },
  addCatBtn: { backgroundColor: Colors.bgElevated, borderWidth:1, borderColor: Colors.border, paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'], borderRadius: Radius.md },
  addCatBtnText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  acctRow: { flexDirection:'row', alignItems:'center', gap:12, padding: Spacing['4'] },
  acctIcon: { width:34, height:34, borderRadius:10, backgroundColor: Colors.bgElevated, alignItems:'center', justifyContent:'center' },
  acctLabel: { fontSize: Typography.xs, color: Colors.textMuted },
  acctVal: { fontSize: Typography.sm, fontWeight: Typography.medium, color: Colors.textPrimary, marginTop:1 },
  signOutBtn: { flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, padding: Spacing['4'], borderWidth:1, borderColor: Colors.negativeLight, borderRadius: Radius.lg },
  signOutText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.negative },
});
