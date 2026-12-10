import { RouteCoord } from '../types/habit';

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Menghitung jarak antara dua koordinat GPS dalam kilometer menggunakan rumus Haversine.
 */
export function haversineDistanceKm(a: RouteCoord, b: RouteCoord): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);

  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatPacePerKm(totalSeconds: number, distanceKm: number): string {
  if (distanceKm < 0.01 || totalSeconds <= 0) return '0:00 /km';
  const secPerKm = Math.round(totalSeconds / distanceKm);
  const clamped = Math.min(secPerKm, 59 * 60 + 59);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export interface NormalizedSvgRoute {
  pointsAttr: string;
  start: { x: number; y: number } | null;
  end: { x: number; y: number } | null;
}

/**
 * Mengonversi array koordinat GPS (latitude, longitude) menjadi string `points`
 * untuk komponen `<Polyline>` SVG dengan padding yang proporsional.
 */
export function normalizeRouteToSvg(
  coords: RouteCoord[],
  width: number,
  height: number,
  padding = 18
): NormalizedSvgRoute {
  if (!coords || coords.length < 2) {
    return { pointsAttr: '', start: null, end: null };
  }

  let minLat = coords[0].latitude;
  let maxLat = coords[0].latitude;
  let minLon = coords[0].longitude;
  let maxLon = coords[0].longitude;

  for (const pt of coords) {
    if (pt.latitude < minLat) minLat = pt.latitude;
    if (pt.latitude > maxLat) maxLat = pt.latitude;
    if (pt.longitude < minLon) minLon = pt.longitude;
    if (pt.longitude > maxLon) maxLon = pt.longitude;
  }

  const latSpan = Math.max(maxLat - minLat, 0.0004);
  const lonSpan = Math.max(maxLon - minLon, 0.0004);

  const usableW = Math.max(10, width - padding * 2);
  const usableH = Math.max(10, height - padding * 2);
  const scale = Math.min(usableW / lonSpan, usableH / latSpan);

  const renderedW = lonSpan * scale;
  const renderedH = latSpan * scale;
  const offsetX = padding + (usableW - renderedW) / 2;
  const offsetY = padding + (usableH - renderedH) / 2;

  const mapped = coords.map((pt) => {
    const x = offsetX + (pt.longitude - minLon) * scale;
    // Latitude lebih besar = lebih ke utara (y SVG lebih kecil)
    const y = offsetY + (maxLat - pt.latitude) * scale;
    return {
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
    };
  });

  return {
    pointsAttr: mapped.map((p) => `${p.x},${p.y}`).join(' '),
    start: mapped[0],
    end: mapped[mapped.length - 1],
  };
}

/**
 * Jalur koordinat lintasan kampus realistis untuk fallback simulasi
 * ketika perangkat/emulator/web tidak menyediakan sinyal GPS langsung.
 */
export const CAMPUS_SIMULATION_LOOP: RouteCoord[] = [
  { latitude: -6.8915, longitude: 107.6102 },
  { latitude: -6.8911, longitude: 107.6109 },
  { latitude: -6.8906, longitude: 107.6117 },
  { latitude: -6.8902, longitude: 107.6126 },
  { latitude: -6.8907, longitude: 107.6134 },
  { latitude: -6.8914, longitude: 107.6139 },
  { latitude: -6.8922, longitude: 107.6142 },
  { latitude: -6.8930, longitude: 107.6138 },
  { latitude: -6.8936, longitude: 107.6130 },
  { latitude: -6.8939, longitude: 107.6120 },
  { latitude: -6.8935, longitude: 107.6111 },
  { latitude: -6.8928, longitude: 107.6104 },
  { latitude: -6.8921, longitude: 107.6100 },
  { latitude: -6.8915, longitude: 107.6102 },
];
