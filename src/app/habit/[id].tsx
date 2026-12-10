import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  FileText,
  Footprints,
  Paperclip,
  Play,
  Plus,
  Share2,
  Timer,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircularProgressRing } from '../../components/CircularProgressRing';
import { externalStyles } from '../../constants/styles';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useHabit } from '../../store/HabitContext';
import {
  formatHabitStatusLabel,
  formatMinutesSummary,
} from '../../utils/formatters';

export default function HabitDetailScreen() {
  const router = useRouter();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();

  // 1. Hook useContext (melalui useHabit)
  const { logs, points, toggleComplete, incrementHabitValue, updateReflection } =
    useHabit();

  const currentHabit = useMemo(
    () => logs.find((item) => item.id === id),
    [logs, id]
  );

  const currentPoint = useMemo(
    () => points.find((pt) => pt.id === currentHabit?.point_id),
    [points, currentHabit?.point_id]
  );

  // 2. Hook useState (state lokal input refleksi, banner tersimpan, & lampiran dokumen)
  const [reflectionInput, setReflectionInput] = useState<string>('');
  const [isSavedBannerVisible, setIsSavedBannerVisible] = useState<boolean>(false);
  const [attachedDoc, setAttachedDoc] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  // 4. Hook useRef (mencatat jumlah ketukan aksi tanpa memicu re-render layar)
  const interactionCountRef = useRef<number>(0);

  // 3. Hook useEffect (sinkronisasi nilai awal input refleksi tiap parameter id berubah)
  useEffect(() => {
    setReflectionInput(currentHabit?.reflection_note ?? '');
    setIsSavedBannerVisible(false);
  }, [id, currentHabit?.reflection_note]);

  const activeTab: 'ringkasan' | 'refleksi' =
    tab === 'refleksi' ? 'refleksi' : 'ringkasan';

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleSwitchTab = (nextTab: 'ringkasan' | 'refleksi') => {
    router.setParams({ tab: nextTab });
  };

  const handleToggleComplete = async () => {
    if (!currentHabit) return;
    interactionCountRef.current += 1;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    await toggleComplete(currentHabit.id);
  };

  const handleIncrementValue = async () => {
    if (!currentHabit) return;
    interactionCountRef.current += 1;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    await incrementHabitValue(currentHabit.id);
  };

  const handleSaveReflection = async () => {
    if (!currentHabit) return;
    interactionCountRef.current += 1;
    await updateReflection(currentHabit.id, reflectionInput);
    setIsSavedBannerVisible(true);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  // Native Device Access — Modul 5 (expo-document-picker)
  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (!result.canceled && result.assets.length > 0) {
        interactionCountRef.current += 1;
        setAttachedDoc(result.assets[0]);
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      }
    } catch {
      // Pertahankan state sebelumnya bila pemilih dokumen dibatalkan atau gagal
    }
  };

  if (!currentHabit) {
    return (
      <SafeAreaView style={externalStyles.screenContainer}>
        <View style={styles.header}>
          <Pressable
            onPress={handleGoBack}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
          >
            <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={2} />
          </Pressable>
          <Text style={styles.headerTitle}>Detail Kebiasaan</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.notFoundWrap}>
          <View style={[externalStyles.hairlineCard, styles.notFoundCard]}>
            <Text style={styles.notFoundTitle}>Catatan tidak ditemukan</Text>
            <Text style={styles.notFoundDesc}>
              Data kebiasaan dengan ID tersebut mungkin sudah dihapus atau belum tersinkronisasi.
            </Text>
            <Pressable
              onPress={() => router.replace('/(tabs)')}
              style={[externalStyles.primaryPillButton, styles.notFoundBtn]}
            >
              <Text style={styles.notFoundBtnText}>Kembali ke Beranda</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const progressRatio = currentHabit.is_completed
    ? 1
    : currentHabit.target_value && currentHabit.target_value > 0
      ? Math.min(1, currentHabit.current_value / currentHabit.target_value)
      : 0;
  const progressPercent = Math.round(progressRatio * 100);
  const statusLabel = formatHabitStatusLabel(currentHabit);
  const hasQuickStep = Boolean(
    currentHabit.step_increment && currentHabit.target_value
  );

  return (
    <SafeAreaView style={externalStyles.screenContainer}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header with Safe Back Navigation */}
        <View style={styles.header}>
          <Pressable
            onPress={handleGoBack}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke layar sebelumnya"
          >
            <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={2} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Detail Kebiasaan
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {currentPoint?.title ?? 'Titik Rutinitas'}
            </Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Deep Ink Navy Detail Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroLeft}>
              <View
                style={[
                  externalStyles.pillBadge,
                  {
                    alignSelf: 'flex-start',
                    backgroundColor: currentHabit.is_completed
                      ? colors.accent
                      : 'rgba(255,255,255,0.14)',
                  },
                ]}
              >
                <Text style={styles.heroStatusText}>{statusLabel}</Text>
              </View>

              <Text style={styles.heroTitle}>{currentHabit.content}</Text>

              <View style={styles.heroMetaRow}>
                <CalendarDays size={13} color={colors.primaryMuted} strokeWidth={1.9} />
                <Text style={[styles.heroMetaText, tabularNums]}>
                  {currentHabit.log_date}
                  {currentHabit.time_slot ? ` • ${currentHabit.time_slot}` : ''}
                </Text>
              </View>
            </View>

            <CircularProgressRing
              percent={progressPercent}
              size={86}
              strokeWidth={7}
              progressColor={colors.accent}
              trackColor={colors.primaryTrack}
              textColor={colors.white}
              label="Progres"
            />
          </View>

          {/* Detail Tab Switcher ("Ringkasan" vs "Refleksi") via router.setParams */}
          <View style={styles.tabSwitchRow} role="tablist">
            <Pressable
              onPress={() => handleSwitchTab('ringkasan')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'ringkasan' }}
              style={[
                styles.tabBtn,
                {
                  backgroundColor:
                    activeTab === 'ringkasan' ? colors.primary : colors.surfaceAlt,
                },
              ]}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  {
                    color:
                      activeTab === 'ringkasan'
                        ? colors.white
                        : colors.textSecondary,
                  },
                ]}
              >
                Ringkasan
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleSwitchTab('refleksi')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'refleksi' }}
              style={[
                styles.tabBtn,
                {
                  backgroundColor:
                    activeTab === 'refleksi' ? colors.primary : colors.surfaceAlt,
                },
              ]}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  {
                    color:
                      activeTab === 'refleksi'
                        ? colors.white
                        : colors.textSecondary,
                  },
                ]}
              >
                Refleksi
              </Text>
            </Pressable>
          </View>

          {/* TAB 1: RINGKASAN */}
          {activeTab === 'ringkasan' ? (
            <View style={styles.tabBody}>
              {/* Unified Tabular Metrics Card */}
              <View style={[externalStyles.hairlineCard, styles.metricsCard]}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Mode</Text>
                  <Text style={styles.metricVal}>
                    {currentHabit.log_type === 'timer'
                      ? 'Fokus Belajar'
                      : currentHabit.log_type === 'cardio'
                        ? 'Kardio GPS'
                        : 'Checklist'}
                  </Text>
                </View>

                <View style={styles.metricDivider} />

                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Capaian</Text>
                  <Text style={[styles.metricVal, tabularNums]}>
                    {currentHabit.target_value && currentHabit.unit_label
                      ? `${currentHabit.current_value} / ${currentHabit.target_value} ${currentHabit.unit_label}`
                      : currentHabit.metric_value ?? statusLabel}
                  </Text>
                </View>

                {currentHabit.duration_seconds ? (
                  <>
                    <View style={styles.metricDivider} />
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>Durasi</Text>
                      <Text style={[styles.metricVal, tabularNums]}>
                        {formatMinutesSummary(currentHabit.duration_seconds)}
                      </Text>
                    </View>
                  </>
                ) : null}
              </View>

              {/* Quick Actions */}
              <View style={styles.actionsBlock}>
                <Pressable
                  onPress={handleToggleComplete}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    externalStyles.primaryPillButton,
                    shadows.primaryButton,
                    {
                      flexDirection: 'row',
                      gap: 8,
                      backgroundColor: currentHabit.is_completed
                        ? colors.surfaceAlt
                        : colors.primary,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <Check
                    size={17}
                    color={currentHabit.is_completed ? colors.primary : colors.white}
                    strokeWidth={2.4}
                  />
                  <Text
                    style={[
                      styles.actionPrimaryText,
                      {
                        color: currentHabit.is_completed
                          ? colors.primary
                          : colors.white,
                      },
                    ]}
                  >
                    {currentHabit.is_completed
                      ? 'Tandai Belum Selesai'
                      : 'Tandai Selesai'}
                  </Text>
                </Pressable>

                {hasQuickStep && !currentHabit.is_completed ? (
                  <Pressable
                    onPress={handleIncrementValue}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.secondaryActionBtn,
                      {
                        borderColor: colors.accent,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <Plus size={16} color={colors.accent} strokeWidth={2.5} />
                    <Text
                      style={[
                        styles.secondaryActionText,
                        tabularNums,
                        { color: colors.accent },
                      ]}
                    >
                      Tambah +{currentHabit.step_increment} {currentHabit.unit_label}
                    </Text>
                  </Pressable>
                ) : null}

                {currentHabit.log_type === 'timer' ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/session/focus-timer',
                        params: {
                          logId: currentHabit.id,
                          title: currentHabit.content,
                          pointId: currentHabit.point_id,
                          targetMinutes: String(currentHabit.target_value ?? 25),
                        },
                      })
                    }
                    style={styles.secondaryActionBtn}
                  >
                    <Timer size={16} color={colors.primary} strokeWidth={2} />
                    <Text style={styles.secondaryActionText}>Mulai Sesi Pomodoro</Text>
                  </Pressable>
                ) : null}

                {currentHabit.log_type === 'cardio' ? (
                  <View style={styles.cardioRow}>
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/session/cardio-tracker',
                          params: {
                            logId: currentHabit.id,
                            title: currentHabit.content,
                          },
                        })
                      }
                      style={[styles.secondaryActionBtn, styles.flex]}
                    >
                      <Footprints size={16} color={colors.primary} strokeWidth={2} />
                      <Text style={styles.secondaryActionText}>Rekam Lari</Text>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/session/share-card',
                          params: { logId: currentHabit.id },
                        })
                      }
                      style={[styles.secondaryActionBtn, styles.flex]}
                    >
                      <Share2 size={15} color={colors.primary} strokeWidth={2} />
                      <Text style={styles.secondaryActionText}>Bagikan Kartu</Text>
                    </Pressable>
                  </View>
                ) : null}

                {/* Lampiran File / Materi Kuliah (expo-document-picker) */}
                <Pressable
                  onPress={handlePickDocument}
                  accessibilityRole="button"
                  accessibilityLabel="Lampirkan file atau materi kuliah"
                  style={({ pressed }) => [
                    styles.secondaryActionBtn,
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Paperclip size={16} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.secondaryActionText}>
                    Lampirkan File / Materi
                  </Text>
                </Pressable>
              </View>

              {/* Kartu Informasi Dokumen Terlampir (Conditional Rendering) */}
              {attachedDoc && (
                <View style={[externalStyles.hairlineCard, styles.docCard]}>
                  <View style={styles.docTopRow}>
                    <View style={styles.docIconWrap}>
                      <FileText size={16} color={colors.primary} strokeWidth={2} />
                    </View>
                    <View style={styles.docTitleCopy}>
                      <Text style={styles.docName} numberOfLines={1}>
                        {attachedDoc.name}
                      </Text>
                      <Text style={[styles.docMeta, tabularNums]}>
                        {attachedDoc.size !== undefined
                          ? `${(attachedDoc.size / 1024).toFixed(1)} KB (${attachedDoc.size} B)`
                          : 'Ukuran tidak tersedia'}{' '}
                        • {attachedDoc.mimeType ?? 'Tidak diketahui'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setAttachedDoc(null)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Hapus lampiran dokumen"
                      style={styles.docClearBtn}
                    >
                      <X size={15} color={colors.textSecondary} strokeWidth={2} />
                    </Pressable>
                  </View>

                  <Text style={styles.docUriLabel}>URI Berkas</Text>
                  <Text style={styles.docUriValue} numberOfLines={2} selectable>
                    {attachedDoc.uri}
                  </Text>
                </View>
              )}

              {/* Existing Reflection Preview */}
              {currentHabit.reflection_note ? (
                <Pressable
                  onPress={() => handleSwitchTab('refleksi')}
                  style={[externalStyles.hairlineCard, styles.reflectionPreview]}
                >
                  <View style={styles.previewHead}>
                    <Clock size={13} color={colors.textSecondary} strokeWidth={2} />
                    <Text style={styles.previewLabel}>Catatan Refleksi</Text>
                  </View>
                  <Text style={styles.previewBody}>
                    “{currentHabit.reflection_note}”
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => handleSwitchTab('refleksi')}
                  style={[externalStyles.hairlineCard, styles.reflectionPrompt]}
                >
                  <Play size={13} color={colors.primary} strokeWidth={2.2} />
                  <Text style={styles.promptText}>
                    Tambahkan satu baris refleksi di tab Refleksi
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            /* TAB 2: REFLEKSI */
            <View style={styles.tabBody}>
              <View style={styles.reflectionForm}>
                <Text style={externalStyles.sectionHeading}>Catatan Refleksi</Text>
                <Text style={styles.reflectionHint}>
                  Tulis evaluasi singkat atau alasan bila target hari ini perlu disesuaikan.
                </Text>

                <TextInput
                  value={reflectionInput}
                  onChangeText={(text) => {
                    setReflectionInput(text);
                    if (isSavedBannerVisible) setIsSavedBannerVisible(false);
                  }}
                  placeholder="Contoh: Fokus terjaga di 30 menit pertama, lanjutkan bab berikutnya besok."
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={styles.reflectionTextarea}
                />

                {isSavedBannerVisible ? (
                  <View
                    style={[
                      externalStyles.pillBadge,
                      styles.savedBanner,
                      { backgroundColor: colors.accentTint },
                    ]}
                  >
                    <Check size={14} color={colors.textPrimary} strokeWidth={2.4} />
                    <Text style={[styles.savedBannerText, tabularNums]}>
                      Refleksi tersimpan ({interactionCountRef.current} interaksi sesi ini)
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  onPress={handleSaveReflection}
                  accessibilityRole="button"
                  accessibilityLabel="Simpan catatan refleksi"
                  style={({ pressed }) => [
                    externalStyles.primaryPillButton,
                    shadows.primaryButton,
                    { opacity: pressed ? 0.9 : 1 },
                  ]}
                >
                  <Text style={styles.actionPrimaryText}>Simpan Refleksi</Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  headerSub: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  headerSpacer: {
    width: 44,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.screen,
    paddingBottom: 44,
    gap: spacing.screen,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.hero,
    padding: spacing.screen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.base,
  },
  heroLeft: {
    flex: 1,
    gap: 10,
  },
  heroStatusText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.white,
  },
  heroTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.35,
    color: colors.white,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroMetaText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primaryMuted,
  },
  tabSwitchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnText: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
  },
  tabBody: {
    gap: spacing.base,
  },
  metricsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  metricLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  metricVal: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  actionsBlock: {
    gap: 10,
  },
  actionPrimaryText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
  secondaryActionBtn: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryActionText: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
    color: colors.primary,
  },
  cardioRow: {
    flexDirection: 'row',
    gap: 10,
  },
  docCard: {
    gap: 8,
  },
  docTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  docIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTitleCopy: {
    flex: 1,
    gap: 2,
  },
  docName: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  docMeta: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  docClearBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docUriLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  docUriValue: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  reflectionPreview: {
    gap: 6,
  },
  previewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  previewBody: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  reflectionPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  promptText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
  },
  reflectionForm: {
    gap: 12,
  },
  reflectionHint: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  reflectionTextarea: {
    minHeight: 132,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    padding: spacing.base,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  savedBanner: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  savedBannerText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  notFoundWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  notFoundCard: {
    alignItems: 'center',
    gap: 10,
    padding: spacing.section,
  },
  notFoundTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  notFoundDesc: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  notFoundBtn: {
    marginTop: 8,
    width: '100%',
  },
  notFoundBtnText: {
    fontFamily: fonts.bold,
    fontSize: 14.5,
    color: colors.white,
  },
});
