import * as Haptics from 'expo-haptics';
import { Check, Clock, Footprints, Plus } from 'lucide-react-native';
import React from 'react';
import {
  GestureResponderEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { externalStyles } from '../constants/styles';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../constants/theme';
import { HabitLog } from '../types/habit';
import { formatHabitStatusLabel } from '../utils/formatters';

export type BentoSurface = 'priority' | 'slate' | 'outlined';

interface HabitBentoCardProps {
  habit: HabitLog;
  pointTitle: string;
  surface: BentoSurface;
  tall?: boolean;
  onPress: () => void;
  onToggleComplete?: () => void;
  onQuickIncrement?: () => void;
}

export function HabitBentoCard({
  habit,
  pointTitle,
  surface,
  tall = false,
  onPress,
  onToggleComplete,
  onQuickIncrement,
}: HabitBentoCardProps) {
  const isPriority = surface === 'priority';
  const hasQuantitativeStep = Boolean(habit.step_increment && habit.target_value);
  const progressRatio = habit.is_completed
    ? 1
    : habit.target_value && habit.target_value > 0
      ? Math.min(1, habit.current_value / habit.target_value)
      : 0;
  const progressPercent = Math.round(progressRatio * 100);

  const handleQuickIncrement = (e: GestureResponderEvent) => {
    e.stopPropagation();
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onQuickIncrement?.();
  };

  const handleToggleCheckbox = (e: GestureResponderEvent) => {
    e.stopPropagation();
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onToggleComplete?.();
  };

  const handleCardPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    onPress();
  };

  const primaryTextColor = isPriority ? colors.white : colors.textPrimary;
  const secondaryTextColor = isPriority ? colors.primaryMuted : colors.textSecondary;
  const statusLabel = formatHabitStatusLabel(habit);

  return (
    <Pressable
      onPress={handleCardPress}
      accessibilityRole="button"
      accessibilityLabel={`${habit.content}, status ${statusLabel}, progres ${progressPercent} persen`}
      style={({ pressed }) => [
        externalStyles.bentoCardBase,
        surface === 'priority' && styles.cardPriority,
        surface === 'slate' && styles.cardSlate,
        surface === 'outlined' && styles.cardOutlined,
        tall ? styles.cardTall : styles.cardCompact,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Top metadata row */}
      <View style={styles.topRow}>
        <Text
          style={[styles.metaText, tabularNums, { color: secondaryTextColor }]}
          numberOfLines={1}
        >
          {habit.time_slot || pointTitle}
        </Text>

        {habit.log_type === 'check' && !hasQuantitativeStep ? (
          <Pressable
            onPress={handleToggleCheckbox}
            hitSlop={10}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: habit.is_completed }}
            accessibilityLabel={`Tandai ${habit.content} selesai`}
            style={[
              styles.checkCircle,
              habit.is_completed
                ? isPriority
                  ? styles.checkCirclePriorityDone
                  : styles.checkCircleDone
                : isPriority
                  ? styles.checkCirclePriorityIdle
                  : styles.checkCircleIdle,
            ]}
          >
            {habit.is_completed ? (
              <Check
                size={12}
                color={isPriority ? colors.primary : colors.white}
                strokeWidth={2.6}
              />
            ) : null}
          </Pressable>
        ) : habit.log_type === 'timer' ? (
          <Clock
            size={15}
            color={isPriority ? colors.primaryMuted : colors.textSecondary}
            strokeWidth={1.9}
          />
        ) : habit.log_type === 'cardio' ? (
          <Footprints
            size={15}
            color={isPriority ? colors.primaryMuted : colors.textSecondary}
            strokeWidth={1.9}
          />
        ) : null}
      </View>

      {/* Title & Point subtitle */}
      <View style={styles.titleBlock}>
        <Text style={[styles.title, { color: primaryTextColor }]} numberOfLines={2}>
          {habit.content}
        </Text>
        <Text style={[styles.pointLabel, { color: secondaryTextColor }]} numberOfLines={1}>
          {pointTitle}
        </Text>
      </View>

      {/* Optional compact vector route for cardio habits */}
      {habit.log_type === 'cardio' && tall ? (
        <View style={styles.routeWrap}>
          <Svg width="100%" height={30} viewBox="0 0 120 30" fill="none">
            <Path
              d="M 6 24 C 22 24, 24 9, 42 11 C 56 13, 62 24, 80 19 C 94 15, 100 6, 114 8"
              stroke={isPriority ? colors.white : colors.primary}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <Circle cx="6" cy="24" r="2.8" fill={isPriority ? colors.white : colors.primary} />
            <Circle cx="114" cy="8" r="3.4" fill={colors.accent} />
          </Svg>
        </View>
      ) : null}

      {/* Metric + Progress bar + Quick Increment */}
      <View style={styles.bottomBlock}>
        {habit.target_value && habit.unit_label ? (
          <View style={styles.metricRow}>
            <Text style={[styles.metricValue, tabularNums, { color: primaryTextColor }]}>
              {habit.current_value}
              <Text style={[styles.metricUnit, { color: secondaryTextColor }]}>
                {' '}
                / {habit.target_value} {habit.unit_label}
              </Text>
            </Text>
            <Text style={[styles.percentBadge, tabularNums, { color: secondaryTextColor }]}>
              {progressPercent}%
            </Text>
          </View>
        ) : (
          <Text style={[styles.statusLine, { color: secondaryTextColor }]}>
            {habit.is_completed ? `${statusLabel} hari ini` : `${statusLabel} • Ketuk tandai`}
          </Text>
        )}

        {/* Progress Track */}
        {(habit.target_value && habit.unit_label) || isPriority ? (
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: isPriority ? colors.primaryTrack : colors.border },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progressPercent}%`,
                  backgroundColor: isPriority
                    ? colors.accent
                    : habit.is_completed
                      ? colors.accent
                      : colors.primary,
                },
              ]}
            />
          </View>
        ) : null}

        {/* Quick-Increment Mini Capsule Button (only for quantitative habits) */}
        {hasQuantitativeStep && !habit.is_completed ? (
          <View style={styles.quickActionRow}>
            <Pressable
              onPress={handleQuickIncrement}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Tambah ${habit.step_increment} ${habit.unit_label ?? ''}`}
              style={({ pressed }) => [
                styles.quickIncPill,
                isPriority ? styles.quickIncPillPriority : styles.quickIncPillLight,
                shadows.quickAction,
                pressed && styles.quickIncPressed,
              ]}
            >
              <Plus
                size={12}
                color={isPriority ? colors.primary : colors.white}
                strokeWidth={2.5}
              />
              <Text
                style={[
                  styles.quickIncText,
                  tabularNums,
                  { color: isPriority ? colors.primary : colors.white },
                ]}
              >
                {habit.step_increment}
                {habit.unit_label}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.bento,
    padding: spacing.base,
    justifyContent: 'space-between',
  },
  cardCompact: {
    minHeight: 136,
  },
  cardTall: {
    minHeight: 192,
  },
  cardPriority: {
    backgroundColor: colors.primary,
  },
  cardSlate: {
    backgroundColor: colors.surfaceAlt,
  },
  cardOutlined: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    flex: 1,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: {
    backgroundColor: colors.primary,
  },
  checkCirclePriorityDone: {
    backgroundColor: colors.white,
  },
  checkCircleIdle: {
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  checkCirclePriorityIdle: {
    borderWidth: 1.5,
    borderColor: colors.primaryTrack,
  },
  titleBlock: {
    marginTop: spacing.md,
    gap: 3,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  pointLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
  },
  routeWrap: {
    marginVertical: spacing.sm,
  },
  bottomBlock: {
    marginTop: spacing.md,
    gap: 8,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricValue: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
  },
  metricUnit: {
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  percentBadge: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  statusLine: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  progressTrack: {
    height: 5,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  quickIncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 34,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  quickIncPillLight: {
    backgroundColor: colors.primary,
  },
  quickIncPillPriority: {
    backgroundColor: colors.white,
  },
  quickIncPressed: {
    transform: [{ scale: 0.94 }],
  },
  quickIncText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
});
