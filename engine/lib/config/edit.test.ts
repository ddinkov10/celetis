import { expect, test } from 'bun:test';
import { editConfig } from './edit.ts';

const plane = 'plane:\n  url: http://h # ours\n  workspace: lab\n  project: XYZ';

test('an empty mapping in a new file is not null', () => {
  expect(editConfig('', [[['domains'], {}]])).toBe('domains: {}\n');
});

test('a removed mapping leaves no blank line and keeps the next comment', () => {
  expect(editConfig(`suite: a.ts\n${plane}\n# next\nschema: 6\n`, [[['plane'], undefined]])).toBe(
    'suite: a.ts\n# next\nschema: 6\n',
  );
  expect(editConfig(`suite: a.ts\n${plane}`, [[['plane'], undefined]])).toBe('suite: a.ts\n');
});

test('a removed mapping keeps the comment of its key', () => {
  expect(editConfig('plane: # ours\n  url: http://h\nschema: 6\n', [[['plane'], undefined]])).toBe(
    '# ours\nschema: 6\n',
  );
});

test('a changed value of a mapping keeps its other bytes', () => {
  expect(editConfig(`suite: a.ts\n${plane}`, [[['plane', 'project'], 'ABC']])).toBe(
    `suite: a.ts\n${plane.replace('XYZ', '"ABC"')}`,
  );
});

test.each([
  [
    'a one-line list',
    'agents:\n  order: [claude] # mine\n  codex: x\n',
    'agents:\n  order: [codex, claude] # mine\n  codex: x\n',
  ],
  [
    'a block list',
    'agents:\n  # why\n  order:\n    - claude # mine\n    # note\n',
    'agents:\n  # why\n  # mine\n  # note\n  order: [codex, claude]\n',
  ],
])('a replaced value keeps the comments of %s', (_name, before, after) => {
  expect(
    editConfig(before, [
      [
        ['agents', 'order'],
        ['codex', 'claude'],
      ],
    ]),
  ).toBe(after);
});

test('a replaced mapping keeps its comments above its key', () => {
  expect(editConfig('domains: # areas\n  a: x # first\nschema: 9\n', [[['domains'], { a: 'y' }]])).toBe(
    '# areas\n# first\ndomains:\n  a: y\nschema: 9\n',
  );
});

test.each([
  ['the first entry', 'agents: {order: [claude, # m\n  codex]}\n', 'agents: { # m\n  order: [codex, claude]}\n'],
  [
    'an entry after a comma',
    'agents: {a: x,order: [claude, # m\n  codex]}\n',
    'agents: {a: x, # m\n  order: [codex, claude]}\n',
  ],
])('a comment above %s of a flow mapping follows white space', (_name, before, after) => {
  expect(
    editConfig(before, [
      [
        ['agents', 'order'],
        ['codex', 'claude'],
      ],
    ]),
  ).toBe(after);
});

test('a # inside a replaced string is no comment', () => {
  expect(editConfig('agents:\n  order: ["a # b", c#d]\n', [[['agents', 'order'], ['claude']]])).toBe(
    'agents:\n  order: [claude]\n',
  );
});
