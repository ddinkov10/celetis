import { describe, expect, test } from 'bun:test';
import type { LessonSnapshot } from '../lesson/record.ts';
import { type IssueKey, parseKey } from '../tracker/key.ts';
import { checkAnswers, checkChildren, HandoffError, planOf, rulesOf, workspaceOf } from './handoff.ts';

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

test('puts the plan and the build files in the scratch folder of Celetis', () => {
  expect(planOf(parseKey('7') as IssueKey)).toBe('.celetis/scratch/plans/7.md');
  expect(workspaceOf('/c/lane', parseKey('7') as IssueKey)).toBe('/c/lane/.celetis/scratch/build/7');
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

describe('checkAnswers', () => {
  const audit = 'audit-each-written-document-with-a-fresh-reader';
  const today =
    'for a plan task of the subagent flow, in one line `For Task <N>: <the reader and its form>` of `progress.md` before the first `dispatch next` of the task';
  const asking = (name: string, rule = today) => ({ path: path(name), digest: `digest-${name}`, title: name, rule });
  const ledger = '/c/lane/.celetis/scratch/build/7/progress.md';
  const check =
    (text: string, lessons = [asking(audit)]) =>
    () =>
      checkAnswers(lessons, text, '7', ledger);
  const start = `For Task 7: ${audit}: `;

  test('refuses lines of the task that name no lesson, as in #537', () => {
    const run = check('For Task 7: use the sum.\n- For Task 7: Task 6 parked the name of the flag.\n');
    expect(run).toThrow(HandoffError);
    for (const part of [path(audit), start, ledger, 'run the act again', 'none, because']) expect(run).toThrow(part);
  });

  test('passes with an answer that names the lesson', () => {
    for (const line of [
      `${start}one fresh read-only session reads the diff`,
      `- ${start}none, because no document changes`,
      `* ${start}x`,
    ])
      expect(check(`For Task 7: use the sum.\r\n${line}\r\n`)).not.toThrow();
  });

  test('refuses each line that is no answer', () => {
    const lines = [
      '',
      `For Task 17: ${audit}: x`,
      `For Task 7: ${audit}-too: x`,
      `For Task 7: ${audit}:`,
      `${start}  `,
      `For Task 7: \`${audit}\`: x`,
      `For Task 7: ${path(audit)}: x`,
    ];
    for (const line of lines) expect(check(line)).toThrow(HandoffError);
  });

  test('asks only for a rule that holds the form, also across a line break', () => {
    expect(check('', [asking('plain', 'Write For Task 7: and a name for Task <N>.')])).not.toThrow();
    expect(check('', [asking('wrapped', 'Write `For Task\n  <N>: <text>`.')])).toThrow('For Task 7: wrapped: ');
  });

  test('names each lesson with no answer, and no lesson with one', () => {
    const run = check('For Task 7: b: x', [asking('a'), asking('b'), asking('c')]);
    expect(run).toThrow('For Task 7: a: ');
    expect(run).toThrow('For Task 7: c: ');
    expect(run).not.toThrow('For Task 7: b: ');
  });
});

describe('checkChildren', () => {
  const gap = {
    procedures: ['<plugin>/references/procedures/design/review.md'],
    missing: ['Assessment B'],
    required: ['Assessment A', 'Assessment B'],
  };
  const file = '.celetis/scratch/plans/7.md';

  test('passes with no gap', () => expect(() => checkChildren(null, '2', file)).not.toThrow());

  test('refuses a gap and gives the line', () => {
    const run = () => checkChildren(gap, '2', file);
    expect(run).toThrow(HandoffError);
    for (const part of [
      'Task 2',
      gap.procedures[0] as string,
      'Assessment B',
      '**Child agents:** Assessment A, Assessment B',
      '**Child agents:** none, because <reason>',
      file,
      'run the act again',
    ])
      expect(run).toThrow(part);
  });
});
