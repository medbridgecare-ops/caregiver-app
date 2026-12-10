import { formatCode, normaliseCode } from '../caregiver';

test('normalises a pasted or typed code', () => {
  expect(normaliseCode(' abcd-efgh 2345 ')).toBe('ABCDEFGH2345');
  expect(normaliseCode('ABCDEFGH2345999')).toBe('ABCDEFGH2345');
});

test('formats a code in groups of four', () => {
  expect(formatCode('ABCDEFGH2345')).toBe('ABCD-EFGH-2345');
  expect(formatCode('ABC')).toBe('ABC');
});
