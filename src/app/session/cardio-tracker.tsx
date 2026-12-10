import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, MapPin, Pause, Play, Share2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
import { HabitLog, RouteCoord } from '../../types/habit';
import {
  CAMPUS_SIMULATION_LOOP,
  formatDurationMMSS,
  formatPacePerKm,
  haversineDistanceKm,
  normalizeRouteToSvg,
} from '../../utils/geo';

type TrackerStatus = 'ready' | 'tracking' | 'paused' | 'completed';
type GpsSource = 'idle' | 'gps' | 'simulation';

export default function CardioTrackerModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ logId?: string; title?: string }>();
  const { recordCardioSession } = useHabits();

  const activityTitle = params.title?.trim() || 'Jogging Kampus';

  const [status, setStatus] = useState<TrackerStatus>('ready');
  const [gpsSource, setGpsSource] = useState<GpsSource>('idle');
  const [gpsNote, setGpsNote] = useState('Menunggu sesi dimulai');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [routeCoords, setRouteCoords] = useState<RouteCoord[]>([]);
  const [savedLog, setSavedLog] = useState<HabitLog | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const locationSubRef = useRef<Location.LocationSubscription | null>(null);
  const simIndexRef = useRef(0);
  const lastCoordRef = useRef<RouteCoord | null>(null);

  // Stop active GPS watcher safely
  const stopLocationWatcher = () => {
    if (locationSubRef.current) {
      locationSubRef.current.remove();
      locationSubRef.current = null;
    }
  };

  // Elapsed duration clock
  useEffect(() => {
    if (status !== 'tracking') return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  // GPS watchPositionAsync + fallback mulus untuk web / emulator tanpa sinyal GPS
  useEffect(() => {
    if (status !== 'tracking') {
      stopLocationWatcher();
      return;
    }

    let cancelled = false;
    let simTimer: ReturnType<typeof setInterval> | null = null;

    const appendCoordinate = (nextCoord: RouteCoord) => {
      const prev = lastCoordRef.current;
      if (prev) {
        const deltaKm = haversineDistanceKm(prev, nextCoord);
        // Abaikan jitter GPS ekstrem (< 2 meter atau lonjakan > 0.5 km dalam 1 titik)
        if (deltaKm >= 0.002 && deltaKm <= 0.5) {
          setDistanceKm((curr) => Number((curr + deltaKm).toFixed(4)));
        }
      }
      lastCoordRef.current = nextCoord;
      setRouteCoords((prevList) => [...prevList, nextCoord]);
    };

    const startSimulationFallback = (reason: string) => {
      if (cancelled) return;
      setGpsSource('simulation');
      setGpsNote(reason);

      if (!lastCoordRef.current) {
        const startPt = CAMPUS_SIMULATION_LOOP[0];
        lastCoordRef.current = startPt;
        setRouteCoords([startPt]);
        simIndexRef.current = 1;
      }

      simTimer = setInterval(() => {
        const idx = simIndexRef.current % CAMPUS_SIMULATION_LOOP.length;
        const base = CAMPUS_SIMULATION_LOOP[idx];
        // Interpolasi ringan antar titik agar lintasan Polyline halus
        const jitterLat = (simIndexRef.current % 3) * 0.00004;
        const nextCoord: RouteCoord = {
          latitude: base.latitude + jitterLat,
          longitude: base.longitude,
        };
        simIndexRef.current += 1;
        appendCoordinate(nextCoord);
      }, 2000);
    };

    const startTracking = async () => {
      if (Platform.OS === 'web') {
        startSimulationFallback('Mode Simulasi Web (GPS tidak tersedia)');
        return;
      }

      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;

        if (perm.status !== 'granted') {
          startSimulationFallback('Izin lokasi ditolak • Mode Simulasi Emulator');
          return;
        }

        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
          startSimulationFallback('GPS perangkat nonaktif • Mode Simulasi');
          return;
        }

        setGpsSource('gps');
        setGpsNote('GPS Aktif • Interval 5 meter');

        locationSubRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 5,
            timeInterval: 2000,
          },
          (loc) => {
            if (cancelled) return;
            appendCoordinate({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
            });
          }
        );
      } catch {
        startSimulationFallback('Sinyal GPS tidak terdeteksi • Mode Simulasi');
      }
    };

    startTracking();

    return () => {
      cancelled = true;
      stopLocationWatcher();
      if (simTimer) clearInterval(simTimer);
    };
  }, [status]);

  const normalizedRoute = useMemo(
    () => normalizeRouteToSvg(routeCoords, 300, 152, 20),
    [routeCoords]
  );

  const handleToggleTracking = () => {
    if (status === 'tracking') {
      setStatus('paused');
      setGpsNote('Pelacakan dijeda');
    } else {
      setStatus('tracking');
    }
  };

  const handleFinishRun = async () => {
    if (isSaving) return;
    stopLocationWatcher();
    setIsSaving(true);
    const finalSeconds = Math.max(elapsedSeconds, 1);
    const saved = await recordCardioSession(
      distanceKm,
      finalSeconds,
      activityTitle,
      routeCoords,
      params.logId
    );
    setIsSaving(false);

    if (!saved) {
      setGpsNote('Sesi belum berhasil tersimpan. Periksa koneksi lalu coba lagi.');
      setStatus('paused');
      return;
    }

    setSavedLog(saved);
    setStatus('completed');
    setGpsNote('Sesi lari tersimpan ke Supabase');

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleOpenShareCard = () => {
    router.replace({
      pathname: '/session/share-card',
      params: { logId: savedLog?.id ?? params.logId ?? '' },
    });
  };

  const durationText = formatDurationMMSS(elapsedSeconds);
  const paceText = formatPacePerKm(elapsedSeconds, distanceKm);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* High-Contrast Header */}
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.headerKicker}>Kardio Strava-Lite</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activityTitle}
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Tutup pelacak kardio"
        >
          <X size={20} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.body}>
        {/* Honest GPS Status Pill */}
        <View style={styles.gpsBar}>
          <MapPin
            size={14}
            color={status === 'tracking' ? colors.accent : colors.textSecondary}
            strokeWidth={2}
          />
          <Text style={styles.gpsNoteText} numberOfLines={1}>
            {gpsNote}
          </Text>
          {gpsSource !== 'idle' ? (
            <View
              style={[
                styles.gpsDot,
                status === 'tracking' && styles.gpsDotLive,
              ]}
            />
          ) : null}
        </View>

        {/* Three Large Centered Athletic Metrics (tabular-nums) */}
        <View style={styles.metricsHero}>
          <View style={styles.primaryMetricBlock}>
            <Text style={styles.primaryMetricLabel}>JARAK TEMPUH</Text>
            <View style={styles.primaryMetricRow}>
              <Text style={[styles.distanceDigits, tabularNums]}>
                {distanceKm.toFixed(2)}
              </Text>
              <Text style={styles.distanceUnit}>km</Text>
            </View>
          </View>

          <View style={styles.secondaryMetricsRow}>
            <View style={styles.secondaryCol}>
              <Text style={[styles.secondaryDigits, tabularNums]}>{durationText}</Text>
              <Text style={styles.secondaryLabel}>Durasi</Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.secondaryCol}>
              <Text style={[styles.secondaryDigits, tabularNums]}>{paceText}</Text>
              <Text style={styles.secondaryLabel}>Pace Rata-rata</Text>
            </View>
          </View>
        </View>

        {/* Center Minimalist SVG Polyline Route Canvas */}
        <View style={styles.routeCanvas}>
          <View style={styles.canvasHead}>
            <Text style={styles.canvasTitle}>Sketsa Lintasan Rute</Text>
            <Text style={[styles.canvasMeta, tabularNums]}>
              {routeCoords.length} titik koordinat
            </Text>
          </View>

          {normalizedRoute.pointsAttr ? (
            <Svg width="100%" height={152} viewBox="0 0 300 152" fill="none">
              <Polyline
                points={normalizedRoute.pointsAttr}
                fill="none"
                stroke={colors.primary}
                strokeWidth={3.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {normalizedRoute.start ? (
                <Circle
                  cx={normalizedRoute.start.x}
                  cy={normalizedRoute.start.y}
                  r={4.5}
                  fill={colors.primary}
                />
              ) : null}
              {normalizedRoute.end ? (
                <Circle
                  cx={normalizedRoute.end.x}
                  cy={normalizedRoute.end.y}
                  r={5.5}
                  fill={colors.accent}
                />
              ) : null}
            </Svg>
          ) : (
            <View style={styles.routeEmpty}>
              <Text style={styles.routeEmptyTitle}>Lintasan belum terekam</Text>
              <Text style={styles.routeEmptySub}>
                Mulai sesi lari untuk merekam garis rute vektor secara langsung.
              </Text>
            </View>
          )}
        </View>

        {/* Bottom Floating Controls */}
        <View style={styles.controlsWrap}>
          {status === 'ready' ? (
            <Pressable
              onPress={() => setStatus('tracking')}
              accessibilityRole="button"
              accessibilityLabel="Mulai pelacakan lari"
              style={({ pressed }) => [
                styles.navyFloatingBtn,
                shadows.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Play size={16} color={colors.white} fill={colors.white} strokeWidth={2} />
              <Text style={styles.navyBtnText}>Mulai Lari</Text>
            </Pressable>
          ) : status === 'completed' ? (
            <View style={styles.dualRow}>
              <Pressable
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Kembali"
                style={({ pressed }) => [
                  styles.whiteFloatingBtn,
                  shadows.quickAction,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.whiteBtnText}>Kembali</Text>
              </Pressable>

              <Pressable
                onPress={handleOpenShareCard}
                accessibilityRole="button"
                accessibilityLabel="Buka kartu poster bagikan"
                style={({ pressed }) => [
                  styles.navyFloatingBtn,
                  shadows.primaryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Share2 size={16} color={colors.white} strokeWidth={2.2} />
                <Text style={styles.navyBtnText}>Bagikan Kartu</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.dualRow}>
              <Pressable
                onPress={handleToggleTracking}
                accessibilityRole="button"
                accessibilityLabel={status === 'tracking' ? 'Jeda lari' : 'Lanjutkan lari'}
                style={({ pressed }) => [
                  styles.whiteFloatingBtn,
                  shadows.quickAction,
                  pressed && styles.pressed,
                ]}
              >
                {status === 'tracking' ? (
                  <Pause size={16} color={colors.textPrimary} strokeWidth={2.2} />
                ) : (
                  <Play size={16} color={colors.textPrimary} strokeWidth={2.2} />
                )}
                <Text style={styles.whiteBtnText}>
                  {status === 'tracking' ? 'Jeda' : 'Lanjutkan'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleFinishRun}
                disabled={isSaving}
                accessibilityRole="button"
                accessibilityLabel="Selesaikan dan simpan sesi lari"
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
  body: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.large,
    justifyContent: 'space-between',
    gap: spacing.base,
  },
  gpsBar: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  gpsNoteText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textPrimary,
  },
  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.textSecondary,
  },
  gpsDotLive: {
    backgroundColor: colors.accent,
  },
  metricsHero: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.screen,
    gap: spacing.screen,
  },
  primaryMetricBlock: {
    alignItems: 'center',
    gap: 4,
  },
  primaryMetricLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1.1,
    color: colors.textSecondary,
  },
  primaryMetricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  distanceDigits: {
    fontFamily: fonts.bold,
    fontSize: 52,
    lineHeight: 58,
    letterSpacing: -2,
    color: colors.textPrimary,
  },
  distanceUnit: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.textSecondary,
  },
  secondaryMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  secondaryDigits: {
    fontFamily: fonts.bold,
    fontSize: 24,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  secondaryLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  metricDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border,
  },
  routeCanvas: {
    borderRadius: radius.hero,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.base,
    minHeight: 204,
    justifyContent: 'space-between',
  },
  canvasHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  canvasTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  canvasMeta: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  routeEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
    gap: 4,
  },
  routeEmptyTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  routeEmptySub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  controlsWrap: {
    paddingTop: spacing.xs,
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
