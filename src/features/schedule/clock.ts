import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { clock, type CaregiverShift, type ClockAction } from '@/api/shifts';
import { currentLocation } from './location';

const HOUR_MS = 60 * 60 * 1000;

/** Which button to offer. The backend enforces the window; this only avoids dead buttons. */
export function clockActionFor(shift: CaregiverShift, now: Date): ClockAction | null {
  if (shift.clocked_out_at) return null;
  if (shift.clocked_in_at) return 'clock-out';
  const t = now.getTime();
  return t >= Date.parse(shift.starts_at) - HOUR_MS && t < Date.parse(shift.ends_at)
    ? 'clock-in'
    : null;
}

/** The current time, refreshed so Clock in appears without the caregiver doing anything. */
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

export function useClock() {
  const client = useQueryClient();
  return useMutation({
    // Don't let a mutation paused while offline fire later with a stale time and place:
    // fail now and let the caregiver retry.
    networkMode: 'always',
    mutationFn: async ({ id, action }: { id: number; action: ClockAction }) => {
      const location = await currentLocation();
      await clock(id, action, location);
      return { action, located: location !== null };
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['shifts'] }),
  });
}
