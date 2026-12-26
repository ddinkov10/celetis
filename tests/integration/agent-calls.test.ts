import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { commands } from '../../engine/lib/contract/contract.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { openLab } from '../lab.ts';

const checkout = resolve(import.meta.dir, '../..');
const entry = join(checkout, 'engine/celetis');
const hooks = JSON.parse(readFileSync(join(checkout, 'plugins/celetis/hooks/hooks.json'), 'utf8'));
const sessionHook: string = hooks.hooks.SessionStart?.[0]?.hooks[0]?.command ?? 'true';

function newestSdd(): string | undefined {
  const cache = join(homedir(), '.claude/plugins/cache');
  const list = (folder: string) => (existsSync(folder) ? readdirSync(folder) : []);
  return list(cache)
    .flatMap((market) => {
      const folder = join(cache, market, 'superpowers');
      return list(folder).map((version) => ({ version, folder: join(folder, version) }));
    })
    .sort((a, b) => Bun.semver.order(b.version, a.version))
    .map(({ folder }) => join(folder, 'skills/subagent-driven-development'))
    .find((folder) => existsSync(folder));
}

const sdd = newestSdd();
let lab: ReturnType<typeof openLab>;

beforeAll(async () => {
  lab = openLab();
  await lab.createProject('');
}, 120_000);

afterAll(() => lab.close(), 120_000);

const celetis = (cwd: string, ...args: string[]) =>
  lab.exec(cwd, process.execPath, ...bunArgs(entry, ['--agent', 'claude', ...args]));

test('each public command answers --help', async () => {
  const listed = commands.filter(({ internal, command }) => !internal && command !== 'capscore');
  for (const command of new Set(listed.map((entry) => entry.command))) {
    const done = await celetis(lab.project, command, '--help');
    expect({ command, code: done.code, stderr: done.stderr }).toEqual({ command, code: 0, stderr: '' });
    expect(done.stdout.split('\n')[0]).toStartWith('celetis ');
  }
  const whole = await celetis(lab.project, 'issue', '--help');
  const narrow = await celetis(lab.project, 'issue', '1', 'view', '--help');
  expect({ code: narrow.code, stdout: narrow.stdout }).toEqual({ code: 0, stdout: whole.stdout });
  expect((await celetis(lab.project, 'nope', '--help')).code).toBe(2);
}, 120_000);

test('a word after -- is no help request', async () => {
  const done = await celetis(lab.project, 'dispatch', 'gate', '1', 'final', '--', 'tool', '--help');
  expect(done.code === 0 && done.stdout.startsWith('celetis ')).toBe(false);
}, 120_000);

