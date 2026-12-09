// The API stores UTC; the app always shows Europe/London so daylight saving never shifts a visit (NFR-15).
const ZONE = 'Europe/London';

const timeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const dateFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const dayKeyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE });

export const formatTime = (iso: string): string => timeFmt.format(new Date(iso));
export const formatDate = (iso: string): string => dateFmt.format(new Date(iso));

/** YYYY-MM-DD of the instant in Europe/London, for grouping visits by day. */
export const londonDayKey = (iso: string | Date): string => dayKeyFmt.format(new Date(iso));
