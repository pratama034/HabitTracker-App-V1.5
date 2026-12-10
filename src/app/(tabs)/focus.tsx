import { useRouter } from 'expo-router';
import {
  ArrowUpRight,
  CheckCircle2,
  Footprints,
  Play,
  Timer,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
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
import { colors, fonts, radius, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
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

        {/* Section: Tugas Sesi Hari Ini */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tugas Sesi Hari Ini</Text>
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
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <MinimalLoadingState label="Memuat daftar sesi..." />
        ) : sessionTasks.length === 0 ? (
          <View style={styles.emptyBox}>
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
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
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
    marginBottom: spacing.section,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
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
    backgroundColor: colors.surfaceAlt,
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
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.bento,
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
