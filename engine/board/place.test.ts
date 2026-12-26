import { expect, test } from 'bun:test';
import { bunArgs } from '../lib/process/process.ts';
import type { Terminal } from '../lib/terminal/types.ts';
import { sessionsOf } from './place.ts';

const sessionsOfForeground = (foreground: string[]) =>
  sessionsOf(
    [
      {
        id: 't1',
        host: 'claude',
        status: 'idle',
        kind: null,
        statusMs: 0,
        turn: 0,
        labels: {},
        cwd: '/repo',
        foreground,
        tab: null,
      } as Terminal,
    ],
    () => true,
    new Set(),
  );

test('an independent tab of an older engine version is a session', () => {
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/engine/intake.ts', [])])).toHaveLength(1);
});

test('a launcher command of an older engine version is one session', () => {
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/engine/celetis', ['intake'])])).toHaveLength(1);
  expect(
    sessionsOfForeground(['bun', ...bunArgs('/old/engine/celetis', ['--agent', 'claude', 'intake'])]),
  ).toHaveLength(1);
});

test('a tab outside an engine folder or of another command is not a session', () => {
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/tools/intake.ts', [])])).toHaveLength(0);
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/engine/daemon.ts', [])])).toHaveLength(0);
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/tools/celetis', ['intake'])])).toHaveLength(0);
});
