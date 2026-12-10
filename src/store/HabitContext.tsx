import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CreateHabitLogInput,
  HabitLog,
  LogType,
  Point,
  Profile,
  RouteCoord,
  RoutineTemplate,
} from '../types/habit';
import {
  addDays,
  extractLocalHHMM,
  formatTimeShort,
  getLocalDateString,
} from '../utils/date';
import { CAMPUS_SIMULATION_LOOP } from '../utils/geo';

// ============================================================================
// CADANGAN DATA LOKAL (ARRAY OF OBJECTS — MODE DEMO LAB / OFFLINE FALLBACK)
// ============================================================================

const DEMO_USER_ID = 'demo-student-001';
const DEMO_TODAY = getLocalDateString(new Date());
const DEMO_YESTERDAY = getLocalDateString(addDays(new Date(), -1));
const DEMO_LAST_WEEK = getLocalDateString(addDays(new Date(), -7));

const DEMO_PROFILE: Profile = {
  id: DEMO_USER_ID,
  full_name: 'Pratama Rizqi',
  major_semester: 'Informatika • Semester 5',
  email: 'pratama@student.ac.id',
  avatar_url: null,
  exam_mode: false,
  updated_at: new Date().toISOString(),
};

export const DEMO_POINTS: Point[] = [
  {
    id: 'demo-pt-pagi',
    user_id: DEMO_USER_ID,
    title: 'Pagi Sebelum Kuliah',
    accent_color: '#122B55',
    sort_order: 1,
    reminder_time: '06:30',
    reminder_enabled: true,
    created_at: '2026-11-01T00:00:00Z',
  },
  {
    id: 'demo-pt-siang',
    user_id: DEMO_USER_ID,
    title: 'Sela Jadwal Siang',
    accent_color: '#1E3A8A',
    sort_order: 2,
    reminder_time: '12:15',
    reminder_enabled: true,
    created_at: '2026-11-01T00:00:00Z',
  },
  {
    id: 'demo-pt-sore',
    user_id: DEMO_USER_ID,
    title: 'Sore & Olahraga',
    accent_color: '#0F172A',
    sort_order: 3,
    reminder_time: '16:45',
    reminder_enabled: true,
    created_at: '2026-11-01T00:00:00Z',
  },
  {
    id: 'demo-pt-malam',
    user_id: DEMO_USER_ID,
    title: 'Malam Istirahat',
    accent_color: '#334155',
    sort_order: 4,
    reminder_time: '21:30',
    reminder_enabled: false,
    created_at: '2026-11-01T00:00:00Z',
  },
];

export const DEMO_HABIT_LOGS: HabitLog[] = [
  {
    id: 'demo-log-1',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-siang',
    template_id: null,
    log_date: DEMO_TODAY,
    time_slot: '13:00–13:50',
    content: 'Fokus Basis Data',
    reflection_note: 'Normalisasi 3NF selesai tepat waktu sebelum kelas praktikum.',
    log_type: 'timer',
    target_value: 50,
    current_value: 45,
    step_increment: null,
    unit_label: 'mnt',
    duration_seconds: 2700,
    metric_value: '45 / 50 mnt',
    route_coords: null,
    is_priority: true,
    is_completed: false,
    created_at: `${DEMO_TODAY}T06:10:00Z`,
    updated_at: `${DEMO_TODAY}T13:50:00Z`,
  },
  {
    id: 'demo-log-2',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-pagi',
    template_id: null,
    log_date: DEMO_TODAY,
    time_slot: '08:00',
    content: 'Minum Air 2000 ml',
    reflection_note: null,
    log_type: 'check',
    target_value: 2000,
    current_value: 1500,
    step_increment: 250,
    unit_label: 'ml',
    duration_seconds: null,
    metric_value: '1500 / 2000 ml',
    route_coords: null,
    is_priority: false,
    is_completed: false,
    created_at: `${DEMO_TODAY}T06:15:00Z`,
    updated_at: `${DEMO_TODAY}T12:10:00Z`,
  },
  {
    id: 'demo-log-3',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-pagi',
    template_id: null,
    log_date: DEMO_TODAY,
    time_slot: '07:00–07:45',
    content: 'Review Slide Algoritma',
    reflection_note: 'Ringkasan kompleksitas Graph sudah rapi di catatan.',
    log_type: 'check',
    target_value: 1,
    current_value: 1,
    step_increment: null,
    unit_label: null,
    duration_seconds: null,
    metric_value: 'Tuntas',
    route_coords: null,
    is_priority: false,
    is_completed: true,
    created_at: `${DEMO_TODAY}T06:45:00Z`,
    updated_at: `${DEMO_TODAY}T07:45:00Z`,
  },
  {
    id: 'demo-log-4',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-sore',
    template_id: null,
    log_date: DEMO_TODAY,
    time_slot: '16:45–17:10',
    content: 'Jogging Kampus',
    reflection_note: 'Pace stabil di lintasan taman kampus.',
    log_type: 'cardio',
    target_value: 5.0,
    current_value: 3.42,
    step_increment: null,
    unit_label: 'km',
    duration_seconds: 1270,
    metric_value: '3.42 km • 6:11/km',
    route_coords: CAMPUS_SIMULATION_LOOP.slice(0, 11),
    is_priority: false,
    is_completed: true,
    created_at: `${DEMO_TODAY}T16:45:00Z`,
    updated_at: `${DEMO_TODAY}T17:10:00Z`,
  },
  {
    id: 'demo-log-5',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-sore',
    template_id: null,
    log_date: DEMO_YESTERDAY,
    time_slot: '17:00–17:28',
    content: 'Lari Sore GOR',
    reflection_note: 'Ritme napas jauh lebih tenang dibanding pekan lalu.',
    log_type: 'cardio',
    target_value: 5.0,
    current_value: 4.5,
    step_increment: null,
    unit_label: 'km',
    duration_seconds: 1650,
    metric_value: '4.50 km • 6:07/km',
    route_coords: CAMPUS_SIMULATION_LOOP.slice(0, 10),
    is_priority: false,
    is_completed: true,
    created_at: `${DEMO_YESTERDAY}T17:00:00Z`,
    updated_at: `${DEMO_YESTERDAY}T17:28:00Z`,
  },
  {
    id: 'demo-log-6',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-siang',
    template_id: null,
    log_date: DEMO_YESTERDAY,
    time_slot: '12:30–13:20',
    content: 'Fokus Praktikum Mobile',
    reflection_note: 'FlatList dan External Style sudah berjalan mulus.',
    log_type: 'timer',
    target_value: 50,
    current_value: 50,
    step_increment: null,
    unit_label: 'mnt',
    duration_seconds: 3000,
    metric_value: '50 mnt',
    route_coords: null,
    is_priority: false,
    is_completed: true,
    created_at: `${DEMO_YESTERDAY}T12:30:00Z`,
    updated_at: `${DEMO_YESTERDAY}T13:20:00Z`,
  },
  {
    id: 'demo-log-7',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-sore',
    template_id: null,
    log_date: DEMO_LAST_WEEK,
    time_slot: '16:50–17:25',
    content: 'Jogging Pekan Lalu',
    reflection_note: 'Menjaga konsistensi latihan sore.',
    log_type: 'cardio',
    target_value: 5.0,
    current_value: 5.1,
    step_increment: null,
    unit_label: 'km',
    duration_seconds: 1920,
    metric_value: '5.10 km • 6:16/km',
    route_coords: null,
    is_priority: false,
    is_completed: true,
    created_at: `${DEMO_LAST_WEEK}T16:50:00Z`,
    updated_at: `${DEMO_LAST_WEEK}T17:25:00Z`,
  },
  {
    id: 'demo-log-8',
    user_id: DEMO_USER_ID,
    point_id: 'demo-pt-siang',
    template_id: null,
    log_date: DEMO_LAST_WEEK,
    time_slot: '13:00–13:45',
    content: 'Fokus Pemodelan ERD',
    reflection_note: 'Relasi 4 tabel Supabase selesai dirancang.',
    log_type: 'timer',
    target_value: 45,
    current_value: 45,
    step_increment: null,
    unit_label: 'mnt',
    duration_seconds: 2700,
    metric_value: '45 mnt',
    route_coords: null,
    is_priority: false,
    is_completed: true,
    created_at: `${DEMO_LAST_WEEK}T13:00:00Z`,
    updated_at: `${DEMO_LAST_WEEK}T13:45:00Z`,
  },
];

