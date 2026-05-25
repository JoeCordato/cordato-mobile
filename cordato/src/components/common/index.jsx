import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../lib/theme';
import { useAppStore } from '../../store/appStore';

// ─── Card ────────────────────────────────────────────────────────────────────
export function Card({ children, style, onPress }) {
  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.82} style={[styles.card, style]}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

// ─── SectionHeader ───────────────────────────────────────────────────────────
export function SectionHeader({ title, action, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.sectionAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── AmountText ──────────────────────────────────────────────────────────────
export function AmountText({ amount, style, positive, size = 'base', prefix = '$', showSign = false }) {
  const hideAmounts = useAppStore((s) => s.hideAmounts);
  const isPositive  = positive ?? (amount >= 0);
  const color       = isPositive ? Colors.positive : Colors.negative;
  const sign        = showSign ? (isPositive ? '+' : '-') : '';

  const display = hideAmounts
    ? '------'
    : `${sign}${prefix}${Math.abs(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

  const sizeMap = {
    xs: Typography.xs, sm: Typography.sm, base: Typography.base,
    md: Typography.md, lg: Typography.lg, xl: Typography.xl,
    '2xl': Typography['2xl'], '3xl': Typography['3xl'], '4xl': Typography['4xl'],
  };

  return (
    <Text style={[{ fontSize: sizeMap[size] || Typography.base, fontWeight: Typography.semibold, color }, style]}>
      {display}
    </Text>
  );
}

// ─── Badge ───────────────────────────────────────────────────────────────────
export function Badge({ label, color, bgColor, size = 'sm' }) {
  return (
    <View style={[styles.badge, { backgroundColor: bgColor || Colors.bgElevated }]}>
      <Text style={[styles.badgeText, {
        color: color || Colors.textSecondary,
        fontSize: size === 'xs' ? 10 : Typography.xs,
      }]}>
        {label}
      </Text>
    </View>
  );
}

// ─── StatusBadge ─────────────────────────────────────────────────────────────
export function StatusBadge({ label, type = 'neutral' }) {
  const colors = {
    success:  { bg: Colors.positiveLight, text: Colors.positive },
    danger:   { bg: Colors.negativeLight, text: Colors.negative },
    warning:  { bg: Colors.warningLight,  text: Colors.warning  },
    info:     { bg: Colors.accentGlow,    text: Colors.accent    },
    neutral:  { bg: Colors.bgElevated,    text: Colors.textSecondary },
  };
  const c = colors[type] || colors.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.text, fontSize: 11 }]}>{label}</Text>
    </View>
  );
}

// ─── ChangeIndicator ─────────────────────────────────────────────────────────
export function ChangeIndicator({ value, suffix = '%', compact = false }) {
  const isPositive = value >= 0;
  const color      = isPositive ? Colors.positive : Colors.negative;
  const iconName   = isPositive ? 'arrow-up' : 'arrow-down';
  return (
    <View style={[styles.changeRow, {
      backgroundColor: isPositive ? Colors.positiveLight : Colors.negativeLight,
    }]}>
      <Ionicons name={iconName} size={10} color={color} />
      <Text style={[styles.changeText, { color }]}>
        {compact ? '' : isPositive ? '+' : ''}{Math.abs(value).toFixed(2)}{suffix}
      </Text>
    </View>
  );
}

// ─── PrimaryButton ───────────────────────────────────────────────────────────
export function PrimaryButton({ label, onPress, loading, style, variant = 'accent' }) {
  const gradients = {
    accent:    ['#4B7BF5', '#2957D8'],
    success:   ['#22C55E', '#16A34A'],
    danger:    ['#EF4444', '#DC2626'],
    dark:      ['#162240', '#0F1D38'],
  };
  const colors = gradients[variant] || gradients.accent;
  return (
    <TouchableOpacity onPress={onPress} disabled={loading} activeOpacity={0.85} style={[styles.primaryBtn, style]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryBtnGradient}>
        {loading
          ? <ActivityIndicator color="#fff" size="small" />
          : <Text style={styles.primaryBtnLabel}>{label}</Text>
        }
      </LinearGradient>
    </TouchableOpacity>
  );
}

// ─── OutlineButton ────────────────────────────────────────────────────────────
export function OutlineButton({ label, onPress, style, color }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}
      style={[styles.outlineBtn, { borderColor: color || Colors.border }, style]}>
      <Text style={[styles.outlineBtnText, { color: color || Colors.textSecondary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
export function Skeleton({ width, height, radius = Radius.md, style }) {
  return (
    <View style={[{
      width: width || '100%', height: height || 16,
      borderRadius: radius, backgroundColor: Colors.bgElevated, opacity: 0.7,
    }, style]} />
  );
}

// ─── Divider ─────────────────────────────────────────────────────────────────
export function Divider({ style }) {
  return <View style={[styles.divider, style]} />;
}

// ─── StatBox ─────────────────────────────────────────────────────────────────
export function StatBox({ label, value, color, sub }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      {sub && <Text style={styles.statSub}>{sub}</Text>}
    </View>
  );
}

// ─── ProgressBar ─────────────────────────────────────────────────────────────
export function ProgressBar({ progress, color, height = 6, bgColor, style }) {
  const pct = Math.min(Math.max(progress || 0, 0), 1);
  return (
    <View style={[styles.progressTrack, { height, backgroundColor: bgColor || Colors.bgElevated }, style]}>
      <View style={{
        width: `${pct * 100}%`, height,
        borderRadius: height, backgroundColor: color || Colors.accent,
      }} />
    </View>
  );
}

// ─── IconBox ─────────────────────────────────────────────────────────────────
export function IconBox({ name, color, size = 42, iconSize = 20, radius = 12 }) {
  return (
    <View style={{
      width: size, height: size, borderRadius: radius,
      backgroundColor: `${color}18`,
      alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
      <Ionicons name={name} size={iconSize} color={color} />
    </View>
  );
}

// ─── EmptyState ──────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, subtitle, action, onAction }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon || 'document-outline'} size={32} color={Colors.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle && <Text style={styles.emptySub}>{subtitle}</Text>}
      {action && onAction && (
        <TouchableOpacity onPress={onAction} style={styles.emptyAction}>
          <Text style={styles.emptyActionText}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── ScreenHeader ─────────────────────────────────────────────────────────────
export function ScreenHeader({ title, subtitle, action, onAction, onBack }) {
  return (
    <View style={styles.screenHeader}>
      <View style={styles.screenHeaderLeft}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
        )}
        <View>
          <Text style={styles.screenHeaderTitle}>{title}</Text>
          {subtitle && <Text style={styles.screenHeaderSub}>{subtitle}</Text>}
        </View>
      </View>
      {action && onAction && (
        <TouchableOpacity onPress={onAction} style={styles.headerActionBtn}>
          <Text style={styles.headerActionText}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── FormField ───────────────────────────────────────────────────────────────

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius:    Radius.lg,
    padding:         Spacing['5'],
    borderWidth:     1,
    borderColor:     Colors.border,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: Spacing['3'],
  },
  sectionTitle:  { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  sectionAction: { fontSize: Typography.sm, color: Colors.accent, fontWeight: Typography.medium },
  badge: {
    paddingHorizontal: Spacing['2'], paddingVertical: 3, borderRadius: Radius.full,
  },
  badgeText: { fontWeight: Typography.semibold },
  changeRow: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: Spacing['2'], paddingVertical: 3, borderRadius: Radius.full,
  },
  changeText:    { fontSize: Typography.xs, fontWeight: Typography.semibold },
  primaryBtn:    { borderRadius: Radius.md, overflow: 'hidden' },
  primaryBtnGradient: {
    paddingVertical: Spacing['4'], alignItems: 'center', justifyContent: 'center',
  },
  primaryBtnLabel: { fontSize: Typography.base, fontWeight: Typography.semibold, color: '#fff', letterSpacing: 0.2 },
  outlineBtn: {
    paddingVertical: Spacing['3'], paddingHorizontal: Spacing['5'],
    borderRadius: Radius.md, borderWidth: 1, alignItems: 'center',
  },
  outlineBtnText: { fontSize: Typography.base, fontWeight: Typography.medium },
  divider:       { height: 1, backgroundColor: Colors.border },
  progressTrack: { borderRadius: Radius.full, overflow: 'hidden' },
  statBox: {
    flex: 1, backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    padding: Spacing['4'], borderWidth: 1, borderColor: Colors.border,
  },
  statLabel: { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.4 },
  statValue: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary, marginTop: 4 },
  statSub:   { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 3 },
  emptyState: { alignItems: 'center', paddingVertical: Spacing['10'], paddingHorizontal: Spacing['6'], gap: Spacing['3'] },
  emptyIcon:  { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.bgCard, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  emptyTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textSecondary, textAlign: 'center' },
  emptySub:   { fontSize: Typography.sm, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
  emptyAction:{ marginTop: Spacing['2'], backgroundColor: Colors.accent, paddingHorizontal: Spacing['5'], paddingVertical: Spacing['3'], borderRadius: Radius.md },
  emptyActionText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: '#fff' },
  screenHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'] },
  screenHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing['2'] },
  backBtn:     { padding: 2 },
  screenHeaderTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  screenHeaderSub:   { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 1 },
  headerActionBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing['4'], paddingVertical: 8, borderRadius: Radius.md },
  headerActionText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: '#fff' },
});
