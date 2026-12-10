import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Bell,
  LayoutGrid,
  Search,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircularProgressRing } from '../../components/CircularProgressRing';
import { BentoSurface, HabitBentoCard } from '../../components/HabitBentoCard';
import {
  MinimalLoadingState,
  NetworkErrorBanner,
} from '../../components/NetworkStateBanner';
import { colors, fonts, radius, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
import { HabitLog } from '../../types/habit';
import { formatIndonesianTodayHeader } from '../../utils/date';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const {
    isLoading,
    isRefreshing,
    errorMessage,
    refreshData,
    profile,
    points,
    todayLogs,
    todayProgressPercent,
    toggleLogCompleted,
    incrementQuantitativeLog,
    getPointTitle,
  } = useHabits();

  const [searchQuery, setSearchQuery] = useState('');

  const firstName = useMemo(() => {
    return profile.full_name.trim().split(' ')[0] || 'Mahasiswa';
  }, [profile.full_name]);

  const todayHeaderLabel = useMemo(() => formatIndonesianTodayHeader(), []);

  const hasActiveReminders = useMemo(
    () => points.some((pt) => pt.reminder_enabled),
    [points]
  );

  // Filter and sort: priority habit always first, max 4 ongoing habits in Bento Grid
  const ongoingHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? todayLogs.filter(
          (log) =>
            log.content.toLowerCase().includes(q) ||
            getPointTitle(log.point_id).toLowerCase().includes(q)
        )
      : todayLogs;

    return [...filtered]
      .sort((a, b) => Number(b.is_priority) - Number(a.is_priority))
      .slice(0, 4);
  }, [todayLogs, searchQuery, getPointTitle]);

  const leftColumn = useMemo(
    () => ongoingHabits.filter((_, idx) => idx % 2 === 0),
    [ongoingHabits]
  );
  const rightColumn = useMemo(
    () => ongoingHabits.filter((_, idx) => idx % 2 === 1),
    [ongoingHabits]
  );

  const heroSubtitle = useMemo(() => {
    if (todayLogs.length === 0) {
      return 'Belum ada rutinitas terjadwal hari ini. Mulai dengan tombol +.';
    }
    if (todayProgressPercent >= 100) {
      return 'Semua target harianmu sudah tuntas hari ini.';
    }
    if (todayProgressPercent >= 70) {
      return 'Kamu sudah menyelesaikan sebagian besar target.';
    }
    return 'Satu blok waktu selesai sudah cukup untuk menjaga ritme.';
  }, [todayLogs.length, todayProgressPercent]);

  const handleHabitPress = (habit: HabitLog) => {
    if (habit.log_type === 'timer') {
      router.push({
        pathname: '/session/focus-timer',
        params: {
          logId: habit.id,
          title: habit.content,
          pointId: habit.point_id,
          targetMinutes: String(habit.target_value ?? 25),
        },
      });
      return;
    }
    if (habit.log_type === 'cardio') {
      router.push({
        pathname: '/session/cardio-tracker',
        params: {
          logId: habit.id,
          title: habit.content,
        },
      });
      return;
    }
    toggleLogCompleted(habit.id);
  };

  const getCardSurface = (
    habit: HabitLog,
    column: 'left' | 'right',
    rowIdx: number
  ): BentoSurface => {
    if (habit.is_priority) return 'priority';
    if (column === 'right' && rowIdx === 0) return 'slate';
    if (column === 'left' && rowIdx === 1) return 'outlined';
    return 'outlined';
  };

  const isCardTall = (column: 'left' | 'right', rowIdx: number): boolean => {
    if (column === 'left') return rowIdx === 0;
    return rowIdx === 0 || rowIdx === 1;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshData}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Error / Offline Banner */}
        <NetworkErrorBanner
          message={errorMessage}
          onRetry={refreshData}
          isRetrying={isRefreshing}
        />

        {/* Top Bar: Grid icon (left), "Beranda" (center), Bell icon (right) */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Buka daftar Titik Rutinitas"
          >
            <LayoutGrid size={20} color={colors.textPrimary} strokeWidth={1.85} />
          </Pressable>

          <Text style={styles.topBarTitle}>Beranda</Text>

          <Pressable
            onPress={() => router.push('/session/reminder-settings')}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Pengaturan pengingat blok waktu"
          >
            <Bell size={20} color={colors.textPrimary} strokeWidth={1.85} />
            {hasActiveReminders ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        {/* Personal Student Greeting */}
        <View style={styles.greetingBlock}>
          <View style={styles.greetingTitleRow}>
            <Text style={styles.greetingTitle}>Halo, {firstName}!</Text>
            {profile.exam_mode ? (
              <View style={styles.examBadge}>
                <Text style={styles.examBadgeText}>Mode Ujian</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.greetingSub, tabularNums]}>{todayHeaderLabel}</Text>
        </View>

        {/* Quick Search Input (Soft Slate #F1F5F9) */}
        <View style={styles.searchBar}>
          <Search size={18} color={colors.textSecondary} strokeWidth={1.85} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari kebiasaan atau titik rutinitas..."
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
            >
              <X size={16} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        {/* Hero Progress Card (Deep Ink Navy #122B55 + Warm Amber Circular Ring) */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <Text style={styles.heroKicker}>Progres rutinitas hari ini</Text>
            <Text style={styles.heroMessage}>{heroSubtitle}</Text>

            <Pressable
              onPress={() =>
                todayLogs.length === 0
                  ? router.push('/session/add-log')
                  : router.push('/(tabs)/focus')
              }
              accessibilityRole="button"
              accessibilityLabel={
                todayLogs.length === 0
                  ? 'Tambah rutinitas pertama'
                  : 'Lihat sesi fokus hari ini'
              }
              style={({ pressed }) => [
                styles.heroPillBtn,
                pressed && styles.heroPillPressed,
              ]}
            >
              <Text style={styles.heroPillText}>
                {todayLogs.length === 0 ? 'Mulai Catat' : 'Lihat Fokus'}
              </Text>
              <ArrowRight size={14} color={colors.white} strokeWidth={2.2} />
            </Pressable>
          </View>

          <View style={styles.heroRight}>
            <CircularProgressRing
              percent={todayProgressPercent}
              size={88}
              strokeWidth={7.5}
              progressColor={colors.accent}
              trackColor={colors.primaryTrack}
              textColor={colors.white}
              label={todayLogs.length === 0 ? 'Siap' : 'Tuntas'}
            />
          </View>
        </View>

        {/* Section: Ongoing Habits — Staggered Bento Grid 2 Kolom */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLeft}>
            <Text style={styles.sectionTitle}>Ongoing Habits</Text>
            <Text style={[styles.sectionCount, tabularNums]}>
              {ongoingHabits.length} aktif
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)/history')}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.sectionAction}>Riwayat</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <MinimalLoadingState label="Memuat rutinitas harian..." />
        ) : ongoingHabits.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {searchQuery.trim()
                ? 'Tidak ada rutinitas yang cocok.'
                : 'Belum ada rutinitas hari ini.'}
            </Text>
            <Text style={styles.emptyDesc}>
              {searchQuery.trim()
                ? 'Coba kata kunci lain atau hapus pencarian untuk melihat semua rutinitas.'
                : 'Ketuk tombol + di tengah bawah untuk menambahkan kebiasaan atau template berulang.'}
            </Text>
          </View>
        ) : (
          <View style={styles.bentoGrid}>
            {/* Left Staggered Column */}
            <View style={styles.bentoCol}>
              {leftColumn.map((habit, idx) => (
                <HabitBentoCard
                  key={habit.id}
                  habit={habit}
                  pointTitle={getPointTitle(habit.point_id)}
                  surface={getCardSurface(habit, 'left', idx)}
                  tall={isCardTall('left', idx)}
                  onPress={() => handleHabitPress(habit)}
                  onQuickIncrement={() => incrementQuantitativeLog(habit.id)}
                />
              ))}
            </View>

            {/* Right Staggered Column */}
            <View style={styles.bentoCol}>
              {rightColumn.map((habit, idx) => (
                <HabitBentoCard
                  key={habit.id}
                  habit={habit}
                  pointTitle={getPointTitle(habit.point_id)}
                  surface={getCardSurface(habit, 'right', idx)}
                  tall={habit.step_increment ? true : idx === 1}
                  onPress={() => handleHabitPress(habit)}
                  onQuickIncrement={() => incrementQuantitativeLog(habit.id)}
                />
              ))}

              {/* Compact Anchor Points Shortcut Tile if fewer than 4 cards */}
              {ongoingHabits.length < 4 ? (
                <Pressable
                  onPress={() => router.push('/(tabs)/profile')}
                  style={styles.pointsShortcutTile}
                  accessibilityRole="button"
                  accessibilityLabel="Lihat Semua Titik Rutinitas"
                >
                  <Text style={styles.pointsShortcutTitle}>Lihat Semua Titik</Text>
                  <Text style={[styles.pointsShortcutSub, tabularNums]}>
                    +{points.length} rutinitas
                  </Text>
                </Pressable>
              ) : null}
            </View>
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
    paddingTop: spacing.sm,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 11,
    right: 11,
    width: 7,
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  topBarTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  greetingBlock: {
    marginBottom: spacing.base,
  },
  greetingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greetingTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  examBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.accentTint,
  },
  examBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.textPrimary,
  },
  greetingSub: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  searchBar: {
    height: 48,
    borderRadius: radius.input,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.screen,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textPrimary,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.hero,
    padding: spacing.screen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.base,
    marginBottom: spacing.section,
  },
  heroLeft: {
    flex: 1,
    gap: 8,
  },
  heroKicker: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primaryMuted,
  },
  heroMessage: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 21,
    color: colors.white,
  },
  heroPillBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  heroPillPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
  heroPillText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: colors.white,
  },
  heroRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    letterSpacing: -0.25,
    color: colors.textPrimary,
  },
  sectionCount: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  sectionAction: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.primary,
  },
  bentoGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  bentoCol: {
    flex: 1,
    gap: spacing.md,
  },
  pointsShortcutTile: {
    borderRadius: radius.bento,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.base,
    minHeight: 88,
    justifyContent: 'space-between',
  },
  pointsShortcutTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  pointsShortcutSub: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  emptyCard: {
    borderRadius: radius.bento,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.section,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  emptyDesc: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
