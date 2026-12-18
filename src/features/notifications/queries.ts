import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { countUnreadNotifications } from '@/api/notifications';

/** Prefix of every notifications query, so one invalidation refreshes the list and the badge. */
export const notificationsKey = ['notifications'] as const;

export function useUnreadCount() {
  return useQuery({
    queryKey: [...notificationsKey, 'unread'],
    queryFn: ({ signal }) => countUnreadNotifications(signal),
  });
}

export function useRefreshNotifications() {
  const client = useQueryClient();
  return useCallback(() => void client.invalidateQueries({ queryKey: notificationsKey }), [client]);
}

/** Pushes that arrived while the app was in the background show up when it is reopened. */
export function useRefreshOnForeground(refresh: () => void) {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);
}