async function runHook(file: string, ...environment: string[]) {
  const done = await lab.exec(
    lab.fixture,
    '/usr/bin/env',
    '-u',
    'CLAUDE_CODE_SHELL',
    '-u',
    'CLAUDE_ENV_FILE',
    ...environment,
    'sh',
    '-c',
    sessionHook,
  );
  expect({ code: done.code, stdout: done.stdout, stderr: done.stderr }).toEqual({ code: 0, stdout: '', stderr: '' });
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

test.skipIf(!Bun.which('zsh'))(
  'the session hook lets zsh pass an unmatched glob',
  async () => {
    for (const [i, shell] of ['/bin/zsh', '/opt/bashful/bin/zsh'].entries()) {
      const file = join(lab.fixture, `env-zsh-${i}`);
      const set = [`SHELL=${shell}`, `CLAUDE_ENV_FILE=${file}`];
      expect(await runHook(file, ...set)).not.toBe('');
      await runHook(file, ...set);
      const zsh = await lab.exec(lab.fixture, 'zsh', '-f', '-c', '. "$1"; echo *.absent', 'sh', file);
      expect({ code: zsh.code, stdout: zsh.stdout }).toEqual({ code: 0, stdout: '*.absent\n' });
      const bash = await lab.exec(lab.fixture, 'bash', '--norc', '-c', '. "$1"', 'sh', file);
      expect({ code: bash.code, stdout: bash.stdout, stderr: bash.stderr }).toEqual({
        code: 0,
        stdout: '',
        stderr: '',
      });
    }
  },
  120_000,
);

test('the session hook writes nothing for bash', async () => {
  const cases = [['SHELL=/bin/bash'], ['SHELL=/usr/bin/bash.exe'], ['CLAUDE_CODE_SHELL=/bin/bash', 'SHELL=/bin/zsh']];
  for (const [i, set] of cases.entries()) {
    const file = join(lab.fixture, `env-bash-${i}`);
    expect({ set, written: await runHook(file, ...set, `CLAUDE_ENV_FILE=${file}`) }).toEqual({ set, written: '' });
  }
  await runHook(join(lab.fixture, 'env-none'), 'SHELL=/bin/zsh');
}, 120_000);

test.skipIf(!sdd)(
  'the gate of a plan task needs a commit',
  async () => {
    const { project, git } = lab;
    const key = await lab.createIssue('gate a task');
    await lab.celetis(project, 'issue', key, 'route', 'chore');
    const lane = await lab.celetis(project, 'worktree', key);
    const base = await git(lane, 'rev-parse', 'HEAD');
    await lab.inLab(lane, 'mkdir', '-p', '.celetis/scratch/plans');
    writeFileSync(
      join(lane, `.celetis/scratch/plans/${key}.md`),
      [
        '# A plan',
        '',
        `Lessons read at: ${base}`,
        '',
        '## Global Constraints',
        '',
        '- None.',
        '',
        '### Task 1: A change',
        '',
        'CAP: J1 V0 B1 N0 S0 X0 = 2',
        'CAP reason: a small change.',
        '',
        '**Lesson rules:** none.',
        '',
        '- [ ] **Step 1:** Change a file.',
        '',
      ].join('\n'),
    );
    const sessionId = '00000000-0000-4000-8000-000000000001';
    const dispatch = (...args: string[]) =>
      lab.exec(
        lane,
        '/usr/bin/env',
        `CLAUDE_CODE_SESSION_ID=${sessionId}`,
        process.execPath,
        ...bunArgs(entry, ['--agent', 'claude', 'dispatch', ...args]),
      );
    const flags = ['--sdd', sdd as string, '--plugin', join(checkout, 'plugins/celetis')];
    const marker = join(lab.fixture, 'marker');
    const gate = (task: string, ...command: string[]) =>
      dispatch('gate', key, task, ...(task === 'final' ? [] : flags), '--', ...command);

    const start = async (...args: string[]) => {
      const next = await dispatch('next', key, ...args);
      expect({ code: next.code, stderr: next.stderr }).toEqual({ code: 0, stderr: '' });
      const { line, pair, dispatch: id } = JSON.parse(next.stdout);
      const call = {
        session_id: sessionId,
        tool_use_id: id,
        tool_name: 'Agent',
        tool_input: { prompt: line, subagent_type: 'celetis:worker', model: pair.model, effort: pair.effort },
      };
      const events = [
        ['before', call],
        ['after', { ...call, tool_response: { agentId: id, isAsync: true } }],
      ] as const;
      for (const [event, input] of events) {
        const hooked = await lab.exec(
          lane,
          'sh',
          '-c',
          'input=$1; shift; printf %s "$input" | "$@"',
          'sh',
          JSON.stringify(input),
          process.execPath,
          ...bunArgs(entry, ['--agent', 'claude', 'dispatch', 'hook', event]),
        );
        expect({ code: hooked.code, stdout: hooked.stdout }).toEqual({ code: 0, stdout: '' });
      }
    };
    await start('1', 'implementer', ...flags);
    const before = (await dispatch('show')).stdout;
    for (const command of [['touch', marker], ['false']]) {
      const refused = await gate('1', ...command);
      expect({ code: refused.code, stdout: refused.stdout }).toMatchObject({
        code: 3,
        stdout: expect.stringContaining(`empty commit range: no commit after ${base}`),
      });
    }
    expect(existsSync(marker)).toBe(false);
    expect((await dispatch('show')).stdout).toBe(before);

    writeFileSync(join(lane, 'change.txt'), 'change\n');
    await git(lane, 'add', 'change.txt');
    await git(lane, 'commit', '-m', 'test: add the change');
    const passed = await gate('1', 'touch', marker);
    expect({ code: passed.code, stderr: passed.stderr }).toEqual({ code: 0, stderr: '' });
    expect(JSON.parse(passed.stdout)).toMatchObject({ status: 'ready', role: 'reviewer' });
    expect(existsSync(marker)).toBe(true);

    await start('final', 'implementer', '1', '0', '1', '0', '0', '0', '--bias', '0');
    const other = join(lab.fixture, 'marker-final');
    await gate('final', 'touch', other);
    expect(existsSync(other)).toBe(true);
  },
  120_000,
);
