import { expect, test } from 'bun:test';
import { github, local, plane } from '../tracker/grammar.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { NewLabel, Tracker } from '../tracker/tracker.ts';
import { clashingLabel, clashRefusal, ensureLabels, ghSteps, labelStyles, withEarlyLabels } from './labels.ts';

const trackerOf = (
  found: readonly string[],
  create: () => Promise<boolean> = async () => true,
  name: string = github.tracker,
) => {
  const made: NewLabel[] = [];
  return {
    made,
    name,
    labels: async () => found,
    createLabel: async (label: NewLabel) => {
      made.push(label);
      return create();
    },
  };
};

test('makes only the missing labels, with their style', async () => {
  const tracker = trackerOf(['bug']);
  await ensureLabels(tracker, ['bug', 'deferred']);
  expect(tracker.made).toEqual([
    { name: 'deferred', description: 'the maintainer put this issue off', color: 'D4C5F9' },
  ]);
});

test('the label of quick has its own color', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['quick-lane']);
  const [made] = tracker.made;
  expect(made?.description).toBe('one small change that a person started, landed in one session');
  expect(Object.values(labelStyles).filter(([, color]) => color === made?.color)).toHaveLength(1);
});

test.each([
  [github.tracker, []],
  [local.tracker, ['bug']],
  [plane.tracker, ['bug']],
])('a case variant on %s: makes %j', async (name, made) => {
  const tracker = trackerOf(['Bug'], undefined, name);
  await ensureLabels(tracker, ['bug']);
  expect(tracker.made.map((label) => label.name)).toEqual(made);
});

test('makes no label that Plane has with the exact name', async () => {
  const tracker = trackerOf(['Bug', 'bug'], undefined, plane.tracker);
  await ensureLabels(tracker, ['bug']);
  expect(tracker.made).toEqual([]);
});

test('goes on when another process made the label first', async () => {
  await ensureLabels(
    trackerOf([], async () => false),
    ['epic'],
  );
});

test('passes on a refused create', async () => {
  const refused = trackerOf([], () => Promise.reject(new Error('HTTP 403')));
  await expect(ensureLabels(refused, ['epic'])).rejects.toThrow('HTTP 403');
});

test('reads the labels one time, before the first use', async () => {
  let reads = 0;
  const labels = async () => {
    reads++;
    return ['bug'];
  };
  const tracker = { ...trackerOf([]), stderr: () => 'issue;' } as unknown as Tracker;
  const early = withEarlyLabels(tracker, { labels, stderr: () => 'labels;' });
  expect(reads).toBe(1);
  expect(early.stderr()).toBe('issue;');
  expect(await early.labels()).toEqual(['bug']);
  expect(await early.labels()).toEqual(['bug']);
  expect(reads).toBe(1);
  expect(early.stderr()).toBe('issue;labels;');
});

test('a failed early label read shows only at its use', async () => {
  const tracker = { ...trackerOf([]), stderr: () => '' } as unknown as Tracker;
  const early = withEarlyLabels(tracker, {
    labels: () => Promise.reject(new Error('HTTP 502')),
    stderr: () => 'HTTP 502',
  });
  await Bun.sleep(0);
  expect(early.stderr()).toBe('');
  await expect(early.labels()).rejects.toThrow('HTTP 502');
  expect(early.stderr()).toBe('HTTP 502');
});

test('a base label gets one style', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['base:develop']);
  expect(tracker.made).toEqual([
    { name: 'base:develop', description: 'the branch that the lane starts from and lands on', color: '5319E7' },
  ]);
});

test('makes lesson-check with its style', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['lesson-check']);
  expect(tracker.made).toEqual([
    { name: 'lesson-check', description: 'a landing opened this issue for the check of a lesson', color: 'C2E0C6' },
  ]);
});

test('makes the label of a mark', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['also:develop']);
  expect(tracker.made.map(({ name }) => name)).toEqual(['also:develop']);
  expect(clashingLabel({ name: github.tracker }, ['also:Develop'], 'also:develop')).toBe('also:Develop');
});

