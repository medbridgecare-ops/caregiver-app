import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import * as caregiverApi from '@/api/caregiver';
import AccountScreen from '../(app)/account';

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/secureStorage', () => ({}));

test('shows the signed-in caregiver from /auth/me', async () => {
  jest.spyOn(caregiverApi, 'me').mockResolvedValue({
    data: {
      id: 1,
      name: 'Grace Bello',
      email: 'grace@example.test',
      phone: '07700 900123',
      status: 'active',
      access_code_status: 'active',
    },
    meta: null,
    message: '',
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>
      <AccountScreen />
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Grace Bello')).toBeTruthy();
  expect(screen.getByText('grace@example.test')).toBeTruthy();
});
