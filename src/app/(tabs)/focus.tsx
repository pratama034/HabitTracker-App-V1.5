import { useRouter } from 'expo-router';
import {
  ArrowUpRight,
  CheckCircle2,
  Footprints,
  Play,
  RefreshCw,
  Timer,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  MinimalLoadingState,
  NetworkErrorBanner,
} from '../../components/NetworkStateBanner';
import { externalStyles } from '../../constants/styles';
import { colors, fonts, radius, spacing, tabularNums } from '../../constants/theme';
import { getDailyMotivation } from '../../services/motivationService';
import { useHabits } from '../../store/HabitContext';
import { DailyQuote } from '../../types/api';
import { HabitLog } from '../../types/habit';

type SessionFilter = 'all' | 'timer' | 'cardio';

export default function FocusHubScreen() {
  const router = useRouter();
  const {
    isLoading,
    isRefreshing,
    errorMessage,
    refreshData,
    todayLogs,
    stats,
    getPointTitle,
  } = useHabits();

  const [filter, setFilter] = useState<SessionFilter>('all');

  // State asinkron External API — Modul 3 (Fokus Insight Hari Ini)
  const [quoteData, setQuoteData] = useState<DailyQuote | null>(null);
  const [isQuoteLoading, setIsQuoteLoading] = useState<boolean>(true);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const loadDailyQuote = async () => {
    setIsQuoteLoading(true);
    setQuoteError(null);

    const response = await getDailyMotivation();

    if (response.success) {
      setQuoteData(response.data);
    } else {
      setQuoteError(response.message);
    }
    setIsQuoteLoading(false);
  };

  useEffect(() => {
    loadDailyQuote();
  }, []);

  const sessionTasks = useMemo(() => {
    return todayLogs.filter((item) => {
      const isSessionType = item.log_type === 'timer' || item.log_type === 'cardio';
      if (!isSessionType) return false;
      if (filter === 'all') return true;
      return item.log_type === filter;
    });
  }, [todayLogs, filter]);

  const handleLaunchTask = (task: HabitLog) => {
    if (task.log_type === 'timer') {
      router.push({
        pathname: '/session/focus-timer',
        params: {
          logId: task.id,
          title: task.content,
          pointId: task.point_id,
          targetMinutes: String(task.target_value ?? 25),
        },
      });
      return;
    }

    router.push({
      pathname: '/session/cardio-tracker',
      params: {
        logId: task.id,
        title: task.content,
      },
    });
  };

  return (
    <SafeAreaView style={externalStyles.screenContainer} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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

        {/* Editorial Header */}
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Sesi Aktif</Text>
          <Text style={styles.pageSub}>
            Pilih tugas fokus atau kardio hari ini untuk langsung memulai sesi bebas distraksi.
          </Text>
        </View>

        {/* Quick Launch Pair */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push('/session/focus-timer')}
            style={({ pressed }) => [styles.quickCardDark, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Mulai Timer Fokus Pomodoro Cepat"
          >
            <View style={styles.quickTop}>
              <Timer size={19} color={colors.white} strokeWidth={1.9} />
              <ArrowUpRight size={17} color={colors.primaryMuted} strokeWidth={2} />
            </View>
            <View style={styles.quickBottom}>
              <Text style={styles.quickDarkTitle}>Fokus Cepat</Text>
              <Text style={[styles.quickDarkMeta, tabularNums]}>
                {stats.totalFocusHours} j tercatat
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/session/cardio-tracker')}
            style={({ pressed }) => [styles.quickCardLight, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Mulai Pelacak Kardio GPS Cepat"
          >
            <View style={styles.quickTop}>
              <Footprints size={19} color={colors.primary} strokeWidth={1.9} />
              <ArrowUpRight size={17} color={colors.textSecondary} strokeWidth={2} />
            </View>
            <View style={styles.quickBottom}>
              <Text style={styles.quickLightTitle}>Lari GPS</Text>
              <Text style={[styles.quickLightMeta, tabularNums]}>
                {stats.totalRunKm.toFixed(1)} km total
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Fokus Insight Hari Ini — Minimalist Editorial Card (External API Modul 3) */}
        <View style={[externalStyles.hairlineCard, styles.insightCard]}>
          <View style={styles.insightHeader}>
            <View style={styles.insightTitleRow}>
              <View style={styles.insightAccentDot} />
              <Text style={styles.insightHeading}>Fokus Insight Hari Ini</Text>
            </View>

            <Pressable
              onPress={loadDailyQuote}
              disabled={isQuoteLoading}
              accessibilityRole="button"
              accessibilityLabel="Muat ulang kutipan fokus hari ini"
              style={({ pressed }) => [
                styles.refreshIconBtn,
                { opacity: isQuoteLoading ? 0.45 : pressed ? 0.75 : 1 },
              ]}
            >
              <RefreshCw size={15} color={colors.primary} strokeWidth={2} />
            </Pressable>
          </View>

          {isQuoteLoading ? (
            <View style={styles.insightLoadingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.insightLoadingText}>Memuat kutipan fokus...</Text>
            </View>
          ) : quoteError ? (
            <View style={styles.insightErrorBox}>
              <Text style={styles.insightErrorText}>{quoteError}</Text>
              <Pressable
                onPress={loadDailyQuote}
                accessibilityRole="button"
                accessibilityLabel="Coba lagi muat kutipan"
                style={({ pressed }) => [
                  styles.retryQuoteBtn,
                  { opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.retryQuoteText}>Coba Lagi</Text>
              </Pressable>
            </View>
          ) : quoteData ? (
            <View style={styles.quoteBody}>
              <Text style={styles.quoteText}>“{quoteData.quote}”</Text>
              <Text style={styles.quoteAuthor}>— {quoteData.author}</Text>
            </View>
          ) : null}
        </View>

        {/* Section: Tugas Sesi Hari Ini */}
        <View style={styles.sectionHeader}>
          <Text style={externalStyles.sectionHeading}>Tugas Sesi Hari Ini</Text>
          <Text style={[styles.sectionCount, tabularNums]}>
            {sessionTasks.length} tugas
          </Text>
        </View>

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'timer', label: 'Fokus Belajar' },
              { id: 'cardio', label: 'Kardio GPS' },
            ] as const
          ).map((opt) => {
            const active = filter === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setFilter(opt.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.white : colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <MinimalLoadingState label="Memuat daftar sesi..." />
        ) : sessionTasks.length === 0 ? (
          <View style={[externalStyles.hairlineCard, styles.emptyBox]}>
            <Text style={styles.emptyTitle}>Belum ada tugas sesi terjadwal.</Text>
            <Text style={styles.emptySub}>
              Ketuk tombol + untuk menambah rutinitas Fokus Belajar atau Kardio, atau mulai langsung dari pintasan di atas.
            </Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {sessionTasks.map((task, idx) => {
              const isLast = idx === sessionTasks.length - 1;
              const isTimer = task.log_type === 'timer';
              return (
                <View
                  key={task.id}
                  style={[styles.taskRow, !isLast && styles.taskRowBorder]}
                >
                  <View style={styles.taskIconBox}>
                    {isTimer ? (
                      <Timer size={18} color={colors.primary} strokeWidth={1.9} />
                    ) : (
                      <Footprints size={18} color={colors.primary} strokeWidth={1.9} />
                    )}
                  </View>

                  <View style={styles.taskCopy}>
                    <View style={styles.taskTitleRow}>
                      <Text style={styles.taskTitle} numberOfLines={1}>
                        {task.content}
                      </Text>
                      {task.is_completed ? (
                        <CheckCircle2 size={14} color={colors.accent} strokeWidth={2.2} />
                      ) : null}
                    </View>
                    <Text style={[styles.taskMeta, tabularNums]} numberOfLines={1}>
                      {getPointTitle(task.point_id)} •{' '}
                      {task.metric_value ?? (isTimer ? '25 mnt' : '5.0 km')}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => handleLaunchTask(task)}
                    style={({ pressed }) => [
                      styles.startPill,
                      task.is_completed && styles.startPillSecondary,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Mulai sesi ${task.content}`}
                  >
                    <Play
                      size={12}
                      color={task.is_completed ? colors.primary : colors.white}
                      fill={task.is_completed ? colors.primary : colors.white}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.startPillText,
                        task.is_completed && styles.startPillTextSecondary,
                      ]}
                    >
                      {task.is_completed ? 'Ulangi' : 'Mulai'}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.base,
    paddingBottom: 40,
  },
  headerBlock: {
    marginBottom: spacing.screen,
    gap: 4,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  pageSub: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.base,
  },
  quickCardDark: {
    flex: 1,
    minHeight: 124,
    borderRadius: radius.bento,
    backgroundColor: colors.primary,
    padding: spacing.base,
    justifyContent: 'space-between',
  },
  quickCardLight: {
    flex: 1,
    minHeight: 124,
    borderRadius: radius.bento,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.base,
    justifyContent: 'space-between',
  },
  quickTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickBottom: {
    gap: 3,
  },
  quickDarkTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.white,
    letterSpacing: -0.2,
  },
  quickDarkMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.accent,
  },
  quickLightTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  quickLightMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  insightCard: {
    marginBottom: spacing.section,
    gap: 10,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  insightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  insightAccentDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  insightHeading: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textPrimary,
    letterSpacing: -0.1,
  },
  refreshIconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  insightLoadingText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  insightErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  insightErrorText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  retryQuoteBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryQuoteText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.primary,
  },
  quoteBody: {
    gap: 6,
  },
  quoteText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  quoteAuthor: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionCount: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.base,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  filterText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
  },
  taskList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  taskRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  taskIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.input,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskCopy: {
    flex: 1,
    gap: 3,
  },
  taskTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taskTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14.5,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  taskMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  startPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  startPillSecondary: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  startPillText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: colors.white,
  },
  startPillTextSecondary: {
    color: colors.primary,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  emptyBox: {
    padding: spacing.section,
    alignItems: 'center',
    gap: 6,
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
