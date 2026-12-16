import { expect, test } from 'bun:test';
import type { EpicChild } from '../epic/schemas.ts';
import type { IssueKey } from '../tracker/key.ts';
import {
  type EpicDeclaration,
  type EpicSnapshot,
  linkedKeys,
  linkLine,
  referenceLine,
  relinkedBody,
  sameResult,
  waitingEpic,
} from './workflow.ts';

const key = (value: string) => value as IssueKey;

test.each([
  ['Closes #8', ['8']],
  ['Refs #8', ['8']],
  ['refs #8', ['8']],
  ['Fixes #8', []],
  ['Refs#8', []],
  ['Closes #8\nRefs #9', ['8', '9']],
])('the keys that %j links are %j', (body, keys) => expect(linkedKeys(body)).toEqual(keys.map(key)));

test('the reference line has no closing keyword', () => {
  expect(referenceLine(key('8'))).toBe('Refs #8');
  expect(linkLine(key('8'), true)).toBe('Refs #8');
  expect(linkLine(key('8'), false)).toBe('Closes #8');
});

test.each([
  ['Closes #8', false, null],
  ['A person wrote this PR.', false, null],
  ['Refs #8\n\nThe notes.', false, 'Closes #8\n\nThe notes.'],
  ['Closes #8\n\nThe notes.', true, 'Refs #8\n\nThe notes.'],
  ['The notes.\n\nfixes: #8', true, 'Refs #8\n\nThe notes.'],
  ['Resolved #8', true, 'Refs #8'],
  ['A person wrote this PR.', true, 'Refs #8\n\nA person wrote this PR.'],
  ['Refs #8', true, null],
  ['Closes #80', true, 'Refs #8\n\nCloses #80'],
  ['Closes #80', false, null],
  ['Refs #80', false, null],
])('the body %j with the mark %j becomes %j', (body, marked, next) =>
  expect(relinkedBody(body, key('8'), marked)).toBe(next),
);

const child = (n: number, over: Partial<EpicChild> = {}): EpicChild => ({
  url: `https://github.com/o/r/issues/${n}`,
  id: `id${n}`,
  number: key(String(n)),
  state: 'closed',
  stateReason: 'completed',
  closedAt: '2026-12-01T00:00:00Z',
  ...over,
});

const independent: EpicDeclaration = {
  kind: 'valid',
  acceptance: { mode: 'independent', rationale: 'Each child stands alone.' },
  definitionHash: 'h',
};

const combined: EpicDeclaration = {
  kind: 'valid',
  acceptance: {
    mode: 'combined',
    scenarios: [
      {
        name: 's',
        criterion: 'c',
        children: ['https://github.com/o/r/issues/1'],
        setup: 'a',
        preparation: 'a',
        target: 'a',
        expected: 'a',
        timing: 'a',
        sourceToFiles: 'a',
        filesToTarget: 'a',
        oracle: 'a',
      },
    ],
  },
  definitionHash: 'h',
};

function epic(
  declaration: EpicDeclaration,
  children: readonly EpicChild[],
  data: Partial<EpicSnapshot['data']> = {},
): EpicSnapshot {
  return {
    repository: 'https://github.com/o/r',
    parent: key('9'),
    data: { state: 'open', labels: ['epic'], body: null, history: [], ...data },
    declaration,
    children,
  };
}

const waits = (why: string, closed: number, total: number) =>
  ({ kind: 'stop', reason: 'epic-waits', why, closed, total }) as const;

test('a combined epic with all children closed waits for a submission', () => {
  const children = [1, 2, 3, 4].map((n) => child(n, n === 4 ? { stateReason: 'not_planned' } : {}));
  expect(waitingEpic(epic(combined, children))).toEqual(
    waits('combined acceptance requires a current submission', 4, 4),
  );
});

test('an independent epic with all children closed waits for its close', () => {
  expect(waitingEpic(epic(independent, [child(1), child(2)]))).toEqual(
    waits('the close of the epic did not run', 2, 2),
  );
});

test('an unresolved declaration names its detail', () => {
  const why = waitingEpic(epic({ kind: 'unresolved', reason: 'acceptance: missing' }, [child(1)]));
  expect(why).toMatchObject({ reason: 'epic-waits', why: 'unresolved epic acceptance: acceptance: missing' });
});

test('an open human precondition is the why', () => {
  const history = [{ kind: 'comment', id: 'c1', at: 't', body: '## Before landing\n\nDo it.', own: true }] as const;
  expect(waitingEpic(epic(independent, [child(1)], { history }))).toMatchObject({
    why: 'epic has an unresolved human precondition',
  });
});

test.each([
  ['an open child', epic(independent, [child(1), child(2, { state: 'open', closedAt: null })])],
  ['no children', epic(independent, [])],
  ['a closed state', epic(independent, [child(1)], { state: 'closed' })],
  ['no epic label', epic(independent, [child(1)], { labels: [] })],
])('an epic with %s does not wait', (_name, snapshot) => {
  expect(waitingEpic(snapshot)).toBeNull();
});

test('two waiting stops with another why are different results', () => {
  expect(sameResult(waits('a', 1, 1), waits('a', 1, 1))).toBe(true);
  expect(sameResult(waits('a', 1, 1), waits('b', 1, 1))).toBe(false);
  expect(sameResult(waits('a', 1, 1), waits('a', 2, 2))).toBe(false);
});
