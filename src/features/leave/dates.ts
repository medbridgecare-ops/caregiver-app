import { londonDayKey } from '@/lib/time';

/** "24/12/2026" to "2026-12-24". Null if it is not a real calendar date. */
export function parseUkDate(input: string): string | null {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(input.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

type Errors = { starts_on?: string; ends_on?: string };

/** Catches what can be known on the phone. Overlapping leave is the backend's call. */
export function checkLeaveDates(from: string, to: string, now = new Date()) {
  const starts_on = parseUkDate(from);
  const ends_on = parseUkDate(to);
  const errors: Errors = {};
  if (!starts_on) errors.starts_on = 'Enter a date like 24/12/2026.';
  else if (starts_on < londonDayKey(now))
    errors.starts_on = 'The first day must be today or later.';
  if (!ends_on) errors.ends_on = 'Enter a date like 24/12/2026.';
  else if (starts_on && ends_on < starts_on)
    errors.ends_on = 'The last day must be the same as the first day or later.';
  return { starts_on, ends_on, errors };
}

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const day = (iso: string) => fmt.format(new Date(`${iso}T12:00:00Z`));

export const leaveRange = (starts: string, ends: string) =>
  starts === ends ? day(starts) : `${day(starts)} to ${day(ends)}`;
