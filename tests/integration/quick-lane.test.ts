import { afterEach, expect, test } from 'bun:test';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openLab } from '../lab.ts';

let lab: ReturnType<typeof openLab> | undefined;

afterEach(() => lab?.close(), 120_000);

const open = async (hold = false, suite: (log: string) => string = () => '', claude?: string) => {
  lab = openLab({ claude });
  const opened = lab;
  const { fixture, project, git, celetis } = opened;
  const suiteLog = join(fixture, 'suite.log');
  await opened.createProject(suite(suiteLog));
  if (hold) {
    const config = join(project, '.celetis.yaml');
    writeFileSync(config, `${readFileSync(config, 'utf8')}holdLanding: true\n`);
    await git(project, 'commit', '-am', 'hold each landing');
    await git(project, 'push', 'origin', 'main');
  }
  const view = async (key: string) =>
    JSON.parse(await celetis(project, 'issue', key, 'view')) as { state: string; labels: string[] };
  const change = async (lane: string) => {
    writeFileSync(join(lane, 'change.txt'), 'change\n');
    await git(lane, 'add', 'change.txt');
    await git(lane, 'commit', '-m', 'fix: change');
  };
  return { ...opened, suiteLog, view, change };
};

const down = async () => {
  const done = await lab?.down();
  expect(done?.code, `${done?.stdout}${done?.stderr}`).toBe(0);
};

test('route quick sets the label and the branch prefix', async () => {
  const { project, git, celetis, createIssue, view } = await open();
  const key = await createIssue('fix a typo');
  expect((await view(key)).labels).not.toContain('quick-lane');

  await celetis(project, 'issue', key, 'route', 'quick');
  expect((await view(key)).labels).toEqual(['quick-lane']);
  const lane = await celetis(project, 'worktree', key);
  expect(await git(lane, 'branch', '--show-current')).toStartWith(`quick/${key}-`);
  await down();
});

test('route quick refuses a held change', async () => {
  const { fixture, project, celetis, cloud, createIssue, view, change } = await open(true);
  const text = join(fixture, 'text.md');
  writeFileSync(text, 'The text.\n');
  const build = async (title: string) => {
    const key = await createIssue(title);
    await celetis(project, 'issue', key, 'route', 'feature');
    await celetis(project, 'issue', key, 'spec', text);
    await celetis(project, 'issue', key, 'plan', text);
    await change(await celetis(project, 'worktree', key));
    await celetis(project, 'issue', key, 'built');
    return key;
  };
  const built = await build('a built feature');
  const held = await build('a held feature');
  const landed = await cloud(project, 'land', held, 'fix: change');
  expect(landed.code, landed.stderr).toBe(9);

  for (const [key, labels] of [
    [built, ['enhancement']],
    [held, ['enhancement', 'hold-landing']],
  ] as const) {
    expect((await view(key)).labels.toSorted()).toEqual([...labels]);
    await expect(celetis(project, 'issue', key, 'route', 'quick')).rejects.toThrow('exit 3');
    expect((await view(key)).labels.toSorted()).toEqual([...labels]);
  }
  await down();
});

test('a quick change lands by the daemon', async () => {
  const { origin, project, git, celetis, createIssue, view, change, suiteLog } = await open(
    true,
    (log) => `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(log)}, \`\${process.ppid}\\n\`);
`,
  );
  const base = await git(origin, 'rev-parse', 'main');
  const key = await createIssue('change a file');
  await celetis(project, 'issue', key, 'route', 'quick');
  await change(await celetis(project, 'worktree', key));
  const daemonPid = /daemon: started PID (\d+)/.exec(await celetis(project, 'daemon', 'start'))?.[1];

  await celetis(project, 'land', key, 'fix: change');

  expect(readFileSync(suiteLog, 'utf8')).toBe(`${daemonPid}\n`);
  expect(await git(origin, 'log', '--format=%s', `${base}..main`)).toBe(`fix: change (#${key})`);
  expect((await view(key)).state).toBe('closed');
  await celetis(project, 'daemon', 'stop');
  await down();
});

const plugins = JSON.stringify([
  { id: 'celetis@celetis', scope: 'user', enabled: true, installPath: join(import.meta.dir, '../../plugins/celetis') },
]);
const fakeClaude = `#!/bin/sh
[ "$1" = --version ] && echo '2.1.358 (Claude Code)' && exit 0
[ "$*" = 'plugin list --json' ] && echo '${plugins}' && exit 0
log="$(dirname "$0")/.."
printf '%s\\n' "$@" > "$log/call.$$"
mv "$log/call.$$" "$log/claude.$$"
exec sleep 600
`;

test('auto mode starts no quick issue', async () => {
  const { fixture, project, git, inLab, celetis, createIssue, view } = await open(false, () => '', fakeClaude);
  expect(await inLab(project, 'which', 'claude')).toBe(join(fixture, 'bin/claude'));
  writeFileSync(join(project, '.gitignore'), '.celetis/\n');
  await git(project, 'commit', '-am', 'track the settings');
  const wiring = ['--tracker', 'local', '--hosts', 'claude', '--landing', 'merge', '--suite', 'suite.ts'];
  await celetis(project, 'setup', 'write', ...wiring);
  const config = join(project, '.celetis.yaml');
  writeFileSync(
    config,
    `${readFileSync(config, 'utf8')}unattended: true\nautoLanes: [triage, feature, bug, chore, hotfix]\n`,
  );
  await git(project, 'add', '-A');
  await git(project, 'commit', '-m', 'unattended');
  await git(project, 'push', 'origin', 'main');

  const quick = await createIssue('fix a typo');
  await celetis(project, 'issue', quick, 'route', 'quick');
  const chore = await createIssue('bump a pin');
  await celetis(project, 'issue', chore, 'route', 'chore');

  const starts = (invocation: string) =>
    readdirSync(fixture)
      .filter((name) => name.startsWith('claude.'))
      .map((name) => readFileSync(join(fixture, name), 'utf8').split('\n'))
      .filter((args) => args.includes(invocation));
  const started = async (invocation: string) => {
    const end = Date.now() + 60_000;
    while (starts(invocation).length === 0) {
      if (Date.now() > end) throw new Error(`no start of ${invocation}\n${await celetis(project, 'daemon', 'status')}`);
      await Bun.sleep(500);
    }
    return starts(invocation);
  };

  await celetis(project, 'daemon', 'start');
  const [choreArgs] = await started(`/celetis:chore #${chore}`);
  expect(choreArgs).toContain('- unattended: yes');
  expect(choreArgs).toContain('AskUserQuestion');
  expect(starts(`/celetis:quick #${quick}`)).toEqual([]);

  await celetis(project, 'run', quick);
  const quickStarts = await started(`/celetis:quick #${quick}`);
  expect(quickStarts).toHaveLength(1);
  expect(quickStarts[0]).not.toContain('- unattended: yes');
  expect(quickStarts[0]).not.toContain('AskUserQuestion');
  expect((await view(quick)).labels).toContain('quick-lane');
  await celetis(project, 'daemon', 'stop');
  await down();
});
