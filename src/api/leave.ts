import { api } from './client';
import type { PageMeta } from './patients';

export type LeaveStatus = 'pending' | 'approved' | 'declined';

export type CaregiverLeaveRequest = {
  id: number;
  starts_on: string;
  ends_on: string;
  reason: string | null;
  status: LeaveStatus;
  decline_reason: string | null;
  decided_at: string | null;
  created_at: string;
};

export async function listLeave(page: number, signal?: AbortSignal) {
  const res = await api<CaregiverLeaveRequest[]>('/caregiver/leave-requests', {
    query: { page, per_page: 20 },
    signal,
  });
  return { requests: res.data, meta: res.meta as unknown as PageMeta };
}

export const requestLeave = async (body: {
  starts_on: string;
  ends_on: string;
  reason: string | null;
}) =>
  (await api<CaregiverLeaveRequest>('/caregiver/leave-requests', { method: 'POST', body })).data;
