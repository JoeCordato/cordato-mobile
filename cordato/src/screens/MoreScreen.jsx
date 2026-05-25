import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '@clerk/clerk-expo';
import { Colors, Typography, Spacing, Radius } from '../lib/theme';
import { useAppStore } from '../store/appStore';

const GRID_ITEMS = [
  { label: 'Bills',         title: 'Bill Tracker',        icon: 'calendar-outline',      screen: 'Bills',         color: '#F59E0B' },
  { label: 'Goals',         title: 'Savings Goals',       icon: 'flag-outline',           screen: 'Goals',         color: '#22C55E' },
  { label: 'Debt',          title: 'Debt Planner',        icon: 'trending-down-outline',  screen: 'Debt',          color: '#EF4444' },
  { label: 'Accounts',      title: 'Connected Banks',     icon: 'link-outline',           screen: 'Accounts',      color: '#4B7BF5', badge: 'Plaid' },
  { label: 'Markets',       title: 'Live Markets',        icon: 'bar-chart-outline',      screen: 'Markets',       color: '#14B8A6' },
  { label: 'Subscriptions', title: 'Subscriptions',       icon: 'repeat-outline',         screen: 'Subscriptions', color: '#8B5CF6' },
  { label: 'Insurance',     title: 'Insurance',           icon: 'shield-outline',         screen: 'Insurance',     color: '#06B6D4' },
  { label: 'Tools',         title: 'Calculators',         icon: 'calculator-outline',     screen: 'Tools',         color: '#EC4899' },
  { label: 'Dividends',     title: 'Dividend Tracker',    icon: 'cash-outline',           screen: 'Dividends',     color: '#F97316', pro: true },
  { label: 'Wedding',       title: 'Wedding Planner',     icon: 'heart-outline',          screen: 'Wedding',       color: '#EC4899', pro: true },
  { label: 'Tax Docs',      title: 'Tax Documents',       icon: 'document-text-outline',  screen: 'TaxDocs',       color: '#6B7280' },
  { label: 'Calendar',      title: 'Financial Calendar',  icon: 'calendar-number-outline',screen: 'Calendar',      color: '#4B7BF5' },
];

export default function MoreScreen() {
  const navigation = useNavigation();
  const { user } = useUser();
  const { tier, plaidAccounts } = useAppStore();

  const navigate = (screen, pro) => {
    if (pro && tier === 'free') {
      navigation.navigate('Upgrade');
      return;
    }
    navigation.navigate(screen);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>More</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.settingsBtn}>
          <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Plaid banner if no accounts connected */}
        {plaidAccounts.length === 0 && (
          <TouchableOpacity onPress={() => navigation.navigate('Accounts')} style={styles.plaidBanner}>
            <View style={styles.plaidBannerIcon}>
              <Ionicons name="link-outline" size={20} color={Colors.accent} />
            </View>
            <View style={styles.plaidBannerText}>
              <Text style={styles.plaidBannerTitle}>Connect your bank accounts</Text>
              <Text style={styles.plaidBannerSub}>Auto-sync transactions via Plaid</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* Grid */}
        <View style={styles.grid}>
          {GRID_ITEMS.map((item) => (
            <TouchableOpacity key={item.screen} onPress={() => navigate(item.screen, item.pro)} style={styles.gridCard} activeOpacity={0.8}>
              <View style={[styles.gridIcon, { backgroundColor: `${item.color}18` }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.gridLabel}>{item.label}</Text>
                <Text style={styles.gridTitle}>{item.title}</Text>
              </View>
              {item.badge && (
                <View style={styles.plaidBadge}><Text style={styles.plaidBadgeText}>Plaid</Text></View>
              )}
              {item.pro && tier === 'free' && (
                <View style={styles.proBadge}><Text style={styles.proBadgeText}>Pro</Text></View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Account section */}
        <View style={styles.accountSection}>
          <Text style={styles.accountSectionTitle}>Account</Text>
          <View style={styles.accountCard}>
            <SettingsRow icon="person-outline" label="Profile" value={user?.firstName || ''} onPress={() => navigation.navigate('Settings')} />
            <View style={styles.divider} />
            <SettingsRow icon="card-outline" label="Subscription"
              value={tier === 'premium' ? 'Premium' : tier === 'pro' ? 'Pro' : 'Free'}
              valueColor={tier !== 'free' ? Colors.warning : Colors.textMuted}
              onPress={() => navigation.navigate('Settings')} />
            <View style={styles.divider} />
            <SettingsRow icon="help-circle-outline" label="Support" value="" onPress={() => {}} />
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsRow({ icon, label, value, valueColor, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.settingsRow} activeOpacity={0.7}>
      <View style={styles.settingsIcon}><Ionicons name={icon} size={18} color={Colors.textSecondary} /></View>
      <Text style={styles.settingsLabel}>{label}</Text>
      <Text style={[styles.settingsVal, valueColor && { color: valueColor }]}>{value}</Text>
      <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'], paddingBottom: Spacing['2'] },
  headerTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  settingsBtn: { padding: 4 },
  scroll: { paddingHorizontal: Spacing['4'] },
  plaidBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing['3'], backgroundColor: Colors.accentGlow, borderRadius: Radius.lg, padding: Spacing['4'], marginBottom: Spacing['4'], borderWidth: 1, borderColor: `${Colors.accent}30` },
  plaidBannerIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: `${Colors.accent}20`, alignItems: 'center', justifyContent: 'center' },
  plaidBannerText: { flex: 1 },
  plaidBannerTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  plaidBannerSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  grid: { gap: Spacing['3'], marginBottom: Spacing['5'] },
  gridCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing['3'], backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth: 1, borderColor: Colors.border },
  gridIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  gridLabel: { fontSize: Typography.xs, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: Typography.medium },
  gridTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary, marginTop: 1 },
  plaidBadge: { backgroundColor: Colors.accentGlow, paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full },
  plaidBadgeText: { fontSize: 10, color: Colors.accent, fontWeight: Typography.bold },
  proBadge: { backgroundColor: Colors.warningLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full },
  proBadgeText: { fontSize: 10, color: Colors.warning, fontWeight: Typography.bold },
  accountSection: { marginBottom: Spacing['4'] },
  accountSectionTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing['3'] },
  accountCard: { backgroundColor: Colors.bgCard, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing['4'] },
  settingsIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: Colors.bgElevated, alignItems: 'center', justifyContent: 'center' },
  settingsLabel: { flex: 1, fontSize: Typography.base, fontWeight: Typography.medium, color: Colors.textPrimary },
  settingsVal: { fontSize: Typography.sm, color: Colors.textMuted },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: Spacing['4'] },
});
