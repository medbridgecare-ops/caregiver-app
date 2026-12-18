import { checkLeaveDates, leaveRange, parseUkDate } from '../dates';

test('reads UK dates and rejects ones that do not exist', () => {
  expect(parseUkDate('4/1/2027')).toBe('2027-01-04');
  expect(parseUkDate('29/02/2028')).toBe('2028-02-29');
  expect(parseUkDate('29/02/2027')).toBeNull();
  expect(parseUkDate('12/24/2026')).toBeNull();
  expect(parseUkDate('')).toBeNull();
});

test('leave can start today in London but not before', () => {
  const now = new Date('2026-07-15T23:30:00Z'); // 16 July in London
  expect(checkLeaveDates('16/07/2026', '16/07/2026', now).errors).toEqual({});
  expect(checkLeaveDates('15/07/2026', '16/07/2026', now).errors.starts_on).toBeTruthy();
});

test('the last day cannot be before the first', () => {
  const now = new Date('2026-12-17T09:00:00Z');
  expect(checkLeaveDates('24/12/2026', '23/12/2026', now).errors.ends_on).toBeTruthy();
});

test('shows one day once', () => {
  expect(leaveRange('2026-12-24', '2026-12-24')).toBe('24 Dec 2026');
  expect(leaveRange('2026-12-24', '2026-12-28')).toBe('24 Dec 2026 to 28 Dec 2026');
});
