import { describe, expect, test } from 'bun:test';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { findBody, type Move, parseList, passes, resultLine, summaryLine } from './code-move.ts';

const move = (over: Partial<Move> = {}): Move => ({ from: 'old.ts', lines: [1, 1], to: 'new.ts', ...over });
const latin1 = (text: string) => Buffer.from(text).toString('latin1');

function refusal(act: () => unknown): string {
  try {
    act();
  } catch (error) {
    if (error instanceof HostError && error.code === exits.usage) return error.message;
    throw error;
  }
  throw new Error('no refusal');
}

describe('a body with two uses', () => {
  const source = '      const s = steered(session);\n';
  const twice = move({ indent: -4, uses: 2 });
  const copies = (first: string, second: string) => `run() {\n  ${first}\n}\nstop() {\n  ${second}\n}\n`;
  const intact = 'const s = steered(session);';

  test('both copies intact', () => {
    expect(findBody(twice, source, copies(intact, intact))).toEqual([2, 5]);
  });

  test('one changed byte in the second copy', () => {
    expect(findBody(twice, source, copies(intact, 'const s = steereD(session);'))).toEqual([2]);
  });
});

describe('a one-line body that is a substring of a longer line', () => {
  const source = '    if (queue === null) return;\n';
  const longer = '      if (queue === null) return;';
  const less = move({ indent: -2 });

  test('the intact copy', () => {
    expect(findBody(less, source, `  if (queue === null) return;\n${longer}\n`)).toEqual([1]);
  });

  test('one changed byte in the copy', () => {
    expect(findBody(less, source, `  if (queue === nulL) return;\n${longer}\n`)).toEqual([]);
  });
});

test('a moved regex line with a dropped escape (#269)', () => {
  const line = String.raw`  if (/[\u0000-\u0020\u007f-\u009f]/.test(href)) malformed();`;
  const dropped = line.replace(String.raw`\u0020`, '');
  expect(findBody(move(), `${line}\n`, `{\n${line}\n}\n`)).toEqual([2]);
  expect(findBody(move(), `${line}\n`, `{\n${dropped}\n}\n`)).toEqual([]);
});

describe('edits', () => {
  const source = '  const text = read(path);\n';
  const target = '  const text = io.read(path);\n';
  const edits = [{ old: 'read(path)', new: 'io.read(path)' }];

  test('a listed edit passes, and the same change with no listed edit does not', () => {
    expect(findBody(move({ edits }), source, target)).toEqual([1]);
    expect(findBody(move(), source, target)).toEqual([]);
  });

  test('the new text goes in literally', () => {
    expect(findBody(move({ edits: [{ old: 'y', new: 'a$&b$1' }] }), 'x = y;', 'x = a$&b$1;')).toEqual([1]);
  });

  test('a non-ASCII edit matches the UTF-8 bytes', () => {
    const accents = move({ edits: [{ old: 'é', new: 'ü' }] });
    expect(findBody(accents, latin1('const a = "é";\n'), latin1('const a = "ü";\n'))).toEqual([1]);
  });

  test('an edit never matches the result of another edit, and can span lines', () => {
    const chain = [
      { old: 'b', new: 'c' },
      { old: 'a\n', new: 'b\n' },
    ];
    expect(findBody(move({ lines: [1, 2], edits: chain }), 'a\nb\n', 'b\nc\n')).toEqual([1]);
  });
});

test('a copy too many', () => {
  expect(findBody(move(), 'x\n', 'x\nx\n')).toEqual([1, 2]);
  expect(findBody(move({ lines: [1, 2] }), 'x\nx\n', 'x\nx\nx\n')).toEqual([1, 2]);
});

test('a body at the file start, and at the file end with no last newline', () => {
  expect(findBody(move(), 'x', 'x\ny')).toEqual([1]);
  expect(findBody(move(), 'y', 'x\ny')).toEqual([2]);
});

test('bytes that a UTF-8 decoder makes equal are different', () => {
  expect(findBody(move(), 'a\xff\n', 'a\xfe\n')).toEqual([]);
  expect(findBody(move(), 'a\xff\n', 'a\xff\n')).toEqual([1]);
});