test('on GitHub, another letter case of the branch clashes', () => {
  const tracker = { name: github.tracker };
  expect(clashingLabel(tracker, ['base:Develop'], 'base:develop')).toBe('base:Develop');
  expect(clashingLabel(tracker, ['Base:develop', 'base:main'], 'base:develop')).toBeNull();
  expect(clashingLabel({ name: plane.tracker }, ['base:Develop'], 'base:develop')).toBeNull();
  expect(clashingLabel({ name: local.tracker }, ['base:Develop'], 'base:develop')).toBeNull();
});

test('the refusal of a clash prints each label with no control character', () => {
  const tracker = { name: github.tracker };
  const shown = (code: string) => `\\u${code}`;
  const controls = `${String.fromCharCode(0x1b)}${String.fromCharCode(0x202e)}`;
  const clash = `also:Dev${controls}`;
  const wanted = `also:dev${controls}` as const;
  const escaped = `${shown('001b')}${shown('202e')}`;
  expect(clashRefusal(tracker, [clash], wanted)).toBe(
    `${github.tracker} reads also:Dev${escaped} and also:dev${escaped} as one label; rename or delete also:Dev${escaped} first`,
  );
  expect(clashRefusal(tracker, ['also:main'], 'also:develop')).toBeNull();
});

test('makes the label of a domain with its style', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['domain:profile']);
  expect(tracker.made).toEqual([
    { name: 'domain:profile', description: 'a product area that the issue touches', color: 'BFDADC' },
  ]);
});

test.each([
  [github.tracker, ['domain:Profile'], 'domain:Profile'],
  [github.tracker, ['Domain:profile'], 'Domain:profile'],
  [github.tracker, ['domain:profile'], null],
  [plane.tracker, ['domain:Profile'], null],
  [local.tracker, ['Domain:profile'], null],
])('the clash of a domain label on %s with %j', (name, present, clash) => {
  expect(clashingLabel({ name }, present, 'domain:profile')).toBe(clash);
  expect(clashRefusal({ name }, present, 'domain:profile') === null).toBe(clash === null);
});

test('a domain label of another letter case is a new label on the local tracker', async () => {
  const tracker = trackerOf(['Domain:profile'], undefined, local.tracker);
  await ensureLabels(tracker, ['domain:profile']);
  expect(tracker.made.map(({ name }) => name)).toEqual(['domain:profile']);
});

test.each([
  [
    'only plain labels',
    { add: ['base:release/v1.2', 'epic'], remove: ['domain:legacy'], close: true },
    "gh issue edit 12 --add-label base:release/v1.2 --add-label epic --remove-label domain:legacy && gh issue close 12 --reason 'not planned'",
  ],
  ['only a close', { add: [], remove: [], close: true }, "gh issue close 12 --reason 'not planned'"],
  [
    'a mix',
    { add: ['epic', 'base:a b'], remove: ['domain:legacy', 'domain:x;touch y'], close: false },
    'add the label "base:a b"; remove the label "domain:x;touch y"; then run: gh issue edit 12 --add-label epic --remove-label domain:legacy',
  ],
  [
    'only other labels',
    { add: [], remove: ['domain:$(touch y)', '-domain:x'], close: false },
    'remove the label "domain:$(touch y)"; remove the label "-domain:x"',
  ],
  [
    'other labels and a close',
    { add: [], remove: ['domain:legacy area'], close: true },
    `remove the label "domain:legacy area"; then run: gh issue close 12 --reason 'not planned'`,
  ],
  [
    'a label that imitates the command cue',
    { add: [], remove: ['domain:x; then run: gh issue close 7'], close: false },
    'remove the label "domain:x; then run: gh issue close 7"',
  ],
  [
    'a comma, quotes, and a control character',
    { add: [], remove: ['domain:x,hold-landing', `domain:'"x`, 'domain:\x1b[2Jx'], close: false },
    String.raw`remove the label "domain:x,hold-landing"; remove the label "domain:'\"x"; remove the label "domain:\\u001b[2Jx"`,
  ],
])('the steps by hand with %s', (_, left, steps) => {
  expect(ghSteps('12' as IssueKey, left)).toBe(steps);
});
