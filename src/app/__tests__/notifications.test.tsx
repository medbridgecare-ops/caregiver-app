import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as notificationsApi from '@/api/notifications';
import NotificationsScreen from '../(app)/notifications';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

const show = () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <NotificationsScreen />
    </QueryClientProvider>,
  );
};
const item = {
  id: 'a1',
  title: 'Visit updated',
  body: 'Open the app for details.',
  data: {},
  read_at: null,
  created_at: '2026-12-17T09:00:00Z',
};
const given = (notifications: notificationsApi.CaregiverNotification[], unread: number) => {
  jest.spyOn(notificationsApi, 'listNotifications').mockResolvedValue({
    notifications,
    meta: { current_page: 1, last_page: 1, per_page: 20, total: notifications.length },
  });
  jest.spyOn(notificationsApi, 'countUnreadNotifications').mockResolvedValue(unread);
};
afterEach(() => jest.restoreAllMocks());

test('shows an empty state', async () => {
  given([], 0);
  await show();
  expect(await screen.findByText('No notifications yet')).toBeTruthy();
});

test('tapping an unread notification marks it read', async () => {
  given([item], 1);
  const read = jest
    .spyOn(notificationsApi, 'markNotificationRead')
    .mockResolvedValue({ data: item, meta: null, message: '' });
  await show();
  await fireEvent.press(await screen.findByText('Visit updated'));
  await waitFor(() => expect(read.mock.calls[0]?.[0]).toBe('a1'));
});

test('a read notification has no New label and there is nothing to mark', async () => {
  given([{ ...item, read_at: '2026-12-17T10:00:00Z' }], 0);
  await show();
  expect(await screen.findByText('Visit updated')).toBeTruthy();
  expect(screen.queryByText('New')).toBeNull();
  expect(screen.queryByText('Mark all as read')).toBeNull();
});

test('mark all as read calls the API, and a failure is shown', async () => {
  given([item], 1);
  const all = jest
    .spyOn(notificationsApi, 'markAllNotificationsRead')
    .mockRejectedValue(new Error('No connection.'));
  await show();
  await fireEvent.press(await screen.findByText('Mark all as read'));
  expect(await screen.findByText(/Could not mark as read. No connection./)).toBeTruthy();
  expect(all).toHaveBeenCalledTimes(1);
});

test('a notification about a report opens that visit, even once read', async () => {
  given(
    [{ ...item, read_at: item.created_at, data: { screen: 'care_report', shift_id: '12' } }],
    0,
  );
  await show();
  await fireEvent.press(await screen.findByText('Visit updated'));
  expect(mockPush).toHaveBeenCalledWith('/report/12', { withAnchor: true });
});
