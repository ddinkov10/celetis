import { expect, test } from 'bun:test';
import { localStarts, sameStart, startText } from './start.ts';

const utc = 'Sat Dec 26 11:55:10 2026 UTC';

test('a read text gets the mark, and a failed read stays empty', () => {
  expect(startText('Sat Dec 26 11:55:10 2026')).toBe(utc);
  expect(startText('')).toBe('');
});

test.each([
  ['UTC', 'Sat Dec 26 11:55:10 2026'],
  ['Asia/Tokyo', 'Sat Dec 26 20:55:10 2026'],
  ['Asia/Kolkata', 'Sat Dec 26 17:25:10 2026'],
  ['Asia/Kathmandu', 'Sat Dec 26 17:40:10 2026'],
  ['Pacific/Kiritimati', 'Sun Dec 27 01:55:10 2026'],
  ['Etc/GMT+12', 'Fri Dec 25 23:55:10 2026'],
])('a v4 text of %s is the same start', (_zone, text) => {
  expect(sameStart(text, utc)).toBe(true);
  expect(sameStart(utc, text)).toBe(true);
});

test('two v4 texts of one start in two zones are the same start', () => {
  expect(sameStart('Sun Dec 27 01:55:10 2026', 'Fri Dec 25 23:55:10 2026')).toBe(true);
});

test('a v4 text matches over the end of a year and with a day of one digit', () => {
  expect(sameStart('Fri Jan  1 01:30:00 2027', 'Thu Dec 31 23:30:00 2026 UTC')).toBe(true);
  expect(sameStart('Sat Nov  7 01:48:27 2026', 'Fri Nov  6 23:48:27 2026 UTC')).toBe(true);
});

test.each([
  ['one second', 'Sat Dec 26 11:55:11 2026'],
  ['one minute', 'Sat Dec 26 11:56:10 2026'],
  ['more than 14 hours ahead', 'Sun Dec 27 02:10:10 2026'],
  ['more than 12 hours behind', 'Fri Dec 25 23:40:10 2026'],
  ['a marked text of another start', 'Sat Dec 26 12:55:10 2026 UTC'],
  ['an empty text', ''],
  ['another form', '2026-12-26T11:55:10'],
])('%s is another start', (_name, text) => expect(sameStart(text, utc)).toBe(false));

test('two Windows creation times match only when they are equal', () => {
  expect(sameStart('134112345678901234', '134112345678901234')).toBe(true);
  expect(sameStart('134112345678901234', '134112354678901234')).toBe(false);
  expect(localStarts('134112345678901234')).toEqual([]);
});

test('the v4 texts of a start hold each zone', () => {
  const texts = localStarts(utc);
  expect(texts).toHaveLength(105);
  expect(texts).toContain('Sat Dec 26 20:55:10 2026');
  expect(localStarts('Fri Nov  6 23:48:27 2026 UTC')).toContain('Sat Nov  7 01:48:27 2026');
});
