import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Share2, X } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';
import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import { BrandLogo } from '../../components/BrandLogo';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
import {
  CAMPUS_SIMULATION_LOOP,
  formatDurationMMSS,
  formatPacePerKm,
  normalizeRouteToSvg,
} from '../../utils/geo';

type PosterTheme = 'navy' | 'light' | 'transparent';

function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const mIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${parts[2]} ${months[mIdx]} ${parts[0]}`;
}

export default function ShareCardModal() {
  const router = useRouter();
  const { logId } = useLocalSearchParams<{ logId?: string }>();
  const { logs, todayDate } = useHabits();

  const posterRef = useRef<ViewShotRef>(null);
  const [theme, setTheme] = useState<PosterTheme>('navy');
  const [isExporting, setIsExporting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const cardioLog = useMemo(() => {
    if (logId) {
      const found = logs.find((item) => item.id === logId);
      if (found) return found;
    }
    return logs.find((item) => item.log_type === 'cardio') ?? null;
  }, [logs, logId]);

  const distance = cardioLog?.current_value ?? 0;
  const durationSec = cardioLog?.duration_seconds ?? 0;
  const durationStr = formatDurationMMSS(durationSec);
  const paceStr = formatPacePerKm(durationSec, distance);
  const dateStr = formatReadableDate(cardioLog?.log_date ?? todayDate);
  const titleStr = cardioLog?.content ?? 'Jogging Kampus';

  const coordsToRender = useMemo(() => {
    if (cardioLog?.route_coords && cardioLog.route_coords.length >= 2) {
      return cardioLog.route_coords;
    }
    return CAMPUS_SIMULATION_LOOP.slice(0, 11);
  }, [cardioLog]);

  const normalizedRoute = useMemo(
    () => normalizeRouteToSvg(coordsToRender, 260, 112, 16),
    [coordsToRender]
  );

  const isNavy = theme === 'navy';
  const textMain = isNavy ? colors.white : colors.textPrimary;
  const textSub = isNavy ? colors.primaryMuted : colors.textSecondary;
  const routeColor = isNavy ? colors.white : colors.primary;

  const handleShareCard = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setFeedbackMsg(null);

    try {
      if (Platform.OS !== 'web' && posterRef.current?.capture) {
        const uri = await posterRef.current.capture();

        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: `Bagikan ${titleStr} — HabitTracker`,
          });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          setFeedbackMsg('Kartu poster siap dibagikan.');
          return;
        }
      }

      // Fallback aman untuk web / perangkat tanpa expo-sharing
      await Share.share({
        title: `${titleStr} — HabitTracker V1.5`,
        message: `${titleStr} (${dateStr})\nJarak: ${distance.toFixed(2)} km • Durasi: ${durationStr} • Pace: ${paceStr}\n— HabitTracker V1.5`,
      });
      setFeedbackMsg('Ringkasan lari berhasil dibagikan.');
    } catch {
      setFeedbackMsg('Kartu belum berhasil dibagikan. Coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerKicker}>Pratinjau Poster</Text>
          <Text style={styles.headerTitle}>Kartu Ringkasan Lari</Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Tutup kartu poster"
        >
          <X size={20} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.body}>
        {/* Preview Stage (shows subtle matte frame behind Transparent theme) */}
        <View
          style={[
            styles.stageWrap,
            theme === 'transparent' && styles.stageTransparentBackdrop,
          ]}
        >
          {/* Capture Target for react-native-view-shot */}
          <ViewShot
            ref={posterRef}
            options={{ format: 'png', quality: 1 }}
            style={[
              styles.poster,
              theme === 'navy' && styles.posterNavy,
              theme === 'light' && styles.posterLight,
              theme === 'transparent' && styles.posterTransparent,
            ]}
          >
            {/* Top Row: HabitTracker Small Logo + Date */}
            <View style={styles.posterTop}>
              <BrandLogo size={28} showWordmark inverted={isNavy} />
              <Text style={[styles.posterDate, tabularNums, { color: textSub }]}>
                {dateStr}
              </Text>
            </View>

            {/* Center: Minimalist SVG Polyline Route */}
            <View style={styles.routeWrap}>
              {normalizedRoute.pointsAttr ? (
                <Svg width="100%" height={112} viewBox="0 0 260 112" fill="none">
                  <Polyline
                    points={normalizedRoute.pointsAttr}
                    fill="none"
                    stroke={routeColor}
                    strokeWidth={3.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {normalizedRoute.start ? (
                    <Circle
                      cx={normalizedRoute.start.x}
                      cy={normalizedRoute.start.y}
                      r={4}
                      fill={routeColor}
                    />
                  ) : null}
                  {normalizedRoute.end ? (
                    <Circle
                      cx={normalizedRoute.end.x}
                      cy={normalizedRoute.end.y}
                      r={5}
                      fill={colors.accent}
                    />
                  ) : null}
                </Svg>
              ) : null}
            </View>

            {/* Bottom: Activity Name + Strava-style Bold Tabular Metrics */}
            <View style={styles.posterBottom}>
              <Text style={[styles.posterTitle, { color: textMain }]} numberOfLines={1}>
                {titleStr}
              </Text>

              <View
                style={[
                  styles.metricsDivider,
                  {
                    backgroundColor: isNavy
                      ? 'rgba(255,255,255,0.14)'
                      : colors.border,
                  },
                ]}
              />

              <View style={styles.metricsRow}>
                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: textSub }]}>JARAK</Text>
                  <Text style={[styles.metricVal, tabularNums, { color: textMain }]}>
                    {distance.toFixed(2)} km
                  </Text>
                </View>

                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: textSub }]}>DURASI</Text>
                  <Text style={[styles.metricVal, tabularNums, { color: textMain }]}>
                    {durationStr}
                  </Text>
                </View>

                <View style={styles.metricCol}>
                  <Text style={[styles.metricLabel, { color: textSub }]}>PACE</Text>
                  <Text style={[styles.metricVal, tabularNums, { color: textMain }]}>
                    {paceStr}
                  </Text>
                </View>
              </View>
            </View>
          </ViewShot>
        </View>

        {/* 3 Theme Selector: Deep Ink Navy, Pure White, Transparan */}
        <View style={styles.controlsSection}>
          <View style={styles.themeBlock}>
            <Text style={styles.themeLabel}>Tema Latar Kartu</Text>
            <View style={styles.themeRow}>
              {(
                [
                  { id: 'navy', label: 'Deep Ink Navy' },
                  { id: 'light', label: 'Pure White' },
                  { id: 'transparent', label: 'Transparan' },
                ] as const
              ).map((opt) => {
                const active = theme === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setTheme(opt.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[styles.themeChip, active && styles.themeChipActive]}
                  >
                    <Text
                      style={[
                        styles.themeChipText,
                        active && styles.themeChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {feedbackMsg ? (
            <Text style={styles.feedbackText}>{feedbackMsg}</Text>
          ) : null}

          <Pressable
            onPress={handleShareCard}
            disabled={isExporting}
            accessibilityRole="button"
            accessibilityLabel="Bagikan Kartu Poster Lari"
            style={({ pressed }) => [
              styles.shareBtn,
              shadows.primaryButton,
              pressed && styles.pressed,
            ]}
          >
            {isExporting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Share2 size={17} color={colors.white} strokeWidth={2.2} />
                <Text style={styles.shareBtnText}>Bagikan Kartu</Text>
              </>
            )}
          </Pressable>
        </View>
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
  body: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.large,
    justifyContent: 'space-between',
    gap: spacing.section,
  },
  stageWrap: {
    borderRadius: radius.profile,
  },
  stageTransparentBackdrop: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  poster: {
    borderRadius: radius.profile,
    padding: spacing.section,
    minHeight: 344,
    justifyContent: 'space-between',
  },
  posterNavy: {
    backgroundColor: colors.primary,
  },
  posterLight: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  posterTransparent: {
    backgroundColor: 'transparent',
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  posterDate: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  routeWrap: {
    marginVertical: spacing.base,
  },
  posterBottom: {
    gap: 12,
  },
  posterTitle: {
    fontFamily: fonts.bold,
    fontSize: 19,
    letterSpacing: -0.35,
  },
  metricsDivider: {
    height: 1,
    width: '100%',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricCol: {
    gap: 3,
  },
  metricLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  metricVal: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.4,
  },
  controlsSection: {
    gap: spacing.base,
  },
  themeBlock: {
    gap: 10,
  },
  themeLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeChip: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeChipActive: {
    backgroundColor: colors.primary,
  },
  themeChipText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  themeChipTextActive: {
    color: colors.white,
  },
  feedbackText: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.accent,
    textAlign: 'center',
  },
  shareBtn: {
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
});
