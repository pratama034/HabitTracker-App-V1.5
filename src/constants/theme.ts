import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  background: '#FFFFFF',
  primary: '#122B55',
  accent: '#D97706',
  accentTint: '#FEF3C7',
  surfaceAlt: '#F1F5F9',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  white: '#FFFFFF',
  primaryMuted: 'rgba(255, 255, 255, 0.72)',
  primaryTrack: 'rgba(255, 255, 255, 0.16)',
  danger: '#DC2626',
  dangerTint: '#FEF2F2',
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  screen: 20,
  section: 24,
  large: 32,
} as const;

export const radius = {
  input: 14,
  bento: 20,
  hero: 24,
  profile: 28,
  calendarBottom: 32,
  pill: 999,
} as const;

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const typography: Record<string, TextStyle> = {
  displayMetric: {
    fontFamily: fonts.bold,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  heroTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  sectionHeading: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  cardTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.15,
    color: colors.textPrimary,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
};

/**
 * Selective Floating Elevation — hanya dipakai untuk FAB, primary pill CTA,
 * dan tombol aksi sesi aktif (bukan kartu biasa).
 */
export const shadows: Record<'primaryButton' | 'fab' | 'quickAction', ViewStyle> = {
  primaryButton: Platform.select({
    ios: {
      shadowColor: '#122B55',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.22,
      shadowRadius: 16,
    },
    android: {
      elevation: 5,
    },
    default: {
      shadowColor: '#122B55',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 14,
    },
  }) as ViewStyle,
  fab: Platform.select({
    ios: {
      shadowColor: '#D97706',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.32,
      shadowRadius: 14,
    },
    android: {
      elevation: 7,
    },
    default: {
      shadowColor: '#D97706',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 14,
    },
  }) as ViewStyle,
  quickAction: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.1,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
    },
  }) as ViewStyle,
};
