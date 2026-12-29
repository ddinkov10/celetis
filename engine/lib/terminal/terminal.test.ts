import { expect, spyOn, test } from 'bun:test';
import { type Exec, requireTerminals, terminalState, waitTerminal } from './terminal.ts';

const notFound = '{"error":{"hint":"see `hc ls --all`","kind":"not_found","message":"no terminal \\"t9\\""}}';

const answering = (code: number, stdout = '', stderr = '') => {
  const calls: Parameters<Exec>[] = [];
  const exec: Exec = async (...args) => {
    calls.push(args);
    return { code, stdout, stderr };
  };
  return { calls, exec };
};

test('a wait gives a cause only for a failed call', async () => {
  const cause = (code: number, stdout?: string, stderr?: string) =>
    waitTerminal('t9', 60, { exec: answering(code, stdout, stderr).exec });
  expect(await cause(0, '{"ended":false,"reason":"timeout"}')).toBeNull();
  expect(await cause(3, '', notFound)).toBeNull();
  expect(await cause(1)).toBe('hc exited 1');
  expect(await cause(1, '', '{"error":{"kind":"io","message":"pipe closed"}}')).toBe('pipe closed');
  expect(await cause(143, '', 'Command failed: hc wait t9 --timeout 60 --json')).toBe('hc exited 143');
  const { exec } = answering(1);
  expect(await waitTerminal('t9', 60, { exec, signal: AbortSignal.abort() })).toBeNull();
});

test('a wait is limited to its own timeout plus 15 seconds', async () => {
  const { calls, exec } = answering(0);
  await waitTerminal('t9', 60, { exec });
  expect(calls).toEqual([['hc', ['wait', 't9', '--timeout', '60', '--json'], { signal: undefined, timeout: 75_000 }]]);
});

test('a wait runs no call for an unsafe id', async () => {
  const { calls, exec } = answering(0);
  expect(await waitTerminal('-x', 60, { exec })).toBe('the terminal id is not safe');
  expect(calls).toEqual([]);
});

test('a terminal is ended only on a definite answer', async () => {
  const state = (code: number, stdout?: string, stderr?: string) =>
    terminalState('t9', answering(code, stdout, stderr).exec);
  expect(await state(0, '{"address":"t9","state":"live"}')).toBe('live');
  expect(await state(0, '{"address":"t9","state":"finished"}')).toBe('ended');
  expect(await state(3, '', notFound)).toBe('ended');
  expect(await state(1)).toBe('unknown');
  expect(await state(143)).toBe('unknown');
});

test('a bad list of spaces names Herdr', async () => {
  const which = spyOn(Bun, 'which').mockReturnValue('/bin/hc');
  const exec: Exec = async (command) => ({ code: 0, stdout: command === 'hc' ? '{"terminals":[]}' : '{}', stderr: '' });
  try {
    await expect(requireTerminals(exec, {})).rejects.toThrow('Herdr gave no list of spaces');
  } finally {
    which.mockRestore();
  }
});
