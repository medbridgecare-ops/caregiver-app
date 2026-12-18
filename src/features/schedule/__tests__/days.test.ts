import type { CaregiverShift } from '@/api/shifts';
import { dayTitle, groupByDay, visitTimes } from '../days';

const shift = (id: number, starts_at: string, ends_at: string): CaregiverShift => ({
  id,
  starts_at,
  ends_at,
  patient: { id: 1, full_legal_name: 'Ada Jones', preferred_name: null },
  status: 'planned',
  clocked_in_at: null,
  clocked_out_at: null,
});

test('labels today and tomorrow by the London date', () => {
  const lateEvening = new Date('2026-07-15T23:30:00Z'); // already 16 July in London
  expect(dayTitle('2026-07-16', lateEvening)).toMatch(/^Today/);
  expect(dayTitle('2026-07-17', lateEvening)).toMatch(/^Tomorrow/);
  expect(dayTitle('2026-07-15', lateEvening)).not.toMatch(/Today|Tomorrow/);
});

test('tomorrow is right on the night the clocks go back', () => {
  expect(dayTitle('2026-10-26', new Date('2026-10-24T23:30:00Z'))).toMatch(/^Tomorrow/);
});

test('groups by London start day and drops a row repeated across pages', () => {
  const a = shift(1, '2026-07-15T23:30:00Z', '2026-07-16T01:00:00Z');
  const b = shift(2, '2026-07-16T09:00:00Z', '2026-07-16T10:00:00Z');
  const groups = groupByDay([a, b, b], new Date('2026-07-16T08:00:00Z'));
  expect(groups).toHaveLength(1);
  expect(groups[0].data.map((s) => s.id)).toEqual([1, 2]);
});

test('an overnight visit says which day it ends', () => {
  expect(visitTimes(shift(1, '2026-12-17T09:00:00Z', '2026-12-17T10:30:00Z'))).toBe(
    '09:00 to 10:30',
  );
  expect(visitTimes(shift(1, '2026-12-17T22:00:00Z', '2026-12-18T07:00:00Z'))).toMatch(
    /^22:00 to 07:00, Fri,? 18 Dec$/,
  );
});
