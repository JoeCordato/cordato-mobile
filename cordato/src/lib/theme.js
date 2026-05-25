// ─────────────────────────────────────────────
// Cordato & Company — Design System
// Monarch Money-inspired: premium, minimal, dense
// ─────────────────────────────────────────────

export const Colors = {
  // Core backgrounds
  bg:           '#0A1628',   // Deep navy — main background
  bgCard:       '#111E35',   // Card surface
  bgElevated:   '#162240',   // Elevated card / modal
  bgInput:      '#1A2744',   // Input fields
  bgMuted:      '#0D1B30',   // Subtle sections

  // Borders
  border:       '#1E2E4A',
  borderLight:  '#243454',

  // Text
  textPrimary:  '#FFFFFF',
  textSecondary:'#8A9BB8',
  textMuted:    '#4A5E7A',
  textInverse:  '#0A1628',

  // Brand / Accent
  accent:       '#4B7BF5',   // Blue — primary actions
  accentLight:  '#6B96FF',
  accentGlow:   'rgba(75,123,245,0.15)',

  // Semantic
  positive:     '#22C55E',   // Green — income / gain
  positiveLight:'rgba(34,197,94,0.12)',
  negative:     '#EF4444',   // Red — expense / loss
  negativeLight:'rgba(239,68,68,0.12)',
  warning:      '#F59E0B',
  warningLight: 'rgba(245,158,11,0.12)',
  purple:       '#8B5CF6',
  purpleLight:  'rgba(139,92,246,0.12)',
  teal:         '#14B8A6',
  tealLight:    'rgba(20,184,166,0.12)',

  // Category colors
  categories: {
    housing:      '#4B7BF5',
    food:         '#F59E0B',
    transport:    '#14B8A6',
    shopping:     '#8B5CF6',
    health:       '#EF4444',
    entertainment:'#EC4899',
    utilities:    '#22C55E',
    savings:      '#06B6D4',
    income:       '#22C55E',
    other:        '#6B7280',
  },
};

export const Typography = {
  // Font sizes
  xs:   11,
  sm:   13,
  base: 15,
  md:   17,
  lg:   20,
  xl:   24,
  '2xl':28,
  '3xl':34,
  '4xl':42,

  // Font weights (string for RN)
  light:    '300',
  regular:  '400',
  medium:   '500',
  semibold: '600',
  bold:     '700',
  black:    '900',

  // Line heights
  tight:  1.2,
  normal: 1.5,
  loose:  1.8,
};

export const Spacing = {
  '0':   0,
  '1':   4,
  '2':   8,
  '3':   12,
  '4':   16,
  '5':   20,
  '6':   24,
  '8':   32,
  '10':  40,
  '12':  48,
  '16':  64,
};

export const Radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  '2xl':24,
  full: 999,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  accent: {
    shadowColor: '#4B7BF5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
};

export default { Colors, Typography, Spacing, Radius, Shadow };
