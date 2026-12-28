import { afterAll, beforeAll, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { decisionForms } from '../../engine/lib/handoff/decisions.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { openLab } from '../lab.ts';

const entry = resolve(import.meta.dir, '../../engine/celetis');
const session = '00000000-0000-4000-8000-000000000652';
const digits = ['1', '0', '1', '0', '0', '0', '--bias', '0'];
const feed =
  'const [input, ...words] = process.argv.slice(1); const done = Bun.spawnSync([process.execPath, ...words], { stdin: Buffer.from(input) }); process.stdout.write(done.stdout); process.stderr.write(done.stderr); process.exit(done.exitCode)';
const touch = 'await Bun.write(process.argv[1], "x")';
let lab: ReturnType<typeof openLab>;

beforeAll(async () => {
  lab = openLab({ herdr: false, env: { CLAUDE_CODE_SESSION_ID: session } });
  await lab.createProject('');
}, 120_000);

afterAll(() => lab.close(), 120_000);

const record = (...items: string[]) => ['# A record', '', '## Decision', '', ...items, ''].join('\n');

async function repository(name: string, folder: string) {
  const root = join(lab.fixture, name);
  const project = join(root, folder);
  await lab.git(lab.fixture, 'init', '-b', 'main', root);
  mkdirSync(project, { recursive: true });
  for (const file of ['.celetis.yaml', '.gitignore']) copyFileSync(join(lab.project, file), join(project, file));

  const git = (...args: string[]) => lab.git(project, ...args);
  const commit = async (files: Record<string, string>) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(project, path)), { recursive: true });
      writeFileSync(join(project, path), text);
    }
    await git('add', '-A');
    await git('commit', '-m', 'test: change');
  };
  const conflict = async () => {
    const merged = await lab.exec(project, 'git', 'merge', 'main');
    expect({ code: merged.code, stdout: merged.stdout }).toMatchObject({ code: 1 });
  };

  const key = await lab.createIssue(`merge ${name}`);
  const dispatch = (...args: string[]) =>
    lab.exec(project, process.execPath, ...bunArgs(entry, ['--agent', 'claude', 'dispatch', ...args]));
  const next = async (task: string) => {
    const done = await dispatch('next', key, task, 'implementer', ...digits);
    expect({ code: done.code, stderr: done.stderr }).toEqual({ code: 0, stderr: '' });
    const reply = JSON.parse(done.stdout);
    const call = {
      session_id: session,
      tool_use_id: reply.dispatch,
      tool_name: reply.action === 'resume' ? 'SendMessage' : 'Agent',
      tool_input:
        reply.action === 'resume'
          ? { to: reply.child, message: reply.line }
          : { prompt: reply.line, subagent_type: 'celetis:worker', model: reply.pair.model, effort: reply.pair.effort },
    };
    const response =
      reply.action === 'resume'
        ? { success: true, resumedAgentId: reply.child }
        : { agentId: reply.dispatch, isAsync: true };
    for (const [event, input] of [
      ['before', call],
      ['after', { ...call, tool_response: response }],
    ] as const) {
      const hooked = await lab.exec(
        project,
        process.execPath,
        '-e',
        feed,
        JSON.stringify(input),
        ...bunArgs(entry, ['--agent', 'claude', 'dispatch', 'hook', event]),
      );
      expect({ code: hooked.code, stdout: hooked.stdout }).toEqual({ code: 0, stdout: '' });
    }
    return reply;
  };
  const marker = join(lab.fixture, `marker-${name}`);
  const gate = (task: string) => dispatch('gate', key, task, '--', process.execPath, '-e', touch, marker);
  const folderOfBuild = join(project, `.celetis/scratch/build/${key}`);
  return { root, project, key, git, commit, conflict, dispatch, next, gate, marker, build: folderOfBuild };
}

