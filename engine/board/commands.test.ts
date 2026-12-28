import { expect, test } from 'bun:test';
import { commandHost, daemonCommand, diffCommand, landCommand, queueNote } from './commands.ts';

const where = 'Run it in a terminal, in the main checkout:';
const number = '21' as Parameters<typeof landCommand>[1];
const land = "celetis --agent opencode land 21 'your subject'";
const after = 'Replace your subject with the subject line of the commit.';

test('a command says what it does and where to run it, and names no placeholder', () => {
  const commands = [
    landCommand('opencode', number, 'trunk'),
    landCommand('opencode', number, 'new state'),
    diffCommand('abc', 'def'),
    daemonCommand('start'),
    daemonCommand('auto on'),
    daemonCommand('auto off'),
  ];
  expect(commands).toEqual([
    { does: `This command puts the change on the trunk. ${where}`, line: land, after },
    {
      does: `This command holds the current content of the branch instead, and its card then has Land. ${where}`,
      line: land,
      after,
    },
    { does: `This command shows what changed on the branch. ${where}`, line: 'git diff abc..def', after: null },
    { does: `This command starts the daemon. ${where}`, line: 'celetis daemon start', after: null },
    { does: `This command turns auto mode on. ${where}`, line: 'celetis daemon auto on', after: null },
    { does: `This command turns auto mode off. ${where}`, line: 'celetis daemon auto off', after: null },
  ]);
  for (const { line } of commands) expect(line).not.toContain('<');
});

test('the host of a command is the host that would start, else the first of the order, else the first known', () => {
  const picker = { order: { order: ['codex', 'claude'] } };
  const registry = { opencode: {}, claude: {} };
  const host = (next: unknown, read: unknown = picker) =>
    commandHost({ next, picker: read, registry } as unknown as Parameters<typeof commandHost>[0]);
  expect(host({ kind: 'start', host: 'opencode' })).toBe('opencode');
  expect(host({ kind: 'wait', blocked: [], nextResetAt: null })).toBe('codex');
  expect(host(null, null)).toBe('opencode');
});

test('a queue row says what its stop needs without a command', () => {
  const act = 'Run the act.';
  const note = (next: unknown, current: unknown = {}) =>
    queueNote({ current, act } as Parameters<typeof queueNote>[0], next as Parameters<typeof queueNote>[1]);
  expect(note({ kind: 'stop', reason: 'deferred' })).toBe('You deferred this issue. Press Bring back on its card.');
  expect(note({ kind: 'stop', reason: 'land-by-hand' })).toBe(
    'Its change waits for a landing by hand. Open its details on the board for the command.',
  );
  expect(note({ kind: 'run', step: 'implement' }, null)).toBe('The stop of this issue is over. Use Try again.');
  expect(note(null, null)).toBeNull();
  expect(note(undefined, null)).toBeNull();
  expect(note({ kind: 'run', step: 'implement' })).toBe(act);
  expect(note({ kind: 'stop', reason: 'held' })).toBe(act);
  expect(note(null)).toBe(act);
});

test('a queue row with no current step never shows the stored act of an earlier stop', () => {
  const stored = 'Run celetis --agent <host> issue 21 undefer to bring it back.';
  const note = (next: unknown) => queueNote({ current: null, act: stored }, next as Parameters<typeof queueNote>[1]);
  const stop = (reason: string) => note({ kind: 'stop', reason });
  for (const reason of ['finished', 'wontfix']) expect(stop(reason)).toBe('Fix the cause, then use Try again.');
  for (const reason of ['needs-info', 'ready-for-human', 'human-step', 'several-lanes', 'held', 'released', 'epic'])
    expect(stop(reason)).toBeNull();
  expect(stop('epic-waits')).toBeNull();
  for (const reason of ['dirty', 'unread-tree', 'landing', 'unreadable'])
    expect(note({ kind: 'observed', reason })).toBeNull();
});
