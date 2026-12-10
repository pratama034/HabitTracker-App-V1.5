const DAY_NAMES_FULL = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const DAY_NAMES_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTH_NAMES_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/**
 * Mengembalikan string tanggal lokal 'YYYY-MM-DD' tanpa pergeseran zona waktu UTC.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Mendapatkan hari Senin pada minggu yang memuat `baseDate`.
 */
export function getMondayOfWeek(baseDate: Date): Date {
  const day = baseDate.getDay(); // 0=Min .. 6=Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDays(baseDate, diffToMonday);
}

export interface CalendarDayItem {
  date: string;
  short: string;
  num: string;
  fullLabel: string;
}

export function buildWeekDays(mondayDate: Date): {
  monthLabel: string;
  days: CalendarDayItem[];
  startDate: string;
  endDate: string;
} {
  const days: CalendarDayItem[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(mondayDate, i);
    const dayIdx = d.getDay();
    const dateNum = String(d.getDate()).padStart(2, '0');
    days.push({
      date: getLocalDateString(d),
      short: DAY_NAMES_SHORT[dayIdx],
      num: dateNum,
      fullLabel: `${DAY_NAMES_FULL[dayIdx]}, ${dateNum} ${MONTH_NAMES_SHORT[d.getMonth()]}`,
    });
  }

  // Ambil bulan dari hari Rabu agar perpindahan antar bulan terasa wajar
  const mid = addDays(mondayDate, 2);
  const monthLabel = `${MONTH_NAMES_FULL[mid.getMonth()]} ${mid.getFullYear()}`;

  return {
    monthLabel,
    days,
    startDate: days[0].date,
    endDate: days[6].date,
  };
}

export function formatIndonesianTodayHeader(date: Date = new Date()): string {
  const dayName = DAY_NAMES_FULL[date.getDay()];
  const dayNum = String(date.getDate()).padStart(2, '0');
  const monthShort = MONTH_NAMES_SHORT[date.getMonth()];
  const year = date.getFullYear();
  const hour = date.getHours();
  const period =
    hour < 11
      ? 'Pagi Sebelum Kuliah'
      : hour < 15
        ? 'Sela Jadwal Siang'
        : hour < 19
          ? 'Sore & Olahraga'
          : 'Malam Istirahat';

  return `${dayName}, ${dayNum} ${monthShort} ${year} • ${period}`;
}

export function formatTimeShort(timeVal: string | null | undefined): string | null {
  if (!timeVal) return null;
  const match = timeVal.match(/\d{2}:\d{2}/);
  return match ? match[0] : null;
}

export function extractLocalHHMM(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return '09:00';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '09:00';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
