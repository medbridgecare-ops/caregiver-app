import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ApiError } from '@/api/client';
import * as shiftsApi from '@/api/shifts';
import * as locationModule from '@/features/schedule/location';
import TodayScreen from '../(app)/index';

const mockPush = jest.fn();
jest.mock('expo-location', () => ({}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

const show = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false, gcTime: Infinity },
            mutations: { gcTime: Infinity },
          },
        })
      }
    >
      <TodayScreen />
    </QueryClientProvider>,
  );
const given = (shifts: shiftsApi.CaregiverShift[]) =>
  jest.spyOn(shiftsApi, 'listShifts').mockResolvedValue({
    shifts,
    meta: { current_page: 1, last_page: 1, per_page: 20, total: shifts.length },
  });
afterEach(() => jest.restoreAllMocks());

const visit: shiftsApi.CaregiverShift = {
  id: 1,
  patient: { id: 7, full_legal_name: 'Margaret Smith', preferred_name: 'Peggy' },
  starts_at: '2026-12-17T09:00:00Z',
  ends_at: '2026-12-17T10:30:00Z',
  status: 'planned',
  clocked_in_at: null,
  clocked_out_at: null,
};

test('shows an empty state', async () => {
  given([]);
  await show();
  expect(await screen.findByText('No upcoming visits')).toBeTruthy();
});

test('a visit opens its patient card', async () => {
  given([visit]);
  await show();
  await fireEvent.press(await screen.findByText('Peggy'));
  expect(mockPush).toHaveBeenCalledWith('/patients/7', { withAnchor: true });
});

test('shows that the caregiver is clocked in', async () => {
  given([{ ...visit, status: 'in_progress', clocked_in_at: '2026-12-17T09:02:00Z' }]);
  await show();
  expect(await screen.findByText('Clocked in')).toBeTruthy();
});

test('a failed load offers a retry', async () => {
  jest.spyOn(shiftsApi, 'listShifts').mockRejectedValue(new Error('No connection.'));
  await show();
  expect(await screen.findByText('Try again')).toBeTruthy();
});

const open = () => ({
  ...visit,
  starts_at: new Date(Date.now() - 10 * 60_000).toISOString(),
  ends_at: new Date(Date.now() + 60 * 60_000).toISOString(),
});
const state = { shift_id: 1, clocked_in_at: new Date().toISOString(), clocked_out_at: null };

test('clock in sends the location', async () => {
  given([open()]);
  const here = { latitude: 51.5, longitude: -0.12, accuracy: 8 };
  jest.spyOn(locationModule, 'currentLocation').mockResolvedValue(here);
  const post = jest.spyOn(shiftsApi, 'clock').mockResolvedValue(state);
  await show();
  await fireEvent.press(await screen.findByText('Clock in'));
  expect(await screen.findByText('Clocked in.')).toBeTruthy();
  expect(post).toHaveBeenCalledWith(1, 'clock-in', here);
});

test('clock in still goes ahead without a location, and says so', async () => {
  given([open()]);
  jest.spyOn(locationModule, 'currentLocation').mockResolvedValue(null);
  const post = jest.spyOn(shiftsApi, 'clock').mockResolvedValue(state);
  await show();
  await fireEvent.press(await screen.findByText('Clock in'));
  expect(await screen.findByText(/Clocked in without your location/)).toBeTruthy();
  expect(post).toHaveBeenCalledWith(1, 'clock-in', null);
});

test('a refused clock in shows the reason', async () => {
  given([open()]);
  jest.spyOn(locationModule, 'currentLocation').mockResolvedValue(null);
  jest.spyOn(shiftsApi, 'clock').mockRejectedValue(new ApiError(422, 'This visit has ended.'));
  await show();
  await fireEvent.press(await screen.findByText('Clock in'));
  expect(await screen.findByText('Could not clock in. This visit has ended.')).toBeTruthy();
});

test('clock out only happens after confirming', async () => {
  given([{ ...open(), clocked_in_at: new Date().toISOString() }]);
  jest.spyOn(locationModule, 'currentLocation').mockResolvedValue(null);
  const post = jest.spyOn(shiftsApi, 'clock').mockResolvedValue(state);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await show();
  await fireEvent.press(await screen.findByText('Clock out'));
  expect(alert).toHaveBeenCalledTimes(1);
  expect(post).not.toHaveBeenCalled();
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
  await waitFor(() => expect(post).toHaveBeenCalledWith(1, 'clock-out', null));
});
