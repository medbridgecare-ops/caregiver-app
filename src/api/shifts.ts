import { api } from './client';
import type { PageMeta } from './patients';

export type CaregiverShift = {
  id: number;
  patient: { id: number; full_legal_name: string; preferred_name: string | null };
  starts_at: string;
  ends_at: string;
  status: 'planned' | 'in_progress' | 'completed';
  /** The caller's own clock-in and clock-out. */
  clocked_in_at: string | null;
  clocked_out_at: string | null;
};

export async function listShifts(page: number, signal?: AbortSignal) {
  const res = await api<CaregiverShift[]>('/caregiver/shifts', {
    query: { page, per_page: 20 },
    signal,
  });
  return { shifts: res.data, meta: res.meta as unknown as PageMeta };
}

/** Where the phone was when the caregiver tapped. Left out entirely if there is no fix. */
export type ClockLocation = { latitude: number; longitude: number; accuracy?: number };

export type ClockState = {
  shift_id: number;
  clocked_in_at: string;
  clocked_out_at: string | null;
};

export type ClockAction = 'clock-in' | 'clock-out';

/** The time is the server's. Repeating either action returns the first one recorded. */
export const clock = async (id: number, action: ClockAction, location: ClockLocation | null) =>
  (
    await api<ClockState>(`/caregiver/shifts/${id}/${action}`, {
      method: 'POST',
      body: location ?? {},
    })
  ).data;
