import { formatDate, londonDayKey } from '@/lib/time';

/** Calendar arithmetic on a YYYY-MM-DD key, done at midday UTC so clock changes cannot move it. */
function addDays(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The Monday of the London week, moved by `offset` weeks. */
export function weekStart(now: Date, offset = 0): string {
  const today = londonDayKey(now);
  const sinceMonday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(today, offset * 7 - sinceMonday);
}

export const weekRange = (monday: string) =>
  `${formatDate(`${monday}T12:00:00Z`)} to ${formatDate(`${addDays(monday, 6)}T12:00:00Z`)}`;

export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
