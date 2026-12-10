import { StyleSheet } from 'react-native';
import { colors, fonts, radius, spacing } from './theme';

/**
 * External Styling terpusat untuk tata letak umum aplikasi HabitTracker V1.5.
 * Digunakan bersama Inline Styling untuk properti yang berubah dinamis oleh state.
 */
export const externalStyles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    paddingBottom: 40,
  },
  bentoCardBase: {
    borderRadius: radius.bento,
    padding: spacing.base,
    justifyContent: 'space-between',
  },
  sectionHeading: {
    fontFamily: fonts.bold,
    fontSize: 17,
    letterSpacing: -0.25,
    color: colors.textPrimary,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  hairlineCard: {
    borderRadius: radius.bento,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.base,
  },
  authInput: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: spacing.base,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  primaryPillButton: {
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
