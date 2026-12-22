import { api } from './client';
import type { PageMeta } from './patients';

export type CaregiverNotification = {
  id: string;
  title: string;
  body: string;
  /** Values for opening the related item. See `features/notifications/open`. */
  data: Record<string, string>;
  read_at: string | null;
  created_at: string;
};

export async function listNotifications(page: number, signal?: AbortSignal) {
  const res = await api<CaregiverNotification[]>('/caregiver/notifications', {
    query: { page, per_page: 20 },
    signal,
  });
  return { notifications: res.data, meta: res.meta as unknown as PageMeta };
}

/** With the unread filter on, the backend's `meta.total` is the unread count. */
export async function countUnreadNotifications(signal?: AbortSignal) {
  const res = await api<CaregiverNotification[]>('/caregiver/notifications', {
    query: { 'filter[unread]': 1, per_page: 1 },
    signal,
  });
  return (res.meta as unknown as PageMeta).total;
}

export const markNotificationRead = (id: string) =>
  api<CaregiverNotification>(`/caregiver/notifications/${id}/read`, { method: 'POST' });

export const markAllNotificationsRead = () =>
  api('/caregiver/notifications/read', { method: 'POST' });
