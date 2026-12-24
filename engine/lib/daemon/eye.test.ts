import { describe, expect, test } from 'bun:test';
import { eye, inColor } from './eye.ts';

const plain = [
  '                     =++++ ++++=',
  '              ======++**** ****++======',
  '          ===..----+****#   #****+----..===',
  '      =.......----++**###   ###**++----.......=',
  '   ...........----+***###   ###***+----...........',
  '      =.......----++**###   ###**++----.......=',
  '          ===..----+****#   #****+----..===',
  '              ======++**** ****++======',
  '                     =++++ ++++=',
].join('\n');

const codes: Readonly<Record<string, string>> = {
  '#': '1;33',
  '*': '1;33',
  '+': '38;5;208',
  '=': '38;5;208',
  '-': '31',
  '.': '31',
};

describe('the eye', () => {
  test('is the exact text with no color', () => {
    expect(eye(false)).toBe(plain);
  });

  test('has the same text in color', () => {
    expect(Bun.stripANSI(eye(true))).toBe(plain);
  });

  test('gives each run its color and a reset', () => {
    const parts = eye(true).split('\x1b[').slice(1);
    const runs = parts.filter((_, at) => at % 2 === 0).map((part) => part.split('m'));
    for (const [code, text = ''] of runs)
      expect([...text].map((each) => codes[each])).toEqual([...text].map(() => code));
    for (const reset of parts.filter((_, at) => at % 2 === 1)) expect(reset).toMatch(/^0m\s*$/);
    expect(runs.map(([, text]) => text).join('')).toBe(plain.replace(/\s/g, ''));
    expect(runs.slice(0, 2).map(([, text]) => text)).toEqual(['=++++', '++++=']);
  });
});

describe('the color of a stream', () => {
  const terminal = { isTTY: true };

  test('is on in a terminal, also with an empty NO_COLOR', () => {
    expect(inColor(terminal, {})).toBe(true);
    expect(inColor(terminal, { NO_COLOR: '' })).toBe(true);
  });

  test('is off with no terminal, with NO_COLOR, and in a dumb terminal', () => {
    expect(inColor({}, {})).toBe(false);
    expect(inColor(terminal, { NO_COLOR: '1' })).toBe(false);
    expect(inColor(terminal, { TERM: 'dumb' })).toBe(false);
  });
});
