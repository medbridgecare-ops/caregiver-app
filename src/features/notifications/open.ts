import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';

type Target = { href: Href; queryKey: string[] };

/** Where a notification leads, from the `data` the backend sends with it. Null if nowhere. */
export function targetFor(data: unknown): Target | null {
  const { screen, shift_id } = (data ?? {}) as Record<string, unknown>;
  switch (screen) {
    case 'care_report':
      return typeof shift_id === 'string' && /^\d+$/.test(shift_id)
        ? { href: `/report/${shift_id}` as Href, queryKey: ['care-report'] }
        : null;
    case 'leave':
      return { href: '/account/leave', queryKey: ['leave'] };
    case 'notices':
      return { href: '/account/notices', queryKey: ['notices'] };
    case 'schedule':
      return { href: '/', queryKey: ['shifts'] };
    default:
      return null;
  }
}

export function useOpenNotification() {
  const router = useRouter();
  const client = useQueryClient();
  return useCallback(
    (data: unknown) => {
      const target = targetFor(data);
      if (!target) return;
      void client.invalidateQueries({ queryKey: target.queryKey });
      if (target.href === '/') router.navigate(target.href);
      // Keeps the Account screen underneath, so Back works.
      else router.push(target.href, { withAnchor: true });
    },
    [router, client],
  );
}
