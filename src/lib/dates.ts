/** Tiện ích ngày tháng theo múi giờ địa phương (định dạng YYYY-MM-DD). */

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(now: Date = new Date()): string {
  return toDayKey(now);
}

/** Chuyển 'YYYY-MM-DD' thành Date lúc 12:00 giờ địa phương (tránh lệch múi giờ/DST). */
export function parseDayKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function addDays(key: string, days: number): string {
  const date = parseDayKey(key);
  date.setDate(date.getDate() + days);
  return toDayKey(date);
}

/** Số ngày từ a đến b (b - a). */
export function diffDays(a: string, b: string): number {
  const ms = parseDayKey(b).getTime() - parseDayKey(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function isValidDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toDayKey(parseDayKey(value)) === value;
}
