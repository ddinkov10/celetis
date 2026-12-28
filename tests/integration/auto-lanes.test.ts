import { afterEach, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openLab } from '../lab.ts';

let lab: ReturnType<typeof openLab> | undefined;

afterEach(() => lab?.close(), 120_000);

const names = 'triage, feature, bug, chore, hotfix';
const missing = `autoLanes: unattended: true needs this list of the lanes that auto mode takes: ${names}, or [] for none`;
const startLine =
  'daemon: .celetis.yaml sets unattended: auto mode takes the lanes of autoLanes, and no person approves a decision';
const idleLine = 'no auto step can start; auto mode asks again each 60 seconds';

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
const wiring = ['--tracker', 'local', '--hosts', 'claude', '--landing', 'merge', '--suite', 'suite.ts'];

const until = async (what: string, met: () => boolean) => {
  const end = Date.now() + 90_000;
  while (!met()) {
    if (Date.now() > end) throw new Error(`no ${what} in 90 seconds`);
    await Bun.sleep(500);
  }
};

const open = async () => {
  lab = openLab({ claude: fakeClaude });
  const opened = lab;
  const { fixture, project, git, celetis, createIssue } = opened;
  await opened.createProject('');
  writeFileSync(join(project, '.gitignore'), '.celetis/\n');
  await git(project, 'commit', '-am', 'track the settings');
  await celetis(project, 'setup', 'write', ...wiring);
  const config = join(project, '.celetis.yaml');
  const base = `${readFileSync(config, 'utf8')}maxAgents: 5\n`;

  const configure = async (lines: string) => {
    writeFileSync(config, `${base}${lines}`);
    await git(project, 'add', '-A');
    await git(project, 'commit', '-m', 'configure');
    await git(project, 'push', 'origin', 'main');
  };
  const text = (name: string, content: string) => {
    const path = join(fixture, name);
    writeFileSync(path, content);
    return path;
  };
  const createWork = async () => {
    const unrouted = await createIssue('an idea');
    const bug = await createIssue('a wrong output');
    await celetis(project, 'issue', bug, 'route', 'bug');
    const epic = await createIssue('several features');
    await celetis(project, 'issue', epic, 'route', 'feature');
    const child = await createIssue('one feature');
    await celetis(project, 'issue', epic, 'link', child);
    await celetis(project, 'issue', child, 'wontfix', text('reason.md', 'Not needed.\n'));
    const declaration = '{"mode":"independent","rationale":"Each child stands alone."}';
    const body = `# Several features\n\n## Epic acceptance\n\n\`\`\`json\n${declaration}\n\`\`\`\n`;
    await celetis(project, 'issue', epic, 'epic', text('epic.md', body));
    return {
      triage: `/celetis:triage #${unrouted}`,
      bug: `/celetis:bug #${bug}`,
      accept: `/celetis:accept-epic #${epic}`,
    };
  };
  const starts = () =>
    readdirSync(fixture)
      .filter((name) => name.startsWith('claude.'))
      .flatMap((name) => readFileSync(join(fixture, name), 'utf8').split('\n'))
      .filter((line) => line.startsWith('/celetis:'))
      .toSorted();
  const log = () => {
    const path = join(project, '.git/celetis/daemon/daemon.log');
    return existsSync(path) ? readFileSync(path, 'utf8') : '';
  };
  const idle = () => until('idle pick', () => log().includes(idleLine));
  // The wait after the last start lets one more pick show a start that must not come.
  const onlyStarts = async (expected: string[]) => {
    await until(`starts of ${expected.join(', ')}`, () => expected.every((line) => starts().includes(line)));
    await Bun.sleep(10_000);
    expect(starts()).toEqual(expected.toSorted());
  };
  const end = async () => {
    const done = await opened.down();
    expect(done.code, `${done.stdout}${done.stderr}`).toBe(0);
  };
  return { ...opened, config, configure, createWork, starts, log, idle, onlyStarts, end };
};

test('an empty list starts nothing by itself, and an edit applies with no restart', async () => {
  const { project, celetis, createIssue, configure, createWork, starts, log, idle, onlyStarts, end } = await open();
  await configure('unattended: true\nautoLanes: []\n');
  const work = await createWork();
  const key = await createIssue('bump a pin');
  await celetis(project, 'issue', key, 'route', 'chore');
  const chore = `/celetis:chore #${key}`;

  await celetis(project, 'daemon', 'start');
  await idle();
  expect(log()).toContain(startLine);
  expect(starts()).toEqual([]);

  await celetis(project, 'run', key);
  await onlyStarts([chore]);

  await configure('unattended: true\nautoLanes: [bug]\n');
  await onlyStarts([chore, work.bug, work.accept]);
  await celetis(project, 'daemon', 'stop');
  await end();
}, 300_000);

test('an unattended time keeps an empty list and the meaning of a missing list', async () => {
  const { project, celetis, configure, createWork, starts, idle, onlyStarts, end } = await open();
  await configure('autoLanes: []\n');
  const work = await createWork();

  await celetis(project, 'daemon', 'start');
  await celetis(project, 'daemon', 'auto', 'on', '--unattended');
  await idle();
  expect(starts()).toEqual([]);

  await configure('');
  await onlyStarts([work.triage, work.bug, work.accept]);
  await celetis(project, 'daemon', 'stop');
  await end();
}, 300_000);

test('unattended: true with no list is refused', async () => {
  const { project, celetis, config, configure, end } = await open();
  await configure('unattended: true\n');
  const refusal = (...args: string[]) =>
    celetis(project, ...args).then(
      () => 'accepted',
      (error: Error) => error.message,
    );

  const start = await refusal('daemon', 'start');
  expect(start).toContain('exit 3');
  expect(start).toContain(missing);

  const current = readFileSync(config, 'utf8');
  for (const file of [current, current.replace(/^schema: \d+$/m, 'schema: 10')]) {
    writeFileSync(config, file);
    const setup = await refusal('setup', 'write', ...wiring);
    expect(setup).toContain('exit 2');
    expect(setup).toContain(missing);
    expect(readFileSync(config, 'utf8')).toBe(file);
  }
  await end();
}, 300_000);
