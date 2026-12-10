import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, fonts } from '../constants/theme';

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  inverted?: boolean;
}

/**
 * Custom SVG Logo Mark:
 * Monogram huruf 'H' atletik berwarna Deep Ink Navy (#122B55)
 * dilingkari busur lintasan dinamis dengan satu titik node melingkar
 * berwarna Warm Amber (#D97706) di sudut kanan atas.
 */
export function BrandLogo({
  size = 44,
  showWordmark = false,
  inverted = false,
}: BrandLogoProps) {
  const strokeMain = inverted ? colors.white : colors.primary;
  const trackStroke = inverted ? 'rgba(255, 255, 255, 0.28)' : 'rgba(18, 43, 85, 0.16)';

  return (
    <View style={styles.container} accessibilityRole="image" accessibilityLabel="Logo HabitTracker">
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        {/* Lintasan halus latar belakang */}
        <Circle
          cx="24"
          cy="24"
          r="20.5"
          stroke={trackStroke}
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />

        {/* Busur lintasan dinamis utama mengelilingi monogram 'H' */}
        <Path
          d="M 30.8 5.2 A 20.5 20.5 0 1 0 43.2 17.4"
          stroke={strokeMain}
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Monogram 'H' atletik geometris dengan palang diagonal halus */}
        <Path
          d="M 16.5 14.5 V 33.5"
          stroke={strokeMain}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <Path
          d="M 31.5 14.5 V 33.5"
          stroke={strokeMain}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <Path
          d="M 16.5 24.8 L 31.5 22.8"
          stroke={strokeMain}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Node lintasan Warm Amber di sudut kanan atas */}
        <Circle cx="38.2" cy="10.2" r="4.2" fill={colors.accent} />
      </Svg>

      {showWordmark && (
        <View style={styles.wordmarkWrap}>
          <Text style={[styles.wordmark, inverted && styles.wordmarkInverted]}>
            HabitTracker
          </Text>
          <Text style={[styles.version, inverted && styles.versionInverted]}>V1.5</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmarkWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  wordmark: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  wordmarkInverted: {
    color: colors.white,
  },
  version: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  versionInverted: {
    color: colors.primaryMuted,
  },
});
