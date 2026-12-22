import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as timesheetsApi from '@/api/timesheets';
import { duration, weekStart } from '@/features/hours/week';
import HoursScreen from '../(app)/account/hours';

const mockPush = jest.fn();
jest.mock('expo-location', () => ({}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const show = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}
    >
      <HoursScreen />
    </QueryClientProvider>,
  );
afterEach(() => jest.restoreAllMocks());

const visit: timesheetsApi.TimesheetVisit = {
  shift_id: 9,
  patient: { id: 7, full_legal_name: 'Margaret Smith', preferred_name: 'Peggy' },
  scheduled_starts_at: '2026-01-05T09:00:00Z',
  scheduled_ends_at: '2026-01-05T10:30:00Z',
  clocked_in_at: '2026-01-05T09:00:00Z',
  clocked_out_at: '2026-01-05T10:45:00Z',
  scheduled_minutes: 90,
  worked_minutes: 105,
};

test('the week starts on the London Monday', () => {
  expect(weekStart(new Date('2026-12-22T12:00:00Z'))).toBe('2026-12-21');
  expect(weekStart(new Date('2026-12-27T23:00:00Z'))).toBe('2026-12-21');
  // 23:30 UTC on Sunday is already Monday in British Summer Time.
  expect(weekStart(new Date('2026-06-07T23:30:00Z'))).toBe('2026-06-08');
  expect(weekStart(new Date('2026-12-22T12:00:00Z'), -1)).toBe('2026-12-14');
  expect([duration(45), duration(120), duration(105)]).toEqual(['45 min', '2 h', '1 h 45 min']);
});

test('shows the hours and opens the report for a visit', async () => {
  jest.spyOn(timesheetsApi, 'getTimesheet').mockResolvedValue({
    week_starts_on: '2026-01-05',
    week_ends_on: '2026-01-11',
    status: 'approved',
    scheduled_minutes: 90,
    worked_minutes: 105,
    visits: [visit, { ...visit, shift_id: 10, patient: null, worked_minutes: 0 }],
  });
  await show();
  expect(await screen.findByText('Approved')).toBeTruthy();
  expect(screen.getAllByText('Care report')).toHaveLength(1);
  await fireEvent.press(screen.getByText('Care report'));
  expect(mockPush.mock.calls[0][0].params.shiftId).toBe('9');
});
