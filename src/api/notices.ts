import { api } from './client';
import type { PageMeta } from './patients';

export type CaregiverNotice = { id: number; title: string; body: string; created_at: string };

export async function listNotices(page: number, signal?: AbortSignal) {
  const res = await api<CaregiverNotice[]>('/caregiver/notices', {
    query: { page, per_page: 20 },
    signal,
  });
  return { notices: res.data, meta: res.meta as unknown as PageMeta };
}