// ============================================================================
// DATABASE ROW TYPES & HYDRATORS (SUPABASE POSTGRESQL)
// ============================================================================

interface DbProfileRow {
  id: string;
  full_name: string;
  major_semester: string;
  avatar_url: string | null;
  exam_mode: boolean;
  updated_at: string;
}

interface DbPointRow {
  id: string;
  user_id: string;
  title: string;
  accent_color: string;
  sort_order: number;
  reminder_time: string | null;
  reminder_enabled: boolean;
  created_at: string;
}

interface DbTemplateRow {
  id: string;
  user_id: string;
  point_id: string;
  content: string;
  log_type: LogType;
  target_value: number | string | null;
  step_increment: number | string | null;
  unit_label: string | null;
  recurrence_days: number[];
  is_priority: boolean;
  is_active: boolean;
  created_at: string;
}

interface DbHabitLogRow {
  id: string;
  user_id: string;
  point_id: string;
  template_id: string | null;
  log_date: string;
  content: string;
  reflection_note: string | null;
  log_type: LogType;
  target_value: number | string | null;
  current_value: number | string;
  step_increment: number | string | null;
  unit_label: string | null;
  duration_seconds: number | null;
  metric_value: string | null;
  route_coords: RouteCoord[] | null;
  is_priority: boolean;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

function toNullableNumber(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function hydratePoint(row: DbPointRow): Point {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    accent_color: row.accent_color || '#122B55',
    sort_order: row.sort_order ?? 0,
    reminder_time: formatTimeShort(row.reminder_time),
    reminder_enabled: Boolean(row.reminder_enabled),
    created_at: row.created_at,
  };
}

function hydrateTemplate(row: DbTemplateRow): RoutineTemplate {
  return {
    id: row.id,
    user_id: row.user_id,
    point_id: row.point_id,
    content: row.content,
    log_type: row.log_type,
    target_value: toNullableNumber(row.target_value),
    step_increment: toNullableNumber(row.step_increment),
    unit_label: row.unit_label,
    recurrence_days: Array.isArray(row.recurrence_days) ? row.recurrence_days : [],
    is_priority: Boolean(row.is_priority),
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
  };
}

function hydrateLog(
  row: DbHabitLogRow,
  pointsMap: Map<string, Point>,
  explicitSlot?: string
): HabitLog {
  const pt = pointsMap.get(row.point_id);
  const derivedSlot = explicitSlot || pt?.reminder_time || extractLocalHHMM(row.created_at);

  return {
    id: row.id,
    user_id: row.user_id,
    point_id: row.point_id,
    template_id: row.template_id,
    log_date: row.log_date,
    time_slot: derivedSlot,
    content: row.content,
    reflection_note: row.reflection_note,
    log_type: row.log_type,
    target_value: toNullableNumber(row.target_value),
    current_value: toNullableNumber(row.current_value) ?? 0,
    step_increment: toNullableNumber(row.step_increment),
    unit_label: row.unit_label,
    duration_seconds: row.duration_seconds,
    metric_value: row.metric_value,
    route_coords: Array.isArray(row.route_coords) ? row.route_coords : null,
    is_priority: Boolean(row.is_priority),
    is_completed: Boolean(row.is_completed),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function friendlyDbError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = String((err as { message?: unknown }).message || '');
    if (msg.toLowerCase().includes('fetch') || msg.toLowerCase().includes('network')) {
      return 'Koneksi ke server terputus. Beralih ke data lokal sementara.';
    }
    if (msg.length > 0 && msg.length < 140) return msg;
  }
  return fallback;
}

interface HabitContextValue {
  todayDate: string;
  isLoading: boolean;
  isRefreshing: boolean;
  isDemoMode: boolean;
  isUsingDemoData: boolean;
  errorMessage: string | null;
  profile: Profile;
  points: Point[];
  templates: RoutineTemplate[];
  logs: HabitLog[];
  todayLogs: HabitLog[];
  todayProgressPercent: number;
  stats: {
    activeDays: number;
    totalRunKm: number;
    totalFocusHours: number;
  };
  clearError: () => void;
  refreshData: () => Promise<void>;
  toggleLogCompleted: (logId: string) => Promise<void>;
  toggleComplete: (logId: string) => Promise<void>;
  incrementQuantitativeLog: (logId: string) => Promise<void>;
  incrementHabitValue: (logId: string) => Promise<void>;
  addHabitLog: (input: CreateHabitLogInput) => Promise<HabitLog | null>;
  deleteHabitLog: (logId: string) => Promise<void>;
  updateReflectionNote: (logId: string, reflectionNote: string) => Promise<void>;
  updateReflection: (logId: string, reflectionNote: string) => Promise<void>;
  recordFocusSession: (
    minutes: number,
    title: string,
    pointId?: string,
    logId?: string
  ) => Promise<HabitLog | null>;
  recordCardioSession: (
    distanceKm: number,
    durationSeconds: number,
    title?: string,
    routeCoords?: RouteCoord[],
    logId?: string
  ) => Promise<HabitLog | null>;
  togglePointReminder: (pointId: string) => Promise<void>;
  updatePointReminderTime: (pointId: string, time: string) => Promise<void>;
  addPoint: (title: string, reminderTime?: string) => Promise<void>;
  updatePointTitle: (pointId: string, title: string) => Promise<void>;
  deletePoint: (pointId: string) => Promise<void>;
  toggleExamMode: () => Promise<void>;
  getPointTitle: (pointId: string) => string;
  buildMonthlyJournalMarkdown: () => string;
}

const HabitContext = createContext<HabitContextValue | undefined>(undefined);

function createFallbackProfile(userId: string, email: string, fullName?: string): Profile {
  return {
    id: userId,
    full_name: fullName || email.split('@')[0] || 'Mahasiswa',
    major_semester: 'Informatika • Semester 5',
    email,
    avatar_url: null,
    exam_mode: false,
    updated_at: new Date().toISOString(),
  };
}

export function HabitProvider({ children }: { children: React.ReactNode }) {
  const { user, session, isDemoMode } = useAuth();
  const todayDate = getLocalDateString();

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUsingDemoData, setIsUsingDemoData] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [profile, setProfile] = useState<Profile>(DEMO_PROFILE);
  const [points, setPoints] = useState<Point[]>([]);
  const [templates, setTemplates] = useState<RoutineTemplate[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);

