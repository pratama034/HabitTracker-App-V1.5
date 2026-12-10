import { HabitLog, HabitStatusLabel } from '../types/habit';

/**
 * Custom function formatter: menentukan status teks kebiasaan
 * berdasarkan kondisi selesai dan nilai progres saat ini.
 */
export function formatHabitStatusLabel(habit: HabitLog): HabitStatusLabel {
  if (habit.is_completed) return 'Selesai';
  if (habit.current_value > 0) return 'Berjalan';
  return 'Belum Mulai';
}

/**
 * Custom function formatter: merangkum durasi detik menjadi format menit/jam ringkas.
 */
export function formatMinutesSummary(durationSeconds?: number | null): string {
  if (!durationSeconds || durationSeconds <= 0) return '0 mnt';
  const totalMinutes = Math.round(durationSeconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} mnt`;
  const hours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  return remMinutes > 0 ? `${hours} j ${remMinutes} mnt` : `${hours} jam`;
}

/**
 * Custom function formatter: menghasilkan kalimat ringkasan capaian harian.
 */
export function formatDailyProgressCopy(totalCount: number, percent: number): string {
  if (totalCount === 0) {
    return 'Belum ada rutinitas terjadwal hari ini. Mulai dengan tombol +.';
  }
  if (percent >= 100) {
    return 'Semua target harianmu sudah tuntas hari ini.';
  }
  if (percent >= 70) {
    return 'Kamu sudah menyelesaikan sebagian besar target.';
  }
  return 'Satu blok waktu selesai sudah cukup untuk menjaga ritme.';
}
