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