  const loadLocalDemoFallback = useCallback((notice?: string | null) => {
    setIsUsingDemoData(true);
    setProfile(DEMO_PROFILE);
    setPoints(DEMO_POINTS);
    setTemplates([]);
    setLogs(DEMO_HABIT_LOGS);
    setErrorMessage(notice ?? null);
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  const syncAllFromSupabase = useCallback(
    async (silent = false) => {
      // 1. Jika pengguna memilih Mode Demo Lokal atau env Supabase belum dikonfigurasi
      if (isDemoMode || !isSupabaseConfigured) {
        loadLocalDemoFallback(null);
        return;
      }

      if (!user) {
        setIsUsingDemoData(false);
        setPoints([]);
        setTemplates([]);
        setLogs([]);
        setErrorMessage(null);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const currentToday = getLocalDateString();
        const todayWeekday = new Date().getDay();

        const [profileRes, pointsRes, templatesRes, logsRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
          supabase
            .from('points')
            .select('*')
            .eq('user_id', user.id)
            .order('sort_order', { ascending: true }),
          supabase
            .from('routine_templates')
            .select('*')
            .eq('user_id', user.id)
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
          supabase
            .from('habit_logs')
            .select('*')
            .eq('user_id', user.id)
            .order('log_date', { ascending: false })
            .order('created_at', { ascending: false }),
        ]);

        if (profileRes.error) throw profileRes.error;
        if (pointsRes.error) throw pointsRes.error;
        if (templatesRes.error) throw templatesRes.error;
        if (logsRes.error) throw logsRes.error;

        const metaName =
          typeof user.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : undefined;
        const dbProfile = profileRes.data as DbProfileRow | null;

        setProfile(
          dbProfile
            ? {
                id: dbProfile.id,
                full_name: dbProfile.full_name,
                major_semester: dbProfile.major_semester,
                email: user.email ?? '',
                avatar_url: dbProfile.avatar_url,
                exam_mode: Boolean(dbProfile.exam_mode),
                updated_at: dbProfile.updated_at,
              }
            : createFallbackProfile(user.id, user.email ?? '', metaName)
        );

        const nextPoints = ((pointsRes.data ?? []) as DbPointRow[]).map(hydratePoint);
        const pointsMap = new Map<string, Point>(nextPoints.map((pt) => [pt.id, pt]));
        const nextTemplates = ((templatesRes.data ?? []) as DbTemplateRow[]).map(
          hydrateTemplate
        );
        let nextLogs = ((logsRes.data ?? []) as DbHabitLogRow[]).map((row) =>
          hydrateLog(row, pointsMap)
        );

        // Sinkronisasi Otomatis Template Rutinitas Berulang untuk hari ini
        const existingTodayTemplateIds = new Set(
          nextLogs
            .filter((l) => l.log_date === currentToday && l.template_id)
            .map((l) => l.template_id as string)
        );

        const missingTemplates = nextTemplates.filter(
          (tpl) =>
            tpl.is_active &&
            tpl.recurrence_days.includes(todayWeekday) &&
            !existingTodayTemplateIds.has(tpl.id) &&
            pointsMap.has(tpl.point_id)
        );

        if (missingTemplates.length > 0) {
          const rowsToInsert = missingTemplates.map((tpl) => ({
            user_id: user.id,
            point_id: tpl.point_id,
            template_id: tpl.id,
            log_date: currentToday,
            content: tpl.content,
            log_type: tpl.log_type,
            target_value: tpl.target_value ?? null,
            current_value: 0,
            step_increment: tpl.step_increment ?? null,
            unit_label: tpl.unit_label ?? null,
            metric_value:
              tpl.target_value && tpl.unit_label
                ? `0 / ${tpl.target_value} ${tpl.unit_label}`
                : 'Terjadwal',
            is_priority: tpl.is_priority,
            is_completed: false,
          }));

          const { data: insertedRows, error: syncErr } = await supabase
            .from('habit_logs')
            .insert(rowsToInsert)
            .select('*');

          if (!syncErr && insertedRows) {
            const hydratedGenerated = (insertedRows as DbHabitLogRow[]).map((row) =>
              hydrateLog(row, pointsMap)
            );
            nextLogs = [...hydratedGenerated, ...nextLogs];
          }
        }

        setIsUsingDemoData(false);
        setPoints(nextPoints);
        setTemplates(nextTemplates);
        setLogs(nextLogs);
      } catch (err) {
        // Fallback otomatis ke data demo lokal bila jaringan lab terputus saat fetch awal
        if (points.length === 0 && logs.length === 0) {
          loadLocalDemoFallback(
            friendlyDbError(
              err,
              'Koneksi internet terputus. Menampilkan data demo lokal sementara.'
            )
          );
          return;
        }
        setErrorMessage(
          friendlyDbError(err, 'Gagal menyinkronkan data dari Supabase. Ketuk Coba Lagi.')
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isDemoMode, user, loadLocalDemoFallback, points.length, logs.length]
  );

  useEffect(() => {
    if (isDemoMode) {
      loadLocalDemoFallback(null);
    } else if (session?.user) {
      syncAllFromSupabase(false);
    } else {
      setIsUsingDemoData(false);
      setPoints([]);
      setTemplates([]);
      setLogs([]);
      setErrorMessage(null);
      setIsLoading(false);
    }
  }, [isDemoMode, session?.user?.id, loadLocalDemoFallback, syncAllFromSupabase]);

  const refreshData = useCallback(async () => {
    if (isDemoMode) {
      setErrorMessage(null);
      return;
    }
    await syncAllFromSupabase(true);
  }, [isDemoMode, syncAllFromSupabase]);

  const clearError = useCallback(() => setErrorMessage(null), []);

  const todayLogs = useMemo(
    () => logs.filter((item) => item.log_date === todayDate),
    [logs, todayDate]
  );

  const todayProgressPercent = useMemo(() => {
    if (todayLogs.length === 0) return 0;
    const sum = todayLogs.reduce((acc, log) => {
      if (log.is_completed) return acc + 1;
      if (log.target_value && log.target_value > 0) {
        return acc + Math.min(1, log.current_value / log.target_value);
      }
      return acc;
    }, 0);
    return Math.round((sum / todayLogs.length) * 100);
  }, [todayLogs]);

  const stats = useMemo(() => {
    const uniqueDays = new Set(
      logs.filter((l) => l.is_completed || l.current_value > 0).map((l) => l.log_date)
    );
    const totalRunKm = logs
      .filter((l) => l.log_type === 'cardio')
      .reduce((sum, l) => sum + (l.current_value || 0), 0);
    const totalFocusSeconds = logs
      .filter((l) => l.log_type === 'timer')
      .reduce((sum, l) => sum + (l.duration_seconds || 0), 0);

    return {
      activeDays: uniqueDays.size,
      totalRunKm: Number(totalRunKm.toFixed(2)),
      totalFocusHours: Number((totalFocusSeconds / 3600).toFixed(1)),
    };
  }, [logs]);

  const toggleLogCompleted = useCallback(
    async (logId: string) => {
      const target = logs.find((item) => item.id === logId);
      if (!target) return;

      const nextCompleted = !target.is_completed;
      const nextCurrent =
        nextCompleted && target.target_value
          ? target.target_value
          : !nextCompleted && target.log_type === 'check' && !target.step_increment
            ? 0
            : target.current_value;

      const nextMetric =
        target.target_value && target.unit_label
          ? `${nextCurrent} / ${target.target_value} ${target.unit_label}`
          : nextCompleted
            ? 'Tuntas'
            : 'Belum selesai';

      const prevSnapshot = logs;

      // Optimistic UI
      setLogs((prev) =>
        prev.map((log) =>
          log.id === logId
            ? {
                ...log,
                is_completed: nextCompleted,
                current_value: nextCurrent,
                metric_value: nextMetric,
                updated_at: new Date().toISOString(),
              }
            : log
        )
      );

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('habit_logs')
          .update({
            is_completed: nextCompleted,
            current_value: nextCurrent,
            metric_value: nextMetric,
          })
          .eq('id', logId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setLogs(prevSnapshot);
        setErrorMessage(friendlyDbError(err, 'Gagal memperbarui status kebiasaan.'));
      }
    },
    [logs, isUsingDemoData, user]
  );

  const incrementQuantitativeLog = useCallback(
    async (logId: string) => {
      const target = logs.find((item) => item.id === logId);
      if (!target || !target.step_increment || !target.target_value) return;

      const nextVal = Math.min(target.target_value, target.current_value + target.step_increment);
      const nextCompleted = nextVal >= target.target_value;
      const nextMetric = `${nextVal} / ${target.target_value} ${target.unit_label ?? ''}`.trim();

      const prevSnapshot = logs;

      // Optimistic UI
      setLogs((prev) =>
        prev.map((log) =>
          log.id === logId
            ? {
                ...log,
                current_value: nextVal,
                is_completed: nextCompleted,
                metric_value: nextMetric,
                updated_at: new Date().toISOString(),
              }
            : log
        )
      );

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('habit_logs')
          .update({
            current_value: nextVal,
            is_completed: nextCompleted,
            metric_value: nextMetric,
          })
          .eq('id', logId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setLogs(prevSnapshot);
        setErrorMessage(friendlyDbError(err, 'Gagal memperbarui progres kuantitatif.'));
      }
    },
    [logs, isUsingDemoData, user]
  );

  const addHabitLog = useCallback(
    async (input: CreateHabitLogInput): Promise<HabitLog | null> => {
      const currentToday = getLocalDateString();
      const targetPointId = input.point_id || points[0]?.id;
      if (!targetPointId) {
        setErrorMessage('Tambahkan minimal satu Titik Rutinitas terlebih dahulu.');
        return null;
      }

      const resolvedMetric =
        input.target_value && input.unit_label
          ? `0 / ${input.target_value} ${input.unit_label}`
          : 'Terjadwal';

      // Jalur lokal (Mode Demo / Offline)
      if (isUsingDemoData || !user) {
        const nowIso = new Date().toISOString();
        let templateId: string | null = null;

        if (input.recurrence_days && input.recurrence_days.length > 0) {
          const localTpl: RoutineTemplate = {
            id: `demo-tpl-${Date.now()}`,
            user_id: DEMO_USER_ID,
            point_id: targetPointId,
            content: input.content.trim(),
            log_type: input.log_type,
            target_value: input.target_value ?? null,
            step_increment: input.step_increment ?? null,
            unit_label: input.unit_label ?? null,
            recurrence_days: input.recurrence_days,
            is_priority: Boolean(input.is_priority),
            is_active: true,
            created_at: nowIso,
          };
          templateId = localTpl.id;
          setTemplates((prev) => [localTpl, ...prev]);
        }

        const localLog: HabitLog = {
          id: `demo-log-${Date.now()}`,
          user_id: DEMO_USER_ID,
          point_id: targetPointId,
          template_id: templateId,
          log_date: currentToday,
          time_slot:
            input.time_slot?.trim() ||
            points.find((p) => p.id === targetPointId)?.reminder_time ||
            '09:00',
          content: input.content.trim(),
          reflection_note: input.reflection_note?.trim() || null,
          log_type: input.log_type,
          target_value: input.target_value ?? (input.log_type === 'check' ? 1 : null),
          current_value: 0,
          step_increment: input.step_increment ?? null,
          unit_label: input.unit_label ?? null,
          duration_seconds: null,
          metric_value: resolvedMetric,
          route_coords: null,
          is_priority: Boolean(input.is_priority),
          is_completed: false,
          created_at: nowIso,
          updated_at: nowIso,
        };

        setLogs((prev) => {
          const cleared = input.is_priority
            ? prev.map((item) =>
                item.log_date === currentToday ? { ...item, is_priority: false } : item
              )
            : prev;
          return [localLog, ...cleared];
        });
        return localLog;
      }

      try {
        let createdTemplateId: string | null = null;

        if (input.recurrence_days && input.recurrence_days.length > 0) {
          const { data: tplData, error: tplErr } = await supabase
            .from('routine_templates')
            .insert({
              user_id: user.id,
              point_id: targetPointId,
              content: input.content.trim(),
              log_type: input.log_type,
              target_value: input.target_value ?? null,
              step_increment: input.step_increment ?? null,
              unit_label: input.unit_label ?? null,
              recurrence_days: input.recurrence_days,
              is_priority: Boolean(input.is_priority),
              is_active: true,
            })
            .select('*')
            .single();

          if (tplErr) throw tplErr;
          if (tplData) {
            const hydratedTpl = hydrateTemplate(tplData as DbTemplateRow);
            createdTemplateId = hydratedTpl.id;
            setTemplates((prev) => [hydratedTpl, ...prev]);
          }
        }

        if (input.is_priority) {
          await supabase
            .from('habit_logs')
            .update({ is_priority: false })
            .eq('user_id', user.id)
            .eq('log_date', currentToday)
            .eq('is_priority', true);
        }

        const { data: logData, error: logErr } = await supabase
          .from('habit_logs')
          .insert({
            user_id: user.id,
            point_id: targetPointId,
            template_id: createdTemplateId,
            log_date: currentToday,
            content: input.content.trim(),
            reflection_note: input.reflection_note?.trim() || null,
            log_type: input.log_type,
            target_value: input.target_value ?? (input.log_type === 'check' ? 1 : null),
            current_value: 0,
            step_increment: input.step_increment ?? null,
            unit_label: input.unit_label ?? null,
            metric_value: resolvedMetric,
            is_priority: Boolean(input.is_priority),
            is_completed: false,
          })
          .select('*')
          .single();

        if (logErr) throw logErr;

        const pointsMap = new Map<string, Point>(points.map((pt) => [pt.id, pt]));
        const hydrated = hydrateLog(
          logData as DbHabitLogRow,
          pointsMap,
          input.time_slot?.trim() || undefined
        );

        setLogs((prev) => {
          const cleared = input.is_priority
            ? prev.map((item) =>
                item.log_date === currentToday ? { ...item, is_priority: false } : item
              )
            : prev;
          return [hydrated, ...cleared];
        });

        return hydrated;
      } catch (err) {
        setErrorMessage(friendlyDbError(err, 'Gagal menyimpan catatan baru ke Supabase.'));
        return null;
      }
    },
    [isUsingDemoData, user, points]
  );

  const deleteHabitLog = useCallback(
    async (logId: string) => {
      const prevSnapshot = logs;
      setLogs((prev) => prev.filter((item) => item.id !== logId));

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('habit_logs')
          .delete()
          .eq('id', logId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setLogs(prevSnapshot);
        setErrorMessage(friendlyDbError(err, 'Gagal menghapus catatan kebiasaan.'));
      }
    },
    [logs, isUsingDemoData, user]
  );

  const updateReflectionNote = useCallback(
    async (logId: string, reflectionNote: string) => {
      const cleaned = reflectionNote.trim() || null;
      const prevSnapshot = logs;

      setLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, reflection_note: cleaned } : l))
      );

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('habit_logs')
          .update({ reflection_note: cleaned })
          .eq('id', logId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setLogs(prevSnapshot);
        setErrorMessage(friendlyDbError(err, 'Gagal menyimpan catatan refleksi.'));
      }
    },
    [logs, isUsingDemoData, user]
  );

  const recordFocusSession = useCallback(
    async (
      minutes: number,
      title: string,
      pointId?: string,
      logId?: string
    ): Promise<HabitLog | null> => {
      const safeMinutes = Math.max(1, Math.round(minutes));
      const addedSeconds = safeMinutes * 60;
      const pointsMap = new Map<string, Point>(points.map((pt) => [pt.id, pt]));
      const existing = logId ? logs.find((item) => item.id === logId) : undefined;
      const resolvedPointId =
        pointId && pointsMap.has(pointId)
          ? pointId
          : points.find((pt) => pt.title.toLowerCase().includes('siang'))?.id ||
            points[0]?.id;

      if (!resolvedPointId) return null;

      // Jalur lokal (Mode Demo / Offline)
      if (isUsingDemoData || !user) {
        const nowIso = new Date().toISOString();
        if (existing) {
          const nextDuration = (existing.duration_seconds ?? 0) + addedSeconds;
          const updated: HabitLog = {
            ...existing,
            current_value: existing.target_value
              ? Math.min(existing.target_value, existing.current_value + safeMinutes)
              : safeMinutes,
            duration_seconds: nextDuration,
            metric_value: `${Math.round(nextDuration / 60)} mnt`,
            reflection_note:
              existing.reflection_note ||
              `Sesi fokus selesai selama ${safeMinutes} menit tanpa distraksi.`,
            is_completed: true,
            updated_at: nowIso,
          };
          setLogs((prev) => prev.map((item) => (item.id === existing.id ? updated : item)));
          return updated;
        }

        const created: HabitLog = {
          id: `demo-focus-${Date.now()}`,
          user_id: DEMO_USER_ID,
          point_id: resolvedPointId,
          template_id: null,
          log_date: getLocalDateString(),
          time_slot: '14:00',
          content: title.trim() || 'Sesi Fokus Belajar',
          reflection_note: `Sesi fokus selesai selama ${safeMinutes} menit tanpa distraksi.`,
          log_type: 'timer',
          target_value: safeMinutes,
          current_value: safeMinutes,
          step_increment: null,
          unit_label: 'mnt',
          duration_seconds: addedSeconds,
          metric_value: `${safeMinutes} mnt`,
          route_coords: null,
          is_priority: false,
          is_completed: true,
          created_at: nowIso,
          updated_at: nowIso,
        };
        setLogs((prev) => [created, ...prev]);
        return created;
      }

      try {
        if (existing) {
          const nextDuration = (existing.duration_seconds ?? 0) + addedSeconds;
          const nextCurrent = existing.target_value
            ? Math.min(existing.target_value, existing.current_value + safeMinutes)
            : safeMinutes;
          const nextMetric = `${Math.round(nextDuration / 60)} mnt`;
          const nextNote =
            existing.reflection_note ||
            `Sesi fokus selesai selama ${safeMinutes} menit tanpa distraksi.`;

          const { data, error } = await supabase
            .from('habit_logs')
            .update({
              current_value: nextCurrent,
              duration_seconds: nextDuration,
              metric_value: nextMetric,
              reflection_note: nextNote,
              is_completed: true,
            })
            .eq('id', existing.id)
            .eq('user_id', user.id)
            .select('*')
            .single();

          if (error) throw error;
          const updated = hydrateLog(data as DbHabitLogRow, pointsMap, existing.time_slot);
          setLogs((prev) => prev.map((item) => (item.id === existing.id ? updated : item)));
          return updated;
        }

        const { data, error } = await supabase
          .from('habit_logs')
          .insert({
            user_id: user.id,
            point_id: resolvedPointId,
            log_date: getLocalDateString(),
            content: title.trim() || 'Sesi Fokus Belajar',
            reflection_note: `Sesi fokus selesai selama ${safeMinutes} menit tanpa distraksi.`,
            log_type: 'timer',
            target_value: safeMinutes,
            current_value: safeMinutes,
            unit_label: 'mnt',
            duration_seconds: addedSeconds,
            metric_value: `${safeMinutes} mnt`,
            is_priority: false,
            is_completed: true,
          })
          .select('*')
          .single();

        if (error) throw error;
        const created = hydrateLog(data as DbHabitLogRow, pointsMap);
        setLogs((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        setErrorMessage(friendlyDbError(err, 'Sesi fokus belum berhasil disimpan ke server.'));
        return null;
      }
    },
    [isUsingDemoData, user, points, logs]
  );

  const recordCardioSession = useCallback(
    async (
      distanceKm: number,
      durationSeconds: number,
      title = 'Jogging Kampus',
      routeCoords?: RouteCoord[],
      logId?: string
    ): Promise<HabitLog | null> => {
      const safeDist = Number(Math.max(0, distanceKm).toFixed(2));
      const safeDur = Math.max(1, Math.round(durationSeconds));
      const paceSec = safeDist >= 0.01 ? Math.round(safeDur / safeDist) : 0;
      const paceMin = Math.floor(paceSec / 60);
      const paceRem = paceSec % 60;
      const paceStr =
        safeDist >= 0.01 ? `${paceMin}:${String(paceRem).padStart(2, '0')}/km` : '0:00/km';
      const metricValue = `${safeDist.toFixed(2)} km • ${paceStr}`;
      const resolvedRoute = routeCoords && routeCoords.length >= 2 ? routeCoords : null;

      const pointsMap = new Map<string, Point>(points.map((pt) => [pt.id, pt]));
      const existing = logId ? logs.find((item) => item.id === logId) : undefined;
      const resolvedPointId =
        points.find(
          (pt) =>
            pt.title.toLowerCase().includes('sore') ||
            pt.title.toLowerCase().includes('olahraga')
        )?.id || points[0]?.id;

      if (!resolvedPointId) return null;

      // Jalur lokal (Mode Demo / Offline)
      if (isUsingDemoData || !user) {
        const nowIso = new Date().toISOString();
        if (existing) {
          const updated: HabitLog = {
            ...existing,
            current_value: safeDist,
            duration_seconds: safeDur,
            metric_value: metricValue,
            route_coords: resolvedRoute ?? existing.route_coords,
            is_completed: true,
            updated_at: nowIso,
          };
          setLogs((prev) => prev.map((item) => (item.id === existing.id ? updated : item)));
          return updated;
        }

        const created: HabitLog = {
          id: `demo-cardio-${Date.now()}`,
          user_id: DEMO_USER_ID,
          point_id: resolvedPointId,
          template_id: null,
          log_date: getLocalDateString(),
          time_slot: '17:00',
          content: title.trim() || 'Jogging Kampus',
          reflection_note: 'Direkam melalui pelacak kardio Strava-Lite.',
          log_type: 'cardio',
          target_value: 5,
          current_value: safeDist,
          step_increment: null,
          unit_label: 'km',
          duration_seconds: safeDur,
          metric_value: metricValue,
          route_coords: resolvedRoute,
          is_priority: false,
          is_completed: true,
          created_at: nowIso,
          updated_at: nowIso,
        };
        setLogs((prev) => [created, ...prev]);
        return created;
      }

      try {
        if (existing) {
          const { data, error } = await supabase
            .from('habit_logs')
            .update({
              current_value: safeDist,
              duration_seconds: safeDur,
              metric_value: metricValue,
              route_coords: resolvedRoute ?? existing.route_coords,
              is_completed: true,
            })
            .eq('id', existing.id)
            .eq('user_id', user.id)
            .select('*')
            .single();

          if (error) throw error;
          const updated = hydrateLog(data as DbHabitLogRow, pointsMap, existing.time_slot);
          setLogs((prev) => prev.map((item) => (item.id === existing.id ? updated : item)));
          return updated;
        }

        const { data, error } = await supabase
          .from('habit_logs')
          .insert({
            user_id: user.id,
            point_id: resolvedPointId,
            log_date: getLocalDateString(),
            content: title.trim() || 'Jogging Kampus',
            reflection_note: 'Direkam melalui pelacak kardio Strava-Lite.',
            log_type: 'cardio',
            target_value: 5,
            current_value: safeDist,
            unit_label: 'km',
            duration_seconds: safeDur,
            metric_value: metricValue,
            route_coords: resolvedRoute,
            is_priority: false,
            is_completed: true,
          })
          .select('*')
          .single();

        if (error) throw error;
        const created = hydrateLog(data as DbHabitLogRow, pointsMap);
        setLogs((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        setErrorMessage(friendlyDbError(err, 'Sesi kardio belum berhasil disimpan ke server.'));
        return null;
      }
    },
    [isUsingDemoData, user, points, logs]
  );

  const togglePointReminder = useCallback(
    async (pointId: string) => {
      const target = points.find((pt) => pt.id === pointId);
      if (!target) return;

      const nextEnabled = !target.reminder_enabled;
      const prevPoints = points;

      setPoints((prev) =>
        prev.map((pt) =>
          pt.id === pointId ? { ...pt, reminder_enabled: nextEnabled } : pt
        )
      );

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('points')
          .update({ reminder_enabled: nextEnabled })
          .eq('id', pointId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setPoints(prevPoints);
        setErrorMessage(friendlyDbError(err, 'Gagal memperbarui status pengingat.'));
      }
    },
    [points, isUsingDemoData, user]
  );

  const updatePointReminderTime = useCallback(
    async (pointId: string, time: string) => {
      const cleanTime = formatTimeShort(time) || '07:00';
      const prevPoints = points;

      setPoints((prev) =>
        prev.map((pt) => (pt.id === pointId ? { ...pt, reminder_time: cleanTime } : pt))
      );

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('points')
          .update({ reminder_time: `${cleanTime}:00` })
          .eq('id', pointId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setPoints(prevPoints);
        setErrorMessage(friendlyDbError(err, 'Gagal menyimpan jam pengingat.'));
      }
    },
    [points, isUsingDemoData, user]
  );

  const addPoint = useCallback(
    async (title: string, reminderTime = '19:00') => {
      const trimmed = title.trim();
      if (!trimmed) return;

      const cleanTime = formatTimeShort(reminderTime) || '19:00';
      const nextOrder = points.reduce((max, pt) => Math.max(max, pt.sort_order), 0) + 1;

      if (isUsingDemoData || !user) {
        const localPoint: Point = {
          id: `demo-pt-${Date.now()}`,
          user_id: DEMO_USER_ID,
          title: trimmed,
          accent_color: '#122B55',
          sort_order: nextOrder,
          reminder_time: cleanTime,
          reminder_enabled: true,
          created_at: new Date().toISOString(),
        };
        setPoints((prev) => [...prev, localPoint]);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('points')
          .insert({
            user_id: user.id,
            title: trimmed,
            accent_color: '#122B55',
            sort_order: nextOrder,
            reminder_time: `${cleanTime}:00`,
            reminder_enabled: true,
          })
          .select('*')
          .single();

        if (error) throw error;

        if (data) {
          setPoints((prev) => [...prev, hydratePoint(data as DbPointRow)]);
        }
      } catch (err) {
        setErrorMessage(friendlyDbError(err, 'Gagal menambahkan Titik Rutinitas baru.'));
      }
    },
    [isUsingDemoData, user, points]
  );

  const updatePointTitle = useCallback(
    async (pointId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;

      const prevPoints = points;
      setPoints((prev) =>
        prev.map((pt) => (pt.id === pointId ? { ...pt, title: trimmed } : pt))
      );

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('points')
          .update({ title: trimmed })
          .eq('id', pointId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setPoints(prevPoints);
        setErrorMessage(friendlyDbError(err, 'Gagal mengubah nama Titik Rutinitas.'));
      }
    },
    [points, isUsingDemoData, user]
  );

  const deletePoint = useCallback(
    async (pointId: string) => {
      if (points.length <= 1) return;

      const prevPoints = points;
      const prevLogs = logs;
      const prevTemplates = templates;

      setPoints((prev) => prev.filter((pt) => pt.id !== pointId));
      setLogs((prev) => prev.filter((l) => l.point_id !== pointId));
      setTemplates((prev) => prev.filter((t) => t.point_id !== pointId));

      if (isUsingDemoData || !user) return;

      try {
        const { error } = await supabase
          .from('points')
          .delete()
          .eq('id', pointId)
          .eq('user_id', user.id);

        if (error) throw error;
      } catch (err) {
        setPoints(prevPoints);
        setLogs(prevLogs);
        setTemplates(prevTemplates);
        setErrorMessage(friendlyDbError(err, 'Gagal menghapus Titik Rutinitas.'));
      }
    },
    [points, logs, templates, isUsingDemoData, user]
  );

  const toggleExamMode = useCallback(async () => {
    const nextExamMode = !profile.exam_mode;
    const prevProfile = profile;

    setProfile((prev) => ({
      ...prev,
      exam_mode: nextExamMode,
      updated_at: new Date().toISOString(),
    }));

    if (isUsingDemoData || !user) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ exam_mode: nextExamMode })
        .eq('id', user.id);

      if (error) throw error;
    } catch (err) {
      setProfile(prevProfile);
      setErrorMessage(friendlyDbError(err, 'Gagal memperbarui Mode Pekan Ujian.'));
    }
  }, [isUsingDemoData, user, profile]);

  const getPointTitle = useCallback(
    (pointId: string) => {
      return points.find((pt) => pt.id === pointId)?.title ?? 'Titik Rutinitas';
    },
    [points]
  );

  const buildMonthlyJournalMarkdown = useCallback(() => {
    const completedLogs = logs.filter((l) => l.is_completed);
    const pointLines = points
      .map((pt) => {
        const ptLogs = logs.filter((l) => l.point_id === pt.id);
        const doneCount = ptLogs.filter((l) => l.is_completed).length;
        const pct = ptLogs.length > 0 ? Math.round((doneCount / ptLogs.length) * 100) : 0;
        return `- **${pt.title}**: ${doneCount}/${ptLogs.length} catatan tuntas (${pct}%)`;
      })
      .join('\n');

    const recentLines = completedLogs
      .slice(0, 5)
      .map(
        (l) =>
          `- [${l.log_date}] ${l.content} (${l.metric_value ?? 'Tuntas'})${
            l.reflection_note ? ` — "${l.reflection_note}"` : ''
          }`
      )
      .join('\n');

    return [
      '# Rekap Jurnal — HabitTracker V1.5',
      '',
      `- **Mahasiswa**: ${profile.full_name}`,
      `- **Akademik**: ${profile.major_semester}`,
      `- **Mode Aktif**: ${profile.exam_mode ? 'Mode Pekan Ujian (UTS/UAS)' : 'Reguler'}`,
      `- **Tanggal Ekspor**: ${todayDate}`,
      '',
      '## Statistik Kumulatif',
      `- **Hari Aktif**: ${stats.activeDays} hari`,
      `- **Total Lari**: ${stats.totalRunKm.toFixed(2)} km`,
      `- **Jam Fokus**: ${stats.totalFocusHours} jam`,
      `- **Template Berulang Aktif**: ${templates.filter((t) => t.is_active).length} template`,
      '',
      '## Ringkasan per Titik Rutinitas',
      pointLines || '- Belum ada titik rutinitas.',
      '',
      '## Aktivitas Tuntas Terbaru',
      recentLines || '- Belum ada aktivitas selesai.',
    ].join('\n');
  }, [logs, points, profile, stats, templates, todayDate]);

  const value = useMemo<HabitContextValue>(
    () => ({
      todayDate,
      isLoading,
      isRefreshing,
      isDemoMode,
      isUsingDemoData,
      errorMessage,
      profile,
      points,
      templates,
      logs,
      todayLogs,
      todayProgressPercent,
      stats,
      clearError,
      refreshData,
      toggleLogCompleted,
      toggleComplete: toggleLogCompleted,
      incrementQuantitativeLog,
      incrementHabitValue: incrementQuantitativeLog,
      addHabitLog,
      deleteHabitLog,
      updateReflectionNote,
      updateReflection: updateReflectionNote,
      recordFocusSession,
      recordCardioSession,
      togglePointReminder,
      updatePointReminderTime,
      addPoint,
      updatePointTitle,
      deletePoint,
      toggleExamMode,
      getPointTitle,
      buildMonthlyJournalMarkdown,
    }),
    [
      todayDate,
      isLoading,
      isRefreshing,
      isDemoMode,
      isUsingDemoData,
      errorMessage,
      profile,
      points,
      templates,
      logs,
      todayLogs,
      todayProgressPercent,
      stats,
      clearError,
      refreshData,
      toggleLogCompleted,
      incrementQuantitativeLog,
      addHabitLog,
      deleteHabitLog,
      updateReflectionNote,
      recordFocusSession,
      recordCardioSession,
      togglePointReminder,
      updatePointReminderTime,
      addPoint,
      updatePointTitle,
      deletePoint,
      toggleExamMode,
      getPointTitle,
      buildMonthlyJournalMarkdown,
    ]
  );

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
}

export function useHabits() {
  const ctx = useContext(HabitContext);
  if (!ctx) {
    throw new Error('useHabits must be used inside a HabitProvider');
  }
  return ctx;
}

export const useHabit = useHabits;
