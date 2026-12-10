import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Pause, Play, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
import { formatDurationMMSS } from '../../utils/geo';

const KEEP_AWAKE_TAG = 'habittracker-focus-timer';

export default function FocusTimerModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    logId?: string;
    title?: string;
    pointId?: string;
    targetMinutes?: string;
  }>();
  const { recordFocusSession } = useHabits();

  const initialPreset: 25 | 50 = Number(params.targetMinutes) >= 45 ? 50 : 25;
  const sessionTitle = params.title?.trim() || 'Fokus Basis Data';

  const [durationMinutes, setDurationMinutes] = useState<25 | 50>(initialPreset);
  const [remainingSeconds, setRemainingSeconds] = useState(initialPreset * 60);
  const [status, setStatus] = useState<'ready' | 'running' | 'paused' | 'completed'>('ready');
  const [savedMinutes, setSavedMinutes] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const totalSeconds = durationMinutes * 60;
  const elapsedSeconds = totalSeconds - remainingSeconds;
  const elapsedRatio = Math.min(1, Math.max(0, elapsedSeconds / totalSeconds));

  // Kelola expo-keep-awake secara ketat: aktif hanya saat timer berjalan
  useEffect(() => {
    if (status === 'running') {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    } else {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }

    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [status]);

  // Hitung mundur 1 detik saat running
  useEffect(() => {
    if (status !== 'running') return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [status]);

  // Otomatis simpan saat timer mencapai 00:00
  useEffect(() => {
    if (status === 'running' && remainingSeconds === 0 && !isSaving) {
      setIsSaving(true);
      setSaveError(null);
      recordFocusSession(
        durationMinutes,
        sessionTitle,
        params.pointId,
        params.logId
      ).then((saved) => {
        setIsSaving(false);
        if (!saved) {
          setSaveError('Sesi belum berhasil tersimpan. Periksa koneksi lalu tekan Selesai lagi.');
          setStatus('paused');
          return;
        }
        setSavedMinutes(durationMinutes);
        setStatus('completed');
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      });
    }
  }, [
    status,
    remainingSeconds,
    isSaving,
    durationMinutes,
    sessionTitle,
    params.pointId,
    params.logId,
    recordFocusSession,
  ]);

  const selectDuration = (mins: 25 | 50) => {
    if (status === 'running') return;
    setDurationMinutes(mins);
    setRemainingSeconds(mins * 60);
    setStatus('ready');
    setSavedMinutes(null);
  };

  const handleTogglePause = () => {
    if (status === 'running') {
      setStatus('paused');
    } else if (status === 'paused' || status === 'ready') {
      setStatus('running');
    }
  };

  const handleFinishSession = async () => {
    if (isSaving) return;
    deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    const loggedMinutes =
      elapsedSeconds >= 60 ? Math.round(elapsedSeconds / 60) : durationMinutes;

    setIsSaving(true);
    setSaveError(null);
    const saved = await recordFocusSession(
      loggedMinutes,
      sessionTitle,
      params.pointId,
      params.logId
    );
    setIsSaving(false);

    if (!saved) {
      setSaveError('Sesi belum berhasil tersimpan. Periksa koneksi lalu coba lagi.');
      return;
    }

    setSavedMinutes(loggedMinutes);
    setStatus('completed');

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const size = 256;
  const strokeWidth = 6.5;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - elapsedRatio);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Clean Editorial Header */}
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.headerKicker}>Fokus Belajar</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {sessionTitle}
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Tutup layar timer fokus"
        >
          <X size={20} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>
      </View>

      {/* Main Distraction-Free Center */}
      <View style={styles.center}>
        <View style={styles.statusIndicator}>
          <View
            style={[
              styles.statusDot,
              status === 'running' && styles.statusDotActive,
              status === 'completed' && styles.statusDotDone,
            ]}
          />
          <Text style={styles.statusLabel}>
            {status === 'running'
              ? 'Kamu sedang fokus • Layar anti-redup aktif'
              : status === 'paused'
                ? 'Dijeda • Keep-awake dilepas'
                : status === 'completed'
                  ? 'Sesi fokus selesai.'
                  : 'Siap memulai sesi Pomodoro'}
          </Text>
        </View>

        {/* Huge MM:SS Countdown inside thin Warm Amber Ring */}
        <View style={styles.ringContainer}>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.surfaceAlt}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.accent}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              fill="none"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </Svg>

          <View style={styles.digitsCenter}>
            <Text style={[styles.timerDigits, tabularNums]}>
              {formatDurationMMSS(remainingSeconds)}
            </Text>
            <Text style={[styles.timerSub, tabularNums]}>
              Target {durationMinutes} menit
            </Text>
          </View>
        </View>

        {/* Duration Selector (25 mnt / 50 mnt) */}
        {status !== 'completed' ? (
          <View style={styles.durationPicker}>
            {([25, 50] as const).map((mins) => {
              const active = durationMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => selectDuration(mins)}
                  disabled={status === 'running'}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: status === 'running' }}
                  style={[
                    styles.durPill,
                    active && styles.durPillActive,
                    status === 'running' && !active && styles.durPillDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.durPillText,
                      tabularNums,
                      active && styles.durPillTextActive,
                    ]}
                  >
                    {mins} menit
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.completedSummary}>
            <Text style={[styles.completedText, tabularNums]}>
              +{savedMinutes ?? durationMinutes} menit fokus tercatat ke statistik profil.
            </Text>
          </View>
        )}

        {saveError ? (
          <Text style={styles.errorText}>{saveError}</Text>
        ) : null}
      </View>

      {/* Bottom Floating Controls: Jeda (Putih 1px) & Selesai (Deep Ink Navy) */}
      <View style={styles.bottomControls}>
        {status === 'ready' ? (
          <Pressable
            onPress={() => setStatus('running')}
            accessibilityRole="button"
            accessibilityLabel="Mulai sesi fokus"
            style={({ pressed }) => [
              styles.navyFloatingBtn,
              shadows.primaryButton,
              pressed && styles.pressed,
            ]}
          >
            <Play size={16} color={colors.white} fill={colors.white} strokeWidth={2} />
            <Text style={styles.navyBtnText}>Mulai Fokus</Text>
          </Pressable>
        ) : status === 'completed' ? (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke aplikasi"
            style={({ pressed }) => [
              styles.navyFloatingBtn,
              shadows.primaryButton,
              pressed && styles.pressed,
            ]}
          >
            <Check size={17} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.navyBtnText}>Kembali ke Beranda</Text>
          </Pressable>
        ) : (
          <View style={styles.dualRow}>
            <Pressable
              onPress={handleTogglePause}
              accessibilityRole="button"
              accessibilityLabel={status === 'running' ? 'Jeda timer' : 'Lanjutkan timer'}
              style={({ pressed }) => [
                styles.whiteFloatingBtn,
                shadows.quickAction,
                pressed && styles.pressed,
              ]}
            >
              {status === 'running' ? (
                <Pause size={16} color={colors.textPrimary} strokeWidth={2.2} />
              ) : (
                <Play size={16} color={colors.textPrimary} strokeWidth={2.2} />
              )}
              <Text style={styles.whiteBtnText}>
                {status === 'running' ? 'Jeda' : 'Lanjutkan'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleFinishSession}
              disabled={isSaving}
              accessibilityRole="button"
              accessibilityLabel="Selesaikan dan simpan sesi fokus"
              style={({ pressed }) => [
                styles.navyFloatingBtn,
                shadows.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Check size={16} color={colors.white} strokeWidth={2.4} />
                  <Text style={styles.navyBtnText}>Selesai</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.base,
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  headerKicker: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.section,
    gap: spacing.large,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.textSecondary,
  },
  statusDotActive: {
    backgroundColor: colors.accent,
  },
  statusDotDone: {
    backgroundColor: colors.primary,
  },
  statusLabel: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitsCenter: {
    position: 'absolute',
    alignItems: 'center',
    gap: 6,
  },
  timerDigits: {
    fontFamily: fonts.bold,
    fontSize: 54,
    lineHeight: 60,
    letterSpacing: -2,
    color: colors.textPrimary,
  },
  timerSub: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  durationPicker: {
    flexDirection: 'row',
    gap: 10,
  },
  durPill: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  durPillDisabled: {
    opacity: 0.4,
  },
  durPillText: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  durPillTextActive: {
    color: colors.white,
  },
  completedSummary: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
  },
  completedText: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.primary,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.danger,
    textAlign: 'center',
  },
  bottomControls: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.large,
    paddingTop: spacing.sm,
  },
  dualRow: {
    flexDirection: 'row',
    gap: 12,
  },
  whiteFloatingBtn: {
    flex: 1,
    height: 54,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whiteBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  navyFloatingBtn: {
    flex: 1,
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navyBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
});