test('white space is not ignored', () => {
  expect(findBody(move(), 'a\n', 'a \n')).toEqual([]);
  expect(findBody(move(), 'a\n', '\ta\n')).toEqual([]);
  expect(findBody(move(), 'a\n', 'a\r\n')).toEqual([]);
});

test('a template literal with an inner line at column 0 moves as neighbor ranges', () => {
  const source = '  const help = `usage:\nlist`;\n  return help;\n';
  const target = 'const help = `usage:\nlist`;\nreturn help;\n';
  const whole = move({ lines: [1, 3], indent: -2 });
  expect(refusal(() => findBody(whole, source, target))).toContain('leading spaces');
  expect(findBody(move({ lines: [1, 1], indent: -2 }), source, target)).toEqual([1]);
  expect(findBody(move({ lines: [2, 2] }), source, target)).toEqual([2]);
  expect(findBody(move({ lines: [3, 3], indent: -2 }), source, target)).toEqual([3]);
});

describe('a move that cannot be checked', () => {
  const overlap = [
    { old: 'ab', new: '' },
    { old: 'bc', new: '' },
  ];
  test.each([
    ['a range that ends before it starts', move({ lines: [2, 1] }), 'a\nb\n', 'range'],
    ['a range past the last line', move({ lines: [1, 2] }), 'a\n', 'range'],
    ['only empty lines', move({ lines: [1, 2] }), '\n\n', 'empty'],
    ['edits that leave only empty lines', move({ edits: [{ old: 'a', new: '' }] }), 'a\n', 'empty'],
    ['an old text that is not there', move({ edits: [{ old: 'z', new: '' }] }), 'a\n', 'exactly one time'],
    ['an old text that is there twice', move({ edits: [{ old: 'a', new: '' }] }), 'aa\n', 'exactly one time'],
    ['edits that overlap', move({ edits: overlap }), 'abc\n', 'overlap'],
    ['too few spaces for the indentation', move({ indent: -2 }), ' a\n', 'leading spaces'],
  ])('%s', (_, refused, source, reason) => {
    expect(refusal(() => findBody(refused, source, 'a\n'))).toContain(reason);
  });
});

describe('the list', () => {
  const entry = { from: 'a.ts', lines: [1, 2] as [number, number], to: 'b.ts' };
  const list = { base: 'HEAD', moves: [entry] };

  test('a valid list', () => {
    expect(parseList(JSON.stringify(list))).toEqual(list);
  });

  test.each([
    ['bad JSON', '{'],
    ['an unknown field', JSON.stringify({ ...list, extra: 1 })],
    ['an unknown field of a move', JSON.stringify({ ...list, moves: [{ ...entry, use: 2 }] })],
    ['no move', JSON.stringify({ ...list, moves: [] })],
    ['a line 0', JSON.stringify({ ...list, moves: [{ ...entry, lines: [0, 1] }] })],
    ['no use', JSON.stringify({ ...list, moves: [{ ...entry, uses: 0 }] })],
  ])('%s', (_, text) => {
    expect(refusal(() => parseList(text))).not.toBe('');
  });
});

test('the result lines', () => {
  const moved = move({ lines: [40, 58], uses: 2, edits: [{ old: 'a', new: 'b' }] });
  const line = 'old.ts 40-58 edits=1 -> new.ts:';
  expect(resultLine(moved, [7, 90])).toBe(`ok ${line} 2 of 2 at lines 7, 90`);
  expect(resultLine(moved, [7])).toBe(`MISSING ${line} 1 of 2 at lines 7`);
  expect(resultLine(moved, [])).toBe(`MISSING ${line} 0 of 2 at no line`);
  expect(resultLine(moved, [7, 90, 99])).toBe(`EXTRA ${line} 3 of 2 at lines 7, 90, 99`);
  expect([passes(moved, [7]), passes(moved, [7, 90]), passes(moved, [7, 90, 99])]).toEqual([false, true, false]);
  expect(summaryLine(2, 1)).toBe('move: 2 bodies, 1 failed');
});
