import { describe, expect, test } from 'bun:test';
import { commands, type Flag, type Form, launcherForms } from './contract.ts';
import { choice, literal, slot, switched, usedFlags } from './form.ts';

const flag = (name: `--${string}`, value?: string, optional = true): Flag => ({
  name,
  ...(value ? { value } : {}),
  optional,
});
const F = (words: string, flags: readonly Flag[] = [], more: Partial<Form> = {}): Form => ({
  words: words === '' ? [] : words.split(' '),
  flags,
  ...more,
});
const names = (form: Form, argv: string) => {
  const used = usedFlags(argv === '' ? [] : argv.split(' '), form);
  return used === null ? null : [...used];
};

describe('usedFlags', () => {
  const close = F('close <n> <task>', [flag('--probe'), flag('--log', 'FILE')]);

  test('gives the flags that a call uses', () => {
    expect(names(close, 'close 1 2')).toEqual([]);
    expect(names(close, 'close --probe 1 2')).toEqual(['--probe']);
    expect(names(close, 'close 1 2 --probe')).toEqual(['--probe']);
  });

  test('gives null for a call of another shape', () => {
    for (const argv of ['close 1', 'close 1 2 3', 'close 1 2 --x', 'close 1 2 --log'])
      expect(names(close, argv)).toBeNull();
  });

  test('needs a required flag', () => {
    expect(names(F('next', [flag('--open', undefined, false)]), 'next')).toBeNull();
  });

  test('lets an optional word stay out', () => {
    const done = F('done <n> [file]');
    expect(names(done, 'done 1')).toEqual([]);
    expect(names(done, 'done 1 f')).toEqual([]);
  });

  test('reads <k> in a choice as one or more characters other than a hyphen', () => {
    const gate = F('gate <n> final|verify-<k>');
    expect(names(gate, 'gate 1 final')).toEqual([]);
    expect(names(gate, 'gate 1 verify-2')).toEqual([]);
    expect(names(gate, 'gate 1 verify-')).toBeNull();
    expect(names(gate, 'gate 1 other')).toBeNull();
  });

  test('needs the rest after --', () => {
    const gate = F('gate <n>', [], { rest: 'ARGS' });
    expect(names(gate, 'gate 1 -- a --b')).toEqual([]);
    expect(names(gate, 'gate 1')).toBeNull();
    expect(names(gate, 'gate 1 --')).toBeNull();
    expect(names(F('show'), 'show -- a')).toBeNull();
  });

  test('matches the launcher form with no word only for no argument', () => {
    expect(names(F(''), '')).toEqual([]);
    expect(names(F(''), 'help')).toBeNull();
  });
});

describe('the forms of the contract', () => {
  test('each declared form matches its own sample', () => {
    for (const form of [...commands.flatMap(({ forms }) => forms), ...launcherForms]) {
      const words = form.words.map((word) => {
        if (slot(word)) return 'v';
        if (choice(word)) return (word.split('|')[0] as string).replace(/<[a-z][a-z0-9-]*>/g, '2');
        return literal(word) || switched(word) ? word : 'v';
      });
      const flags = form.flags
        .filter(({ optional }) => !optional)
        .flatMap(({ name, value }) => (value ? [name, 'v'] : [name]));
      const argv = [...words, ...flags, ...(form.rest === undefined ? [] : ['--', 'x'])];
      expect(usedFlags(argv, form), argv.join(' ')).not.toBeNull();
    }
  });
});
