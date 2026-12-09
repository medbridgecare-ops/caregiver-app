import { formatTime, londonDayKey } from '../time';

test('shows Europe/London time across daylight saving', () => {
  expect(formatTime('2026-01-15T09:00:00Z')).toBe('09:00'); // GMT
  expect(formatTime('2026-07-15T09:00:00Z')).toBe('10:00'); // BST
});

test('groups by London day, not UTC day', () => {
  expect(londonDayKey('2026-07-15T23:30:00Z')).toBe('2026-07-16');
});
