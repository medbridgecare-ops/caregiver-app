import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import RootLayout from '../_layout';

let mockStatus = 'signedIn';
jest.mock('@/features/session/store', () => ({
  useSession: () => ({ status: mockStatus, accessCode: 'X', bootstrap: jest.fn() }),
}));
jest.mock('expo-font', () => ({ useFonts: () => [true] }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));
jest.mock('expo-router', () => {
  const router = { replace: jest.fn() };
  const segments = ['(app)'];
  return { Stack: () => null, useRouter: () => router, useSegments: () => segments };
});
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/components', () => ({ OfflineBanner: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

test('cached API data is dropped on sign-out, so the next caregiver cannot see it', async () => {
  const clear = jest.spyOn(QueryClient.prototype, 'clear');
  const view = await render(<RootLayout />);
  expect(clear).not.toHaveBeenCalled();
  mockStatus = 'signedOut';
  await view.rerender(<RootLayout />);
  expect(clear).toHaveBeenCalledTimes(1);
});
