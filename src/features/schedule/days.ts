import type { CaregiverShift } from '@/api/shifts';
import { formatDate, formatTime, londonDayKey } from '@/lib/time';

/** Calendar arithmetic on a YYYY-MM-DD key. Done in UTC, where every day has 24 hours. */
function nextDayKey(key: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function dayTitle(key: string, now: Date): string {
  const today = londonDayKey(now);
  const date = formatDate(`${key}T12:00:00Z`);
  if (key === today) return `Today, ${date}`;
  if (key === nextDayKey(today)) return `Tomorrow, ${date}`;
  return date;
}

/** Visits under the London day they start on, keeping the API's soonest-first order. */
export function groupByDay(shifts: CaregiverShift[], now: Date) {
  const days = new Map<string, Map<number, CaregiverShift>>();
  for (const shift of shifts) {
    const key = londonDayKey(shift.starts_at);
    const day = days.get(key) ?? new Map<number, CaregiverShift>();
    days.set(key, day.set(shift.id, shift));
  }
  return [...days].map(([key, day]) => ({
    key,
    title: dayTitle(key, now),
    data: [...day.values()],
  }));
}

export function visitTimes(shift: Pick<CaregiverShift, 'starts_at' | 'ends_at'>): string {
  const range = `${formatTime(shift.starts_at)} to ${formatTime(shift.ends_at)}`;
  return londonDayKey(shift.starts_at) === londonDayKey(shift.ends_at)
    ? range
    : `${range}, ${formatDate(shift.ends_at)}`;
}
