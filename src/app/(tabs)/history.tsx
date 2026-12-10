import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import {
  MinimalLoadingState,
  NetworkErrorBanner,
} from '../../components/NetworkStateBanner';
import { colors, fonts, radius, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
import { addDays, buildWeekDays, getMondayOfWeek } from '../../utils/date';
import { formatPacePerKm } from '../../utils/geo';

function extractStartHour(timeSlot: string): string {
  const match = timeSlot.match(/\d{2}:\d{2}/);
  return match ? match[0] : '09:00';
}

export default function HistoryScreen() {
  const router = useRouter();
  const {
    todayDate,
    isLoading,
    isRefreshing,
    errorMessage,
    refreshData,
    points,
    logs,
    toggleLogCompleted,
    getPointTitle,
  } = useHabits();

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [selectedPointId, setSelectedPointId] = useState<string>('all');

  const currentMonday = useMemo(() => getMondayOfWeek(new Date()), []);

  const activeWeek = useMemo(() => {
    const monday = addDays(currentMonday, weekOffset * 7);
    return buildWeekDays(monday);
  }, [currentMonday, weekOffset]);

  const prevWeekBounds = useMemo(() => {
    const prevMonday = addDays(currentMonday, (weekOffset - 1) * 7);
    return buildWeekDays(prevMonday);
  }, [currentMonday, weekOffset]);

  const datesWithLogs = useMemo(() => {
    return new Set(logs.map((l) => l.log_date));
  }, [logs]);

  const selectedDayInfo = useMemo(() => {
    return activeWeek.days.find((d) => d.date === selectedDate) ?? activeWeek.days[0];
  }, [selectedDate, activeWeek]);

  const handleShiftWeek = (delta: -1 | 1) => {
    const nextOffset = weekOffset + delta;
    setWeekOffset(nextOffset);
    const nextWeek = buildWeekDays(addDays(currentMonday, nextOffset * 7));
    setSelectedDate(nextWeek.days[0].date);
  };

  // Filtered & chronologically sorted logs for Vertical Hourly Timeline
  const timelineLogs = useMemo(() => {
    return logs
      .filter((item) => {
        const matchDate = item.log_date === selectedDate;
        const matchPoint = selectedPointId === 'all' || item.point_id === selectedPointId;
        return matchDate && matchPoint;
      })
      .sort((a, b) => extractStartHour(a.time_slot).localeCompare(extractStartHour(b.time_slot)));
  }, [logs, selectedDate, selectedPointId]);

  // Dynamic Weekly Performance Comparison Card (PRD F7 — computed via useMemo from real Supabase logs)
  const weeklyComparison = useMemo(() => {
    if (selectedPointId === 'all') return null;

    const pointTitle = getPointTitle(selectedPointId);
    const pointLogs = logs.filter((l) => l.point_id === selectedPointId);

    const thisWeekLogs = pointLogs.filter(
      (l) => l.log_date >= activeWeek.startDate && l.log_date <= activeWeek.endDate
    );
    const prevWeekLogs = pointLogs.filter(
      (l) => l.log_date >= prevWeekBounds.startDate && l.log_date <= prevWeekBounds.endDate
    );

    const hasCardio = pointLogs.some((l) => l.log_type === 'cardio');
    if (hasCardio) {
      const thisKm = thisWeekLogs
        .filter((l) => l.log_type === 'cardio')
        .reduce((acc, l) => acc + (l.current_value || 0), 0);
      const thisSec = thisWeekLogs
        .filter((l) => l.log_type === 'cardio')
        .reduce((acc, l) => acc + (l.duration_seconds || 0), 0);

      const prevKm = prevWeekLogs
        .filter((l) => l.log_type === 'cardio')
        .reduce((acc, l) => acc + (l.current_value || 0), 0);

      const diffKm = Number((thisKm - prevKm).toFixed(1));
      const sign = diffKm >= 0 ? '+' : '';
      const avgPace = formatPacePerKm(thisSec, thisKm);

      return {
        pointTitle,
        categoryLabel: 'Performa Kardio Mingguan',
        primaryMetric: `${thisKm.toFixed(1)} km`,
        primarySuffix: 'minggu ini',
        deltaText: `${sign}${diffKm.toFixed(1)} km vs minggu lalu`,
        secondaryMetric: `Rata-rata pace ${avgPace}`,
        isPositive: diffKm >= 0,
      };
    }

    const thisFocusSec = thisWeekLogs
      .filter((l) => l.log_type === 'timer')
      .reduce((acc, l) => acc + (l.duration_seconds || 0), 0);
    const prevFocusSec = prevWeekLogs
      .filter((l) => l.log_type === 'timer')
      .reduce((acc, l) => acc + (l.duration_seconds || 0), 0);

    const thisDone = thisWeekLogs.filter((l) => l.is_completed).length;
    const thisRate =
      thisWeekLogs.length > 0 ? Math.round((thisDone / thisWeekLogs.length) * 100) : 0;

    if (thisFocusSec > 0 || prevFocusSec > 0) {
      const thisHours = Number((thisFocusSec / 3600).toFixed(1));
      const prevHours = Number((prevFocusSec / 3600).toFixed(1));
      const diffHours = Number((thisHours - prevHours).toFixed(1));
      const sign = diffHours >= 0 ? '+' : '';

      return {
        pointTitle,
        categoryLabel: 'Performa Fokus Belajar Mingguan',
        primaryMetric: `${thisHours.toFixed(1)} jam`,
        primarySuffix: 'minggu ini',
        deltaText: `${sign}${diffHours.toFixed(1)} jam vs minggu lalu`,
        secondaryMetric: `Tingkat tuntas ${thisRate}% (${thisDone}/${thisWeekLogs.length} sesi)`,
        isPositive: diffHours >= 0,
      };
    }

    const prevDone = prevWeekLogs.filter((l) => l.is_completed).length;
    const diffDone = thisDone - prevDone;
    const sign = diffDone >= 0 ? '+' : '';

    return {
      pointTitle,
      categoryLabel: 'Konsistensi Rutinitas Mingguan',
      primaryMetric: `${thisRate}%`,
      primarySuffix: 'tuntas minggu ini',
      deltaText: `${sign}${diffDone} aktivitas vs minggu lalu`,
      secondaryMetric: `${thisDone} dari ${thisWeekLogs.length} catatan selesai`,
      isPositive: diffDone >= 0,
    };
  }, [selectedPointId, logs, activeWeek, prevWeekBounds, getPointTitle]);

  const handleToggleItem = (logId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    toggleLogCompleted(logId);
  };

  return (
    <View style={styles.screen}>
      {/* Curved Deep Ink Navy Calendar Header (radius bottom 32px) */}
      <SafeAreaView style={styles.calendarHeader} edges={['top']}>
        <Svg
          width={150}
          height={150}
          viewBox="0 0 150 150"
          style={styles.headerOrnament}
          pointerEvents="none"
        >
          <Circle
            cx="124"
            cy="124"
            r="56"
            stroke="#FFFFFF"
            strokeOpacity={0.08}
            strokeWidth={1.3}
            fill="none"
          />
          <Circle
            cx="124"
            cy="124"
            r="88"
            stroke="#FFFFFF"
            strokeOpacity={0.05}
            strokeWidth={1.3}
            fill="none"
          />
        </Svg>

        {/* Month Navigation Row */}
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => handleShiftWeek(-1)}
            style={styles.monthNavBtn}
            accessibilityRole="button"
            accessibilityLabel="Pekan sebelumnya"
          >
            <ChevronLeft size={18} color={colors.white} strokeWidth={2} />
          </Pressable>

          <View style={styles.monthCenter}>
            <Text style={[styles.monthLabel, tabularNums]}>{activeWeek.monthLabel}</Text>
            <Text style={styles.monthSub}>Riwayat &amp; Jadwal</Text>
          </View>

          <Pressable
            onPress={() => handleShiftWeek(1)}
            style={styles.monthNavBtn}
            accessibilityRole="button"
            accessibilityLabel="Pekan berikutnya"
          >
            <ChevronRight size={18} color={colors.white} strokeWidth={2} />
          </Pressable>
        </View>

        {/* Horizontal 7-Day Date Strip (Sen–Min) with Warm Amber Circle Highlight */}
        <View style={styles.dateStrip}>
          {activeWeek.days.map((day) => {
            const isSelected = day.date === selectedDate;
            const hasDot = datesWithLogs.has(day.date);
            return (
              <Pressable
                key={day.date}
                onPress={() => setSelectedDate(day.date)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={day.fullLabel}
                style={styles.dayTouch}
              >
                <Text style={[styles.dayShort, isSelected && styles.dayShortSelected]}>
                  {day.short}
                </Text>
                <View style={[styles.dayCircle, isSelected && styles.dayCircleSelected]}>
                  <Text
                    style={[
                      styles.dayNum,
                      tabularNums,
                      isSelected && styles.dayNumSelected,
                    ]}
                  >
                    {day.num}
                  </Text>
                </View>
                <View
                  style={[
                    styles.dayLogDot,
                    hasDot && !isSelected && styles.dayLogDotVisible,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        {/* Warm Amber Capsule Button "Atur Pengingat" */}
        <View style={styles.headerFooterRow}>
          <Pressable
            onPress={() => router.push('/session/reminder-settings')}
            style={({ pressed }) => [
              styles.reminderAmberPill,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Atur Pengingat Titik Rutinitas"
          >
            <Bell size={14} color={colors.white} strokeWidth={2.2} />
            <Text style={styles.reminderAmberText}>Atur Pengingat</Text>
          </Pressable>

          <Text style={[styles.headerDateChip, tabularNums]}>
            {selectedDayInfo.fullLabel}
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshData}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <NetworkErrorBanner
          message={errorMessage}
          onRetry={refreshData}
          isRetrying={isRefreshing}
        />

        {/* Filter Kapsul Titik Rutinitas */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => setSelectedPointId('all')}
            accessibilityRole="tab"
            accessibilityState={{ selected: selectedPointId === 'all' }}
            style={[
              styles.filterChip,
              selectedPointId === 'all' && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                selectedPointId === 'all' && styles.filterTextActive,
              ]}
            >
              Semua
            </Text>
          </Pressable>

          {points.map((pt) => {
            const active = selectedPointId === pt.id;
            return (
              <Pressable
                key={pt.id}
                onPress={() => setSelectedPointId(pt.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {pt.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Kartu Perbandingan Performa Mingguan (1px #E2E8F0 border) */}
        {weeklyComparison ? (
          <View style={styles.compareCard}>
            <View style={styles.compareTopRow}>
              <Text style={styles.compareKicker}>
                {weeklyComparison.categoryLabel} • {weeklyComparison.pointTitle}
              </Text>
            </View>

            <View style={styles.compareMainRow}>
              <View style={styles.comparePrimaryWrap}>
                <Text style={[styles.comparePrimaryValue, tabularNums]}>
                  {weeklyComparison.primaryMetric}
                </Text>
                <Text style={styles.comparePrimarySuffix}>
                  {weeklyComparison.primarySuffix}
                </Text>
              </View>

              <View
                style={[
                  styles.deltaBadge,
                  weeklyComparison.isPositive
                    ? styles.deltaBadgePositive
                    : styles.deltaBadgeNeutral,
                ]}
              >
                {weeklyComparison.isPositive ? (
                  <TrendingUp size={13} color={colors.accent} strokeWidth={2.2} />
                ) : (
                  <TrendingDown size={13} color={colors.textSecondary} strokeWidth={2.2} />
                )}
                <Text
                  style={[
                    styles.deltaText,
                    tabularNums,
                    !weeklyComparison.isPositive && styles.deltaTextNeutral,
                  ]}
                >
                  {weeklyComparison.deltaText}
                </Text>
              </View>
            </View>

            <Text style={[styles.compareSecondary, tabularNums]}>
              {weeklyComparison.secondaryMetric}
            </Text>
          </View>
        ) : null}

        {/* Vertical Hourly Timeline */}
        <View style={styles.timelineHeader}>
          <Text style={[styles.timelineHeading, tabularNums]}>
            Jadwal • {selectedDayInfo.fullLabel}
          </Text>
          <Text style={[styles.timelineCount, tabularNums]}>
            {timelineLogs.length} catatan
          </Text>
        </View>

        {isLoading ? (
          <MinimalLoadingState label="Memuat riwayat aktivitas..." />
        ) : timelineLogs.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Belum ada catatan pada tanggal ini.</Text>
            <Text style={styles.emptySub}>
              Pilih tanggal atau Titik Rutinitas lain, atau ketuk tombol + di tengah untuk menambah catatan baru.
            </Text>
          </View>
        ) : (
          <View style={styles.timelineContainer}>
            {timelineLogs.map((item, idx) => {
              const hourLabel = extractStartHour(item.time_slot);
              const isLast = idx === timelineLogs.length - 1;
              return (
                <View key={item.id}>
                  <Pressable
                    onPress={() => handleToggleItem(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.is_completed }}
                    style={({ pressed }) => [
                      styles.timelineRow,
                      !isLast && styles.timelineRowBorder,
                      pressed && styles.timelineRowPressed,
                    ]}
                  >
                    {/* Left Hour Marker (tabular-nums) */}
                    <View style={styles.hourCol}>
                      <Text style={[styles.hourText, tabularNums]}>{hourLabel}</Text>
                    </View>

                    {/* Right Content Column */}
                    <View style={styles.entryCol}>
                      <View style={styles.entryTopRow}>
                        <Text
                          style={[
                            styles.entryTitle,
                            item.is_completed && styles.entryTitleDone,
                          ]}
                          numberOfLines={2}
                        >
                          {item.content}
                        </Text>

                        <View
                          style={[
                            styles.checkBox,
                            item.is_completed && styles.checkBoxDone,
                          ]}
                        >
                          {item.is_completed ? (
                            <Check size={12} color={colors.white} strokeWidth={2.7} />
                          ) : null}
                        </View>
                      </View>

                      <View style={styles.entryMetaRow}>
                        <Text style={styles.entryPoint}>{getPointTitle(item.point_id)}</Text>
                        {item.metric_value ? (
                          <>
                            <Text style={styles.metaDot}>•</Text>
                            <Text style={[styles.entryMetric, tabularNums]}>
                              {item.metric_value}
                            </Text>
                          </>
                        ) : null}
                      </View>

                      {item.reflection_note ? (
                        <View style={styles.reflectionWrap}>
                          <Text style={styles.reflectionText}>
                            “{item.reflection_note}”
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  calendarHeader: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: radius.calendarBottom,
    borderBottomRightRadius: radius.calendarBottom,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.screen,
    overflow: 'hidden',
  },
  headerOrnament: {
    position: 'absolute',
    right: -12,
    bottom: -12,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.base,
  },
  monthNavBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  monthCenter: {
    alignItems: 'center',
    gap: 2,
  },
  monthLabel: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.white,
    letterSpacing: -0.2,
  },
  monthSub: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryMuted,
  },
  dateStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  dayTouch: {
    width: 44,
    alignItems: 'center',
    gap: 5,
  },
  dayShort: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryMuted,
  },
  dayShortSelected: {
    color: colors.white,
    fontFamily: fonts.semiBold,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleSelected: {
    backgroundColor: colors.accent,
  },
  dayNum: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.white,
  },
  dayNumSelected: {
    color: colors.white,
  },
  dayLogDot: {
    width: 4,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
  },
  dayLogDotVisible: {
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  headerFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reminderAmberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  reminderAmberText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: colors.white,
  },
  headerDateChip: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.primaryMuted,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  bodyContent: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.base,
    paddingBottom: 42,
  },
  filterRow: {
    gap: 8,
    paddingVertical: spacing.xs,
    marginBottom: spacing.base,
  },
  filterChip: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.white,
  },
  compareCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.bento,
    padding: spacing.base,
    marginBottom: spacing.screen,
    gap: 8,
  },
  compareTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compareKicker: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  compareMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  comparePrimaryWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  comparePrimaryValue: {
    fontFamily: fonts.bold,
    fontSize: 22,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  comparePrimarySuffix: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  deltaBadgePositive: {
    backgroundColor: colors.accentTint,
  },
  deltaBadgeNeutral: {
    backgroundColor: colors.surfaceAlt,
  },
  deltaText: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
    color: colors.textPrimary,
  },
  deltaTextNeutral: {
    color: colors.textSecondary,
  },
  compareSecondary: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  timelineHeading: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  timelineCount: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  timelineContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 15,
    gap: spacing.md,
  },
  timelineRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timelineRowPressed: {
    backgroundColor: colors.surfaceAlt,
  },
  hourCol: {
    width: 48,
    paddingTop: 2,
  },
  hourText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  entryCol: {
    flex: 1,
    gap: 5,
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  entryTitle: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  entryTitleDone: {
    color: colors.textSecondary,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkBoxDone: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  entryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  entryPoint: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  metaDot: {
    fontSize: 11,
    color: colors.border,
  },
  entryMetric: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.primary,
  },
  reflectionWrap: {
    marginTop: 4,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
  },
  reflectionText: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.bento,
    padding: spacing.section,
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  emptyTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  emptySub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
