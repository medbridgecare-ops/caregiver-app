import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import * as noticesApi from '@/api/notices';
import NoticesScreen from '../(app)/account/notices';

const show = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}
    >
      <NoticesScreen />
    </QueryClientProvider>,
  );
const given = (notices: noticesApi.CaregiverNotice[]) =>
  jest.spyOn(noticesApi, 'listNotices').mockResolvedValue({
    notices,
    meta: { current_page: 1, last_page: 1, per_page: 20, total: notices.length },
  });
afterEach(() => jest.restoreAllMocks());

test('shows an empty state', async () => {
  given([]);
  await show();
  expect(await screen.findByText('No notices')).toBeTruthy();
});

test('shows the title and body of a notice', async () => {
  given([
    { id: 1, title: 'Icy roads', body: 'Allow extra time.', created_at: '2026-12-17T09:00:00Z' },
  ]);
  await show();
  expect(await screen.findByText('Icy roads')).toBeTruthy();
  expect(screen.getByText('Allow extra time.')).toBeTruthy();
});
