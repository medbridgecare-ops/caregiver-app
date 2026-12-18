import type { CaregiverShift } from '@/api/shifts';
import { clockActionFor } from '../clock';

jest.mock('expo-location', () => ({}));

const shift: CaregiverShift = {
  id: 1,
  patient: { id: 1, full_legal_name: 'Ada Jones', preferred_name: null },
  starts_at: '2026-12-17T10:00:00Z',
  ends_at: '2026-12-17T11:00:00Z',
  status: 'planned',
  clocked_in_at: null,
  clocked_out_at: null,
};
const at = (time: string) => new Date(`2026-12-17T${time}Z`);

test.each([
  ['08:59:59', null],
  ['09:00:00', 'clock-in'],
  ['10:59:59', 'clock-in'],
  ['11:00:00', null],
])('not clocked in, at %s: %s', (time, expected) => {
  expect(clockActionFor(shift, at(time))).toBe(expected);
});

test('clocking out stays available after the scheduled end', () => {
  const open = { ...shift, clocked_in_at: '2026-12-17T10:01:00Z' };
  expect(clockActionFor(open, at('14:00:00'))).toBe('clock-out');
});

test('nothing to do once clocked out', () => {
  const done = { ...shift, clocked_in_at: shift.starts_at, clocked_out_at: shift.ends_at };
  expect(clockActionFor(done, at('10:30:00'))).toBeNull();
});
