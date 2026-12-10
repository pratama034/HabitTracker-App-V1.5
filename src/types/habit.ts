export type LogType = 'check' | 'timer' | 'cardio';

export type HabitStatusLabel = 'Selesai' | 'Berjalan' | 'Belum Mulai';

export interface RouteCoord {
  latitude: number;
  longitude: number;
}

export interface Profile {
  readonly id: string;
  full_name: string;
  major_semester: string;
  email: string;
  avatar_url?: string | null;
  exam_mode: boolean;
  updated_at?: string;
}

export interface Point {
  readonly id: string;
  user_id: string;
  title: string;
  accent_color: string;
  sort_order: number;
  reminder_time?: string | null; // Format HH:mm
  reminder_enabled: boolean;
  created_at?: string;
}

export interface RoutineTemplate {
  readonly id: string;
  user_id: string;
  point_id: string;
  content: string;
  log_type: LogType;
  target_value?: number | null;
  step_increment?: number | null;
  unit_label?: string | null;
  recurrence_days: number[]; // 0=Min .. 6=Sab
  is_priority: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface HabitLog {
  readonly id: string;
  user_id: string;
  point_id: string;
  template_id?: string | null;
  log_date: string; // YYYY-MM-DD
  time_slot?: string; // e.g., "07:00–08:00"
  content: string;
  reflection_note?: string | null;
  log_type: LogType;
  target_value?: number | null;
  current_value: number;
  step_increment?: number | null;
  unit_label?: string | null;
  duration_seconds?: number | null;
  metric_value?: string | null;
  route_coords?: RouteCoord[] | null;
  is_priority: boolean;
  is_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateHabitLogInput {
  point_id: string;
  content: string;
  log_type: LogType;
  time_slot?: string;
  target_value?: number | null;
  step_increment?: number | null;
  unit_label?: string | null;
  is_priority?: boolean;
  recurrence_days?: number[];
  reflection_note?: string | null;
}
