import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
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

async function planTask(title: string, sessionId: string) {
  const { project, git } = lab;
  const key = await lab.createIssue(title);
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
  const dispatch = (...args: string[]) =>
    lab.exec(
      lane,
      '/usr/bin/env',
      `CLAUDE_CODE_SESSION_ID=${sessionId}`,
      process.execPath,
      ...bunArgs(entry, ['--agent', 'claude', 'dispatch', ...args]),
    );
  const flags = ['--sdd', sdd as string, '--plugin', join(checkout, 'plugins/celetis')];
  const gate = (task: string, ...command: string[]) =>
    dispatch('gate', key, task, ...(task === 'final' ? [] : flags), '--', ...command);

  const send = async (reply: string) => {
    const { line, pair, dispatch: id, action, child } = JSON.parse(reply);
    const resume = action === 'resume';
    const call = {
      session_id: sessionId,
      tool_use_id: id,
      tool_name: resume ? 'SendMessage' : 'Agent',
      tool_input: resume
        ? { to: child, message: line }
        : { prompt: line, subagent_type: 'celetis:worker', model: pair.model, effort: pair.effort },
    };
    const response = resume ? { success: true, resumedAgentId: child } : { agentId: id, isAsync: true };
    const events = [
      ['before', call],
      ['after', { ...call, tool_response: response }],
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
  const start = async (...args: string[]) => {
    const next = await dispatch('next', key, ...args);
    expect({ code: next.code, stderr: next.stderr }).toEqual({ code: 0, stderr: '' });
    await send(next.stdout);
  };
  return { key, lane, base, dispatch, flags, gate, send, start };
}

test.skipIf(!sdd)(
  'the gate of a plan task needs a commit',
  async () => {
    const { git } = lab;
    const { lane, base, dispatch, flags, gate, start } = await planTask(
      'gate a task',
      '00000000-0000-4000-8000-000000000001',
    );
    const marker = join(lab.fixture, 'marker');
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

test.skipIf(!sdd)(
  'a fix round needs a line for each finding',
  async () => {
    const { git } = lab;
    const { key, lane, dispatch, flags, gate, send, start } = await planTask(
      'fix a finding',
      '00000000-0000-4000-8000-000000000002',
    );
    const folder = join(lane, `.celetis/scratch/build/${key}`);
    const report = join(folder, 'task-1-report.md');
    const findings = join(lab.fixture, 'findings.md');
    const marker = join(lab.fixture, 'marker-fix');
    const readme = 'engine/board/README.md';
    const lines = Array.from({ length: 1300 }, (_, index) => `line ${index + 1}`);
    const commit = async () => {
      writeFileSync(join(lane, readme), `${lines.join('\n')}\n`);
      await git(lane, 'add', readme);
      await git(lane, 'commit', '-m', 'test: change the readme');
    };
    const review = () => dispatch('review', key, '1', 'findings', findings, ...flags);
    const recorded = async () => ({
      show: (await dispatch('show')).stdout,
      state: readFileSync(join(folder, 'task-1.json'), 'utf8'),
      logs: readdirSync(folder).filter((name) => /^gate-1-\d+\.log$/.test(name)),
    });
    const refused = async (act: () => ReturnType<typeof dispatch>) => {
      const before = await recorded();
      const done = await act();
      expect({ code: done.code, stdout: done.stdout }).toMatchObject({ code: 3 });
      expect(await recorded()).toEqual(before);
      const { status, reason } = JSON.parse(done.stdout);
      expect(status).toBe('refused');
      expect(existsSync(marker)).toBe(false);
      return reason as string;
    };

    await git(lane, 'config', 'diff.context', '2000');
    await git(lane, 'config', 'diff.noprefix', 'true');
    await start('1', 'implementer', ...flags);
    await lab.inLab(lane, 'mkdir', '-p', 'engine/board');
    await commit();
    const built = await gate('1', 'true');
    expect({ code: built.code, stderr: built.stderr }).toEqual({ code: 0, stderr: '' });
    await send(built.stdout);

    writeFileSync(findings, 'Fix the first line.\n');
    expect(await refused(review)).toContain('## Finding <id>: <title>');
    writeFileSync(findings, '## Finding 1.1: line 75\n\nCloses by: outputs\n');
    expect(await refused(review)).toContain('Closes by: outputs');
    writeFileSync(
      findings,
      '## Finding 1.1: line 75\n\n## Finding 1.2: line 1217\n\n## Finding 1.3: line 75 by output\n\nCloses by: output\n',
    );
    const answered = await review();
    expect({ code: answered.code, stderr: answered.stderr }).toEqual({ code: 0, stderr: '' });
    const fix = JSON.parse(answered.stdout);
    expect(fix.role).toBe('implementer');
    const forms = ['Finding <id>: fixed at <path>:<line>', 'Finding <id>: no hunk, because <reason>'];
    for (const form of forms) expect(fix.prompt).toContain(form);
    await send(answered.stdout);

    lines[74] = 'a fixed line';
    await commit();
    const claimed = [
      `Finding 1.1: fixed at ${readme}:75`,
      `Finding 1.2: fixed at ${readme}:1217`,
      `Finding 1.3: fixed at ${readme}:75`,
    ].join('\n');
    const gated = () => gate('1', 'touch', marker);
    writeFileSync(report, claimed);
    const missed = await refused(gated);
    for (const part of ['1.2', '1.3', `${readme}:1217`, 'dispatch next']) expect(missed).toContain(part);
    expect(missed).not.toContain('1.1 ');
    expect(missed).toContain('For each finding with no mark');

    const mixed = readFileSync(findings, 'utf8');
    writeFileSync(findings, '## Finding 1.3: line 75 by output\n\nCloses by: output\n');
    const marked = await refused(gated);
    expect(marked).toContain('1.3 closes by output');
    expect(marked).not.toContain(forms[0]);
    writeFileSync(findings, mixed);

    rmSync(report);
    const unreported = await refused(gated);
    expect(unreported).toContain('1.1 ');
    expect(unreported).toContain('1.2 ');
    expect(unreported).toContain('1.3 ');
    writeFileSync(report, claimed);
    renameSync(findings, `${findings}.away`);
    expect(await refused(gated)).toContain('findings.md');
    renameSync(`${findings}.away`, findings);

    const again = await dispatch('next', key, '1', 'implementer', ...flags);
    expect({ code: again.code, stderr: again.stderr }).toEqual({ code: 0, stderr: '' });
    expect(JSON.parse(again.stdout)).toMatchObject({ attempt: fix.attempt, round: fix.round });
    for (const form of forms) expect(JSON.parse(again.stdout).prompt).toContain(form);
    await send(again.stdout);
    writeFileSync(
      report,
      claimed
        .replace(`fixed at ${readme}:1217`, 'no hunk, because the text is right')
        .replace(`Finding 1.3: fixed at ${readme}:75`, 'Finding 1.3: no hunk, because the command stopped'),
    );
    const passed = await gated();
    expect({ code: passed.code, stderr: passed.stderr }).toEqual({ code: 0, stderr: '' });
    expect(JSON.parse(passed.stdout)).toMatchObject({ status: 'ready', role: 'reviewer' });
    for (const form of forms) expect(JSON.parse(passed.stdout).prompt).not.toContain(form);
    expect(existsSync(marker)).toBe(true);
    await send(passed.stdout);

    rmSync(marker);
    writeFileSync(findings, '## Finding 1.1: line 75 again\n');
    expect(await refused(review)).toContain('1.1');
  },
  240_000,
);
