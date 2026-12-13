import { describe, expect, test } from 'bun:test';
import type { LessonSnapshot } from '../lesson/record.ts';
import { HandoffError, rulesOf, wroteBrief } from './handoff.ts';

const path = (name: string) => `.celetis/lessons/${name}.md`;
const item = (name: string, rest: object = {}) => ({
  name,
  path: path(name),
  digest: `digest-${name}`,
  body: `# ${name}\n\n## Rule\n\nRule of ${name}.\n`,
  ...rest,
});
const past = (name: string, replacement?: string) => item(name, { status: 'superseded', replacement });
const snapshot = {
  schema: 1,
  root: '/c/lane',
  active: [item('b'), item('a'), item('new')],
  history: [past('old', 'middle'), past('middle', 'new'), past('gone'), past('loop', 'loop')],
  pending: [],
  files: {},
} as unknown as LessonSnapshot;
const names = (lessons: readonly { path: string }[]) => lessons.map((lesson) => lesson.path);

describe('wroteBrief', () => {
  test('reads only the path', () => {
    for (const output of [
      'wrote C:/lane/.superpowers/sdd/7/task-1-brief.md: 32 lines\n',
      '/c/lane/.superpowers/sdd/7/task-1-brief.md\n',
      'brief (/c/lane/.superpowers/sdd/7/task-1-brief.md)\n',
    ])
      expect(wroteBrief(output, '7', '1')).toBe(true);
  });

  test('refuses the brief of another folder or another task', () => {
    for (const output of [
      'wrote /c/lane/.superpowers/sdd/7-plans/task-1-brief.md: 32 lines\n',
      'wrote /c/lane/.superpowers/sdd/17/task-1-brief.md: 32 lines\n',
      'wrote /c/lane/.superpowers/sdd/7/task-11-brief.md: 32 lines\n',
      '',
    ])
      expect(wroteBrief(output, '7', '1')).toBe(false);
  });
});

describe('rulesOf', () => {
  test('gives the named rules in the order of the plan', () => {
    const rules = rulesOf(snapshot, ['b', 'a'], new Set());
    expect(names(rules.lessons)).toEqual([path('b'), path('a')]);
    expect(rules.lessons[0]).toMatchObject({ digest: 'digest-b', rule: expect.stringContaining('Rule of b.') });
    expect(rules.changed).toEqual([]);
  });

  test('puts the last replacement of a superseded rule with the changed rules', () => {
    const rules = rulesOf(snapshot, ['old'], new Set([path('new'), path('a')]));
    expect(rules.lessons).toEqual([]);
    expect(names(rules.changed)).toEqual([path('a'), path('new')]);
  });

  test('gives a changed rule that the plan names only one time', () => {
    const rules = rulesOf(snapshot, ['a', 'old', 'new'], new Set([path('a')]));
    expect(names(rules.lessons)).toEqual([path('a'), path('new')]);
    expect(rules.changed).toEqual([]);
  });

  test('drops a superseded rule with no active replacement, and a changed path that is not active', () => {
    const rules = rulesOf(snapshot, ['gone', 'loop'], new Set([path('gone')]));
    expect(rules).toEqual({ lessons: [], changed: [] });
  });

  test('refuses a name that the store does not have, with the cure', () => {
    const run = () => rulesOf(snapshot, ['absent'], new Set());
    expect(run).toThrow(HandoffError);
    expect(run).toThrow(/absent.*The finding/s);
  });
});
