import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import {
  type Duty,
  type DutyEvent,
  dutyAfter,
  dutyShape,
  home,
  limitNoteDue,
  opensUsed,
  type RunFailure,
  resumeRefusal,
  sameFailure,
  stageOf,
} from './duty.ts';

const failure = (issue: string, part: Partial<RunFailure> = {}): RunFailure => ({
  issue: issue as IssueKey,
  step: 'implement',
  cause: null,
  error: null,
  detail: `detail ${issue}`,
  at: 1,
  ...part,
});
const unknown = (issue: string) => failure(issue, { cause: 'unknown' });
const noCause = (issue: string) => failure(issue);

const wanted: Duty = { ...home, state: 'wanted', opens: [1] };
const ready: Duty = { ...wanted, together: true, autoStop: 'run', failures: [unknown('1')] };
const full: Duty = { ...ready, opens: [1, 2, 3] };
const stopped: Duty = { ...full, state: 'stopped' };
const sentHome: Duty = { ...ready, state: 'home', together: false, opens: [] };

const cleared = { failures: [], autoStop: null };
const ended = { ...cleared, together: false };
const selection = { explicit: 'claude' } as const;
const states = { home: sentHome, wanted: full, stopped };

const rows: [DutyEvent, Record<keyof typeof states, Partial<Duty> | null>][] = [
  [
    { type: 'YOU_OPENED_CHIEF', selection, lived: false },
    {
      home: { state: 'wanted', selection, opens: [] },
      wanted: { state: 'wanted', selection, opens: [] },
      stopped: { state: 'wanted', selection, opens: [] },
    },
  ],
  [
    { type: 'YOU_OPENED_CHIEF', selection, lived: true },
    {
      home: { state: 'wanted', selection, opens: [] },
      wanted: { state: 'wanted', selection },
      stopped: { state: 'wanted', selection, opens: [] },
    },
  ],
  [
    { type: 'YOU_LEFT' },
    {
      home: { state: 'wanted', together: true, ...cleared },
      wanted: { together: true, ...cleared },
      stopped: { state: 'wanted', together: true, ...cleared },
    },
  ],
  [
    { type: 'YOU_SENT_CHIEF_HOME' },
    {
      home: {},
      wanted: { state: 'home', together: false, opens: [] },
      stopped: { state: 'home', together: false, opens: [] },
    },
  ],
  [{ type: 'YOU_TURNED_AUTO_ON' }, { home: cleared, wanted: cleared, stopped: cleared }],
  [{ type: 'YOU_TURNED_AUTO_OFF' }, { home: ended, wanted: ended, stopped: ended }],
  [{ type: 'COMPUTER_RESTARTED' }, { home: ended, wanted: ended, stopped: ended }],
  [
    { type: 'RUN_FAILED', failure: noCause('2') },
    {
      home: { failures: [unknown('1'), noCause('2')] },
      wanted: { failures: [unknown('1'), noCause('2')] },
      stopped: { failures: [unknown('1'), noCause('2')] },
    },
  ],
  [{ type: 'CHIEF_TURNED_AUTO_ON' }, { home: null, wanted: { autoStop: null }, stopped: null }],
  [
    { type: 'CHIEF_OPENED_AGAIN', at: 4 },
    { home: null, wanted: null, stopped: null },
  ],
  [
    { type: 'OPENS_USED_UP', at: 4 },
    { home: null, wanted: { state: 'stopped' }, stopped: null },
  ],
];

test.each(rows)('%j from each state', (event, expected) => {
  for (const name of Object.keys(states) as (keyof typeof states)[]) {
    const part = expected[name];
    expect(dutyAfter(states[name], event)).toEqual(part && { ...states[name], ...part });
  }
});

test('an open with room counts, and an early stop is refused', () => {
  expect(dutyAfter(wanted, { type: 'CHIEF_OPENED_AGAIN', at: 4 })?.opens).toEqual([1, 4]);
  expect(dutyAfter(wanted, { type: 'OPENS_USED_UP', at: 4 })).toBeNull();
});

test('a fourth open is refused', () => {
  const used: Duty = { ...home, state: 'wanted', opens: [1, 2, 3] };
  expect(dutyAfter(used, { type: 'CHIEF_OPENED_AGAIN', at: 4 })).toBeNull();
  expect(dutyAfter(used, { type: 'OPENS_USED_UP', at: 4 })?.state).toBe('stopped');
  expect(dutyAfter(used, { type: 'CHIEF_OPENED_AGAIN', at: 86_400_002 })?.opens).toEqual([3, 86_400_002]);
  expect(opensUsed({ ...used, state: 'stopped' }, 1e12)).toBe(3);
  expect(opensUsed(used, 1e12)).toBe(0);
});

test.each([
  [{ together: false }, 'off', 'not started together'],
  [{}, 'on', 'auto mode is on'],
  [{}, 'stopping', 'auto mode still ends'],
  [{ autoStop: 'error' }, 'off', 'did not stop by a failed run'],
  [{ autoStop: null }, 'off', 'did not stop by a failed run'],
  [{ failures: [unknown('1'), noCause('2'), unknown('3')] }, 'off', 'the same failure came twice'],
] as const)('resume is refused: %p %p', (part, auto, line) =>
  expect(resumeRefusal({ ...ready, ...part }, auto)).toContain(line),
);

test('resume after a first failure', () => expect(resumeRefusal(ready, 'off')).toBeNull());

test('a second entry after the chief turned auto mode on', () => {
  const on = dutyAfter(ready, { type: 'CHIEF_TURNED_AUTO_ON' }) as Duty;
  const other = dutyAfter(on, { type: 'RUN_FAILED', failure: noCause('2') }) as Duty;
  expect(resumeRefusal(other, 'off')).toBeNull();
  const again = dutyAfter(on, { type: 'RUN_FAILED', failure: unknown('2') }) as Duty;
  expect(dutyAfter(again, { type: 'CHIEF_TURNED_AUTO_ON' })).toBeNull();
});

test('a later run does not hide an internal error', () =>
  expect(dutyAfter({ ...ready, autoStop: 'error' }, { type: 'RUN_FAILED', failure: noCause('2') })?.autoStop).toBe(
    'error',
  ));

test('a first failed run sets the way of the stop', () =>
  expect(dutyAfter(home, { type: 'RUN_FAILED', failure: noCause('2') })?.autoStop).toBe('run'));

test('the same failure has an equal cause and error', () => {
  expect(sameFailure(unknown('1'), unknown('2'))).toBe(true);
  expect(sameFailure(unknown('1'), noCause('1'))).toBe(false);
  const login = failure('1', { cause: 'setup-fault', error: 'authentication_failed' });
  expect(sameFailure(login, { ...login, error: 'model_not_found' })).toBe(false);
});

test.each([
  [home, true, false, 'noChief'],
  [wanted, true, false, 'open.works'],
  [wanted, true, true, 'open.limited'],
  [wanted, false, true, 'closed'],
  [stopped, false, false, 'stopped'],
] as const)('stage of %#', (duty, lives, limited, stage) => expect(stageOf(duty, lives, limited)).toBe(stage));

test.each([
  [null, 59, false],
  [null, 60, true],
  [60, 119, false],
  [60, 120, true],
] as const)('a limit note after the last one at %p, at %p minutes', (last, now, due) =>
  expect(limitNoteDue(0, last === null ? null : last * 60_000, now * 60_000)).toBe(due),
);

test('the record shape refuses an unknown field', () => {
  expect(dutyShape.parse(ready)).toEqual(ready);
  expect(dutyShape.safeParse({ ...home, extra: 1 }).success).toBe(false);
});
