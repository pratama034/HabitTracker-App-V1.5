import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Bell,
  CheckCircle2,
  Download,
  Footprints,
  LogOut,
  Pencil,
  Plus,
  Share2,
  Timer,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  MinimalLoadingState,
  NetworkErrorBanner,
} from '../../components/NetworkStateBanner';
import { externalStyles } from '../../constants/styles';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useHabits } from '../../store/HabitContext';
import { HabitLog, Point } from '../../types/habit';

export default function ProfileScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const {
    isLoading,
    isRefreshing,
    errorMessage,
    refreshData,
    profile,
    points,
    logs,
    stats,
    addPoint,
    updatePointTitle,
    deletePoint,
    toggleExamMode,
    getPointTitle,
    buildMonthlyJournalMarkdown,
  } = useHabits();

  const [pointModalVisible, setPointModalVisible] = useState(false);
  const [editingPoint, setEditingPoint] = useState<Point | null>(null);
  const [pointTitleInput, setPointTitleInput] = useState('');
  const [pointTimeInput, setPointTimeInput] = useState('19:00');
  const [isSavingPoint, setIsSavingPoint] = useState(false);

  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const initials = useMemo(() => {
    return (
      profile.full_name
        .trim()
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'MH'
    );
  }, [profile.full_name]);

  const recentCompletedLogs = useMemo(() => {
    return logs
      .filter((l) => l.is_completed)
      .sort((a, b) => b.log_date.localeCompare(a.log_date))
      .slice(0, 5);
  }, [logs]);

  const markdownRecap = useMemo(
    () => buildMonthlyJournalMarkdown(),
    [buildMonthlyJournalMarkdown]
  );

  const openAddPointModal = () => {
    setEditingPoint(null);
    setPointTitleInput('');
    setPointTimeInput('19:00');
    setPointModalVisible(true);
  };

  const openEditPointModal = (pt: Point) => {
    setEditingPoint(pt);
    setPointTitleInput(pt.title);
    setPointTimeInput(pt.reminder_time || '07:00');
    setPointModalVisible(true);
  };

  const handleSavePoint = async () => {
    const trimmed = pointTitleInput.trim();
    if (!trimmed || isSavingPoint) return;

    setIsSavingPoint(true);
    if (editingPoint) {
      await updatePointTitle(editingPoint.id, trimmed);
    } else {
      await addPoint(trimmed, pointTimeInput.trim() || '19:00');
    }
    setIsSavingPoint(false);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setPointModalVisible(false);
  };

  const handleDeletePoint = async () => {
    if (!editingPoint || points.length <= 1 || isSavingPoint) return;
    setIsSavingPoint(true);
    await deletePoint(editingPoint.id);
    setIsSavingPoint(false);
    setPointModalVisible(false);
  };

  const handleShareMarkdown = async () => {
    try {
      await Share.share({
        title: 'Rekap Jurnal Bulanan — HabitTracker V1.5',
        message: markdownRecap,
      });
      setExportFeedback('Rekap jurnal berhasil dibagikan.');
    } catch {
      setExportFeedback('Rekap belum berhasil dibagikan. Coba lagi.');
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    await signOut();
    setIsLoggingOut(false);
    router.replace('/(auth)/login');
  };

  const renderActivityIcon = (item: HabitLog) => {
    if (item.log_type === 'cardio') {
      return <Footprints size={17} color={colors.primary} strokeWidth={1.85} />;
    }
    if (item.log_type === 'timer') {
      return <Timer size={17} color={colors.primary} strokeWidth={1.85} />;
    }
    return <CheckCircle2 size={17} color={colors.primary} strokeWidth={1.85} />;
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

        {/* 1. Deep Ink Navy Profile Header Card (radius 28px) + App Icon (<Image>) */}
        <View style={styles.profileCard}>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.identityCopy}>
              <Text style={styles.profileName}>{profile.full_name}</Text>
              <Text style={styles.profileMajor}>{profile.major_semester}</Text>
            </View>
            {profile.exam_mode ? (
              <View style={[externalStyles.pillBadge, { backgroundColor: colors.accent }]}>
                <Text style={styles.examHeaderPillText}>Mode Ujian</Text>
              </View>
            ) : (
              <View style={styles.headerAppIconBox}>
                <Image
                  source={require('../../../assets/images/icon.png')}
                  style={styles.headerAppIcon}
                  resizeMode="cover"
                  accessibilityLabel="Ikon HabitTracker"
                />
              </View>
            )}
          </View>

          {/* 3 Strava-style Aggregate Stats (tabular-nums, data real Supabase) */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, tabularNums]}>{stats.activeDays}</Text>
              <Text style={styles.statLabel}>Hari Aktif</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, tabularNums]}>
                {stats.totalRunKm.toFixed(1)} km
              </Text>
              <Text style={styles.statLabel}>Total Lari</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, tabularNums]}>{stats.totalFocusHours} j</Text>
              <Text style={styles.statLabel}>Jam Fokus</Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <MinimalLoadingState label="Memuat profil dan statistik..." />
        ) : (
          <>
            {/* 2. Titik Rutinitas — Horizontal Soft Slate Cards (#F1F5F9) */}
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Titik Rutinitas</Text>
              <View style={styles.sectionActions}>
                <Pressable
                  onPress={() => router.push('/session/reminder-settings')}
                  style={styles.inlineLink}
                  accessibilityRole="button"
                >
                  <Bell size={14} color={colors.textSecondary} strokeWidth={2} />
                  <Text style={styles.inlineLinkMuted}>Pengingat</Text>
                </Pressable>
                <Pressable
                  onPress={openAddPointModal}
                  style={styles.inlineLink}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah Titik Rutinitas baru"
                >
                  <Plus size={14} color={colors.primary} strokeWidth={2.3} />
                  <Text style={styles.inlineLinkText}>Tambah</Text>
                </Pressable>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pointsCarousel}
            >
              {points.map((pt) => {
                const count = logs.filter((l) => l.point_id === pt.id).length;
                return (
                  <Pressable
                    key={pt.id}
                    onPress={() => openEditPointModal(pt)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ubah nama titik ${pt.title}`}
                    style={({ pressed }) => [
                      styles.pointCard,
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.pointCardTop}>
                      <Text style={[styles.pointTimeBadge, tabularNums]}>
                        {pt.reminder_enabled && pt.reminder_time
                          ? pt.reminder_time
                          : 'Nonaktif'}
                      </Text>
                      <Pencil size={13} color={colors.textSecondary} strokeWidth={1.9} />
                    </View>

                    <Text style={styles.pointCardTitle} numberOfLines={2}>
                      {pt.title}
                    </Text>

                    <Text style={[styles.pointCardCount, tabularNums]}>
                      {count} catatan
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                onPress={openAddPointModal}
                style={({ pressed }) => [styles.addPointCard, pressed && styles.cardPressed]}
                accessibilityRole="button"
                accessibilityLabel="Tambah Titik Rutinitas"
              >
                <Plus size={18} color={colors.primary} strokeWidth={2.2} />
                <Text style={styles.addPointText}>Titik Baru</Text>
              </Pressable>
            </ScrollView>

            {/* 3. Riwayat Terbaru */}
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Riwayat Terbaru</Text>
              <Text style={[styles.sectionMeta, tabularNums]}>
                {recentCompletedLogs.length} selesai
              </Text>
            </View>

            {recentCompletedLogs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Belum ada aktivitas selesai.</Text>
                <Text style={styles.emptySub}>
                  Tandai rutinitas selesai atau selesaikan sesi fokus dan lari untuk melihat riwayat terbarumu di sini.
                </Text>
              </View>
            ) : (
              <View style={styles.recentList}>
                {recentCompletedLogs.map((item, idx) => {
                  const isLast = idx === recentCompletedLogs.length - 1;
                  return (
                    <View
                      key={item.id}
                      style={[styles.recentRow, !isLast && styles.recentRowBorder]}
                    >
                      <View style={styles.recentIconWrap}>{renderActivityIcon(item)}</View>

                      <View style={styles.recentCopy}>
                        <Text style={styles.recentTitle} numberOfLines={1}>
                          {item.content}
                        </Text>
                        <Text style={[styles.recentMeta, tabularNums]} numberOfLines={1}>
                          {getPointTitle(item.point_id)} • {item.metric_value ?? 'Tuntas'}
                        </Text>
                      </View>

                      {item.log_type === 'cardio' ? (
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: '/session/share-card',
                              params: { logId: item.id },
                            })
                          }
                          style={({ pressed }) => [
                            styles.shareShortcutBtn,
                            pressed && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Bagikan kartu lari ${item.content}`}
                        >
                          <Share2 size={12} color={colors.primary} strokeWidth={2.2} />
                          <Text style={styles.shareShortcutText}>Bagikan Kartu</Text>
                        </Pressable>
                      ) : (
                        <Text style={[styles.recentDate, tabularNums]}>
                          {item.log_date.slice(5)}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* 4. Pengaturan & Ekspor Jurnal */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Pengaturan &amp; Evaluasi</Text>
        </View>

        <View style={styles.settingCard}>
          <View style={styles.settingCopy}>
            <Text style={styles.settingTitle}>Mode Pekan Ujian</Text>
            <Text style={styles.settingDesc}>
              Sesuaikan intensitas target harian selama UTS/UAS agar konsistensi tetap terjaga.
            </Text>
          </View>
          <Switch
            value={profile.exam_mode}
            onValueChange={toggleExamMode}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>

        <Pressable
          onPress={() => {
            setExportFeedback(null);
            setExportModalVisible(true);
          }}
          style={({ pressed }) => [styles.exportBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Ekspor Rekap Jurnal Bulanan Markdown"
        >
          <Download size={16} color={colors.primary} strokeWidth={2} />
          <Text style={styles.exportText}>Ekspor Rekap Jurnal Bulanan (.md)</Text>
        </Pressable>

        <Pressable
          onPress={handleLogout}
          disabled={isLoggingOut}
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Keluar Akun"
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <>
              <LogOut size={16} color={colors.danger} strokeWidth={2} />
              <Text style={styles.logoutText}>Keluar Akun</Text>
            </>
          )}
        </Pressable>
      </ScrollView>

      {/* Modal: Tambah / Ubah / Hapus Titik Rutinitas */}
      <Modal
        visible={pointModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPointModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingPoint ? 'Kelola Titik Rutinitas' : 'Tambah Titik Rutinitas'}
              </Text>
              <Pressable
                onPress={() => setPointModalVisible(false)}
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel="Tutup dialog"
              >
                <X size={18} color={colors.textPrimary} strokeWidth={2} />
              </Pressable>
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Nama Titik Rutinitas</Text>
              <TextInput
                value={pointTitleInput}
                onChangeText={setPointTitleInput}
                placeholder="Contoh: Proyek Akhir atau Kerja Part-Time"
                placeholderTextColor={colors.textSecondary}
                maxLength={50}
                autoFocus
                style={styles.modalInput}
              />
            </View>

            {!editingPoint ? (
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Jam Pengingat Awal (HH:mm)</Text>
                <TextInput
                  value={pointTimeInput}
                  onChangeText={setPointTimeInput}
                  placeholder="19:00"
                  placeholderTextColor={colors.textSecondary}
                  maxLength={5}
                  style={[styles.modalInput, tabularNums]}
                />
              </View>
            ) : null}

            <Pressable
              onPress={handleSavePoint}
              disabled={!pointTitleInput.trim() || isSavingPoint}
              style={({ pressed }) => [
                styles.modalPrimaryBtn,
                shadows.primaryButton,
                (!pointTitleInput.trim() || isSavingPoint) && styles.disabledBtn,
                pressed && styles.pressed,
              ]}
            >
              {isSavingPoint ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.modalPrimaryBtnText}>
                  {editingPoint ? 'Simpan Perubahan' : 'Tambahkan Titik'}
                </Text>
              )}
            </Pressable>

            {editingPoint && points.length > 1 ? (
              <Pressable
                onPress={handleDeletePoint}
                disabled={isSavingPoint}
                style={({ pressed }) => [styles.deletePointBtn, pressed && styles.pressed]}
              >
                <Trash2 size={15} color={colors.danger} strokeWidth={2} />
                <Text style={styles.deletePointText}>Hapus Titik Ini</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal: Pratinjau & Ekspor Rekap Jurnal Markdown */}
      <Modal
        visible={exportModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setExportModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.exportModalCard]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rekap Jurnal Bulanan (.md)</Text>
              <Pressable
                onPress={() => setExportModalVisible(false)}
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel="Tutup pratinjau ekspor"
              >
                <X size={18} color={colors.textPrimary} strokeWidth={2} />
              </Pressable>
            </View>

            <ScrollView style={styles.markdownScroll} showsVerticalScrollIndicator={false}>
              <Text selectable style={styles.markdownText}>
                {markdownRecap}
              </Text>
            </ScrollView>

            {exportFeedback ? (
              <Text style={styles.exportFeedback}>{exportFeedback}</Text>
            ) : null}

            <Pressable
              onPress={handleShareMarkdown}
              style={({ pressed }) => [
                styles.modalPrimaryBtn,
                shadows.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.modalPrimaryBtnText}>Bagikan / Ekspor Teks Markdown</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 42,
    gap: spacing.base,
  },
  profileCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.profile,
    padding: spacing.section,
    gap: spacing.screen,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.white,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.white,
    letterSpacing: -0.3,
  },
  profileMajor: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primaryMuted,
  },
  examHeaderPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  examHeaderPillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.white,
  },
  headerAppIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  headerAppIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    paddingTop: spacing.base,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.white,
    letterSpacing: -0.3,
  },
  statLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.primaryMuted,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.2,
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  inlineLinkMuted: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  inlineLinkText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.primary,
  },
  pointsCarousel: {
    gap: 10,
    paddingVertical: 2,
  },
  pointCard: {
    width: 152,
    minHeight: 114,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.bento,
    padding: 14,
    justifyContent: 'space-between',
  },
  pointCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pointTimeBadge: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    color: colors.primary,
  },
  pointCardTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 19,
    color: colors.textPrimary,
    marginVertical: 6,
  },
  pointCardCount: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  addPointCard: {
    width: 104,
    minHeight: 114,
    borderRadius: radius.bento,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addPointText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.primary,
  },
  recentList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  recentRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  recentIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentCopy: {
    flex: 1,
    gap: 2,
  },
  recentTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  recentMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  recentDate: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  shareShortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  shareShortcutText: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
    color: colors.primary,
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
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.bento,
    padding: spacing.base,
  },
  settingCopy: {
    flex: 1,
    gap: 3,
  },
  settingTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  settingDesc: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  exportBtn: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  exportText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.primary,
  },
  logoutBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerTint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.danger,
  },
  cardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  pressed: {
    opacity: 0.86,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  modalCard: {
    backgroundColor: colors.background,
    borderRadius: radius.hero,
    padding: spacing.screen,
    gap: spacing.base,
  },
  exportModalCard: {
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalField: {
    gap: 6,
  },
  modalLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  modalPrimaryBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryBtnText: {
    fontFamily: fonts.bold,
    fontSize: 14.5,
    color: colors.white,
  },
  deletePointBtn: {
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerTint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deletePointText: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.danger,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  markdownScroll: {
    maxHeight: 280,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.input,
    padding: 14,
  },
  markdownText: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 12,
    lineHeight: 19,
    color: colors.textPrimary,
  },
  exportFeedback: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.accent,
    textAlign: 'center',
  },
});
