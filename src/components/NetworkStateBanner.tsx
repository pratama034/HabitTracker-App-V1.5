import { RefreshCw, WifiOff } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing } from '../constants/theme';

interface ErrorBannerProps {
  message: string | null;
  onRetry: () => void;
  isRetrying?: boolean;
}

/**
 * Spanduk peringatan ringan di bagian atas layar ketika koneksi terputus
 * atau terjadi gangguan sinkronisasi Supabase, lengkap dengan tombol "Coba Lagi".
 */
export function NetworkErrorBanner({
  message,
  onRetry,
  isRetrying = false,
}: ErrorBannerProps) {
  if (!message) return null;

  return (
    <View style={styles.banner} accessibilityRole="alert">
      <View style={styles.left}>
        <WifiOff size={15} color={colors.accent} strokeWidth={2.1} />
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
      </View>

      <Pressable
        onPress={onRetry}
        disabled={isRetrying}
        accessibilityRole="button"
        accessibilityLabel="Coba lagi memuat data"
        style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
      >
        {isRetrying ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <>
            <RefreshCw size={12} color={colors.primary} strokeWidth={2.2} />
            <Text style={styles.retryText}>Coba Lagi</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

interface LoadingBlockProps {
  label?: string;
}

export function MinimalLoadingState({ label = 'Menyinkronkan rutinitas...' }: LoadingBlockProps) {
  return (
    <View style={styles.loadingWrap}>
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.accentTint,
    borderRadius: radius.input,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.base,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  message: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.primary,
  },
  pressed: {
    opacity: 0.84,
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