for (const [name, folder] of [
  ['at-root', '.'],
  ['in-app', 'app'],
] as const)
  test(`a merge task needs a line for each changed decision (${name})`, async () => {
    const { root, project, key, git, commit, conflict, dispatch, next, gate, marker, build } = await repository(
      name,
      folder,
    );
    await commit({ 'docs/adr/0001-base.md': record('- The base.'), 'notes.md': 'base\n' });
    await git('checkout', '-b', 'lane');
    await commit({ 'docs/adr/0002-lane.md': record('1. Lane one.', '2. Lane two.') });
    await git('checkout', 'main');
    await commit({ 'docs/adr/0004-early.md': record('- Early.') });
    await git('checkout', 'lane');
    await git('merge', '--no-ff', '--no-edit', 'main');
    await commit({ 'notes.md': 'lane\n' });
    await git('checkout', 'main');
    await commit({
      'docs/adr/0001-base.md': record('- The base.').replace('# A record', '# A changed title'),
      'docs/adr/0002-trunk.md': record('The trunk decides:', '', '- Trunk one.', '- Trunk two.'),
      'docs/adr/README.md': record('- The index.'),
      'docs/adr/template.md': record('- The template.'),
      'notes.md': 'trunk\n',
    });
    await git('checkout', 'lane');
    await Bun.sleep(1100);

    await next('land-1');
    await commit({ 'fix.txt': 'fix\n' });
    const unmerged = await gate('land-1');
    expect({ code: unmerged.code, stderr: unmerged.stderr }).toEqual({ code: 0, stderr: '' });
    expect(existsSync(marker)).toBe(true);
    await Bun.file(marker).delete();

    const first = await next('land-2');
    await conflict();
    writeFileSync(join(project, 'notes.md'), 'both\n');
    await git('mv', 'docs/adr/0002-lane.md', 'docs/adr/0003-lane.md');
    await git('add', '-A');
    await git('commit', '--no-edit');

    const report = join(build, 'task-land-2-report.md');
    const refused = async () => {
      const before = (await dispatch('show')).stdout;
      const done = await gate('land-2');
      expect({ code: done.code, stdout: done.stdout }).toMatchObject({ code: 3 });
      expect((await dispatch('show')).stdout).toBe(before);
      expect(existsSync(marker)).toBe(false);
      const logs = existsSync(build) ? readdirSync(build).filter((file) => file.startsWith('gate-land-2-')) : [];
      expect(logs).toEqual([]);
      const { status, reason } = JSON.parse(done.stdout);
      expect(status).toBe('refused');
      return reason as string;
    };

    const missing = await refused();
    for (const part of [
      `.celetis/scratch/build/${key}/task-land-2-report.md`,
      '0002-trunk: 1-3',
      '0003-lane: 1-2',
      ...decisionForms,
      `dispatch next ${key} land-2 implementer`,
    ])
      expect(missing).toContain(part);
    for (const part of ['0001-base', '0002-lane', '0004-early', 'README', 'template'])
      expect(missing).not.toContain(part);

    const blob = await git('rev-parse', 'HEAD:./docs/adr/0002-trunk.md');
    const object = join(root, '.git/objects', blob.slice(0, 2), blob.slice(2));
    renameSync(object, `${object}.away`);
    expect(await refused()).toContain('git cat-file');
    renameSync(`${object}.away`, object);

    const again = await next('land-2');
    expect(again).toMatchObject({ attempt: first.attempt, round: first.round });
    const lines = ['0002-trunk 1', '0002-trunk 2', '0002-trunk 3', '0003-lane 1', '0003-lane 2'].map(
      (item) => `Decision ${item}: searched "x"; nothing to correct`,
    );
    mkdirSync(build, { recursive: true });
    writeFileSync(report, lines.slice(0, 4).join('\n'));
    const partial = await refused();
    expect(partial).toContain('0003-lane: 2');
    expect(partial).not.toContain('0002-trunk');

    writeFileSync(report, lines.join('\n'));
    const passed = await gate('land-2');
    expect({ code: passed.code, stderr: passed.stderr }).toEqual({ code: 0, stderr: '' });
    expect(JSON.parse(passed.stdout)).toMatchObject({ role: 'reviewer' });
    expect(readFileSync(marker, 'utf8')).toBe('x');
  }, 600_000);

test('a merge in a project with no decision records needs no report', async () => {
  const { git, commit, next, gate, marker } = await repository('no-records', '.');
  await commit({ 'notes.md': 'base\n' });
  await git('checkout', '-b', 'lane');
  await commit({ 'lane.txt': 'lane\n' });
  await git('checkout', 'main');
  await commit({ 'trunk.txt': 'trunk\n' });
  await git('checkout', 'lane');
  await next('land-1');
  await git('merge', '--no-edit', 'main');
  const passed = await gate('land-1');
  expect({ code: passed.code, stderr: passed.stderr }).toEqual({ code: 0, stderr: '' });
  expect(existsSync(marker)).toBe(true);
}, 600_000);
