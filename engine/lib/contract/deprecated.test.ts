import { describe, expect, test } from 'bun:test';
import type { Entry, Flag, Form } from './contract.ts';
import { checkFormMarks, markedForms, marksOf, noticesOf, textError } from './deprecated.ts';

const flag = (name: `--${string}`, deprecated?: string): Flag => ({
  name,
  optional: true,
  ...(deprecated ? { deprecated } : {}),
});
const F = (words: string, flags: readonly Flag[] = [], deprecated?: string): Form => ({
  words: words === '' ? [] : words.split(' '),
  flags,
  ...(deprecated === undefined ? {} : { deprecated }),
});
const call = (text: string) => (text === '' ? [] : text.split(' '));
const entry = (forms: readonly Form[], internal?: true): Entry => ({
  command: 'run',
  forms,
  description: '',
  exits: [],
  agent: true,
  ...(internal ? { internal } : {}),
});

describe('noticesOf', () => {
  test('a marked form and each used marked flag give one line each', () => {
    const forms = [F('close <n> <task>', [flag('--probe', 'remove it')], 'use end')];
    expect(noticesOf(call('close 1 2 --probe'), forms)).toEqual([
      'deprecated: close <n> <task>: use end; a later major version removes it',
      'deprecated: close <n> <task> --probe: remove it; a later major version removes it',
    ]);
    expect(noticesOf(call('close 1 2'), forms)).toHaveLength(1);
  });

  test('a call that matches no form gives nothing', () => {
    expect(noticesOf(call('close 1'), [F('close <n> <task>', [], 'use end')])).toEqual([]);
  });

  test('a marked and an unmarked form give nothing', () => {
    expect(noticesOf(call('a b'), [F('a <x>', [], 'old'), F('a b')])).toEqual([]);
  });

  test('two marked forms that match give one form line', () => {
    expect(noticesOf(call('a b'), [F('a <x>', [], 'first'), F('a b', [], 'second')])).toEqual([
      'deprecated: a <x>: first; a later major version removes it',
    ]);
  });

  test('the launcher form with no word has the name celetis', () => {
    expect(noticesOf([], [F('', [], 'use help')])).toEqual([
      'deprecated: celetis: use help; a later major version removes it',
    ]);
  });
});

describe('the names of marked parts', () => {
  test('a shared name needs each mark', () => {
    const one = F('run <n>', [flag('--quick', 'drop it')], 'old');
    const two = F('run <n>', [flag('--quick', 'drop it')]);
    expect(markedForms([one, two], [])).toEqual(['flag run <n> --quick']);
    expect(markedForms([one, { ...two, deprecated: 'old' }], [])).toEqual(['flag run <n> --quick', 'form run <n>']);
  });

  test('names of the launcher', () => {
    expect(markedForms([], [F('help', [], 'x'), F('', [], 'y')])).toEqual(['launcher', 'launcher help']);
  });

  test('marksOf gives one common text for each mark', () => {
    expect(marksOf([F('a', [flag('--b', 'c')], 'd')])).toEqual([
      'deprecated: a: d; a later major version removes it',
      'deprecated: a --b: c; a later major version removes it',
    ]);
  });
});

describe('the check of the marks', () => {
  test('a text with a control character is refused', () => {
    for (const char of ['\r', '\t', '\x1b', '\x85', '\u{2028}', '\u{202e}'])
      expect(textError(`use${char}x`)).toBe('the text has a control character');
  });

  test('a refusal stays on one line', () => {
    const errors = checkFormMarks([entry([F('a\nb\x1b', [], '')])], []);
    expect(errors).toHaveLength(1);
    expect(errors[0]).not.toMatch(/\p{Cc}/u);
  });

  test('the gate refuses a bad text and an internal mark', () => {
    for (const text of ['', 'a\nb', 'use `x`', 'use x.']) expect(textError(text)).not.toBeNull();
    expect(textError('use x')).toBeNull();
    expect(checkFormMarks([entry([F('a', [flag('--b', 'x.')], 'use x')])], [])).toEqual([
      'verify: deprecated: "a --b": the text ends with a period',
    ]);
    expect(checkFormMarks([entry([F('a', [], 'use x')], true)], [])).toEqual([
      'verify: deprecated: "a": an internal form takes no mark',
    ]);
    expect(checkFormMarks([entry([F('a', [], 'use x')])], [F('', [], '')])).toEqual([
      'verify: deprecated: "celetis": the text is empty',
    ]);
  });
});
