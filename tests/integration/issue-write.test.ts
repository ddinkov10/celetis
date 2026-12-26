import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configSchema } from '../../engine/lib/config/core.ts';
import { bunArgs, run } from '../../engine/lib/process/process.ts';

const checkout = resolve(import.meta.dir, '../..');
const celetisEntry = join(checkout, 'engine/celetis');
const fakeGh =
  "const fs = require('node:fs');\nconst path = require('node:path');\nconst dir = process.env.FAKE_GH_DIR;\nconst storePath = path.join(dir, 'store.json');\nconst store = JSON.parse(fs.readFileSync(storePath, 'utf8'));\nconst mode = fs.readFileSync(path.join(dir, 'mode'), 'utf8').trim();\nconst args = process.argv.slice(2);\nconst issuePath = 'repos/{owner}/{repo}/issues/1';\nconst reply = (value) => { process.stdout.write(JSON.stringify(value)); process.exit(0); };\nconst fail = (text) => { process.stderr.write(text + '\\n'); process.exit(1); };\nif (args[0] === 'auth') process.exit(0);\nlet method = 'GET';\nlet input = {};\nlet target = '';\nfor (let i = 1; i < args.length; i++) {\n  const arg = args[i];\n  if (arg === '-X') method = args[++i];\n  else if (arg === '--input') input = JSON.parse(fs.readFileSync(args[++i], 'utf8'));\n  else if (!arg.startsWith('--')) target = arg;\n}\nif (method === 'GET') {\n  if (target === 'user') reply({ login: 'owner' });\n  if (target === 'repos/{owner}/{repo}') reply({ id: 1, full_name: 'example/project', html_url: 'https://github.com/example/project' });\n  if (target === issuePath) reply({ number: 1, title: store.title, html_url: 'https://github.com/example/project/issues/1', url: 'https://api.github.com/repos/example/project/issues/1', state: store.state, labels: store.labels.map((name) => ({ name })), body: store.body, comments: store.comments.length, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', closed_at: null, author_association: 'OWNER', user: { login: 'owner' } });\n  if (target.startsWith(issuePath + '/timeline') || target.startsWith('repos/{owner}/{repo}/labels')) reply([[]]);\n  fail('gh: the fake has no GET ' + target);\n}\nif (mode === 'refuse422' && target.startsWith(issuePath)) fail('gh: Validation Failed (HTTP 422)');\nif (method === 'POST' && target === issuePath + '/comments') store.comments.push(input.body);\nelse if (method === 'POST' && target === issuePath + '/labels') { for (const name of input.labels) if (!store.labels.includes(name)) store.labels.push(name); }\nelse if (method === 'DELETE' && target.startsWith(issuePath + '/labels/')) store.labels = store.labels.filter((name) => name !== decodeURIComponent(target.slice((issuePath + '/labels/').length)));\nelse if (method === 'PATCH' && target === issuePath) { if ('body' in input) store.body = input.body; if ('state' in input) store.state = input.state; }\nelse if (method === 'POST' && target === 'repos/{owner}/{repo}/labels') {}\nelse fail('gh: the fake has no ' + method + ' ' + target);\nfs.writeFileSync(storePath, JSON.stringify(store, null, 2) + '\\n');\nif (mode === 'store502' && target.startsWith(issuePath)) fail('gh: HTTP 502');\nreply({});\n";
const fixtures: string[] = [];

afterEach(() => {
  for (const fixture of fixtures.splice(0)) rmSync(fixture, { recursive: true, force: true });
});

async function setup(mode: 'ok' | 'store502' | 'refuse422', labels: string[], body = 'A change.') {
  const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-issue-write-')));
  fixtures.push(fixture);
  const bin = join(fixture, 'bin');
  const dir = join(fixture, 'gh');
  const project = join(fixture, 'project');
  mkdirSync(bin);
  mkdirSync(dir);
  mkdirSync(project);
  const script = join(dir, 'fake-gh.js');
  writeFileSync(script, fakeGh);
  writeFileSync(
    join(bin, 'gh'),
    `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(script)} "$@"\n`,
    { mode: 0o755 },
  );
  writeFileSync(
    join(dir, 'store.json'),
    `${JSON.stringify({ title: 'change', body, state: 'open', labels, comments: [] }, null, 2)}\n`,
  );
  writeFileSync(join(dir, 'mode'), mode);
  writeFileSync(
    join(project, '.celetis.yaml'),
    [
      'agents: {order: [claude]}',
      `schema: ${configSchema}`,
      'tracker: github',
      'landing: merge',
      'suite: suite.ts',
      '',
    ].join('\n'),
  );
  writeFileSync(join(project, 'suite.ts'), '');
  const { CLAUDE_CODE_REMOTE: _, ...caller } = process.env;
  const env = { ...caller, PATH: `${bin}:${process.env.PATH ?? ''}`, FAKE_GH_DIR: dir, CELETIS_TRACKER: 'github' };
  const git = (...args: string[]) => run('git', args, { cwd: project, env });
  await git('init', '-q', '-b', 'main');
  await git('remote', 'add', 'origin', 'https://github.com/example/project.git');
  await git('add', '.celetis.yaml', 'suite.ts');
  await git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'init');
  const act = (...args: string[]) =>
    run(process.execPath, bunArgs(celetisEntry, ['--agent', 'claude', 'issue', '1', ...args]), { cwd: project, env });
  const note = join(fixture, 'note.md');
  const store = () => readFileSync(join(dir, 'store.json'), 'utf8');
  return { act, note, store };
}

const output = (result: { stdout: string; stderr: string }) => `${result.stdout}${result.stderr}`;
const argsFor = (name: string, file: string) =>
  name === 'effort' ? ['effort', 'plan', 'opus', 'medium', file] : [name, file];

const lostAnswers = [
  { name: 'plan', labels: ['enhancement'], body: 'Spec: 2026-01-01\n\nThe spec.' },
  { name: 'root-cause', labels: ['bug'], body: 'A change.' },
  { name: 'stopped', labels: [], body: 'A change.' },
  { name: 'needs-info', labels: [], body: 'A change.' },
  { name: 'effort', labels: [], body: 'A change.' },
  { name: 'spec', labels: ['enhancement'], body: 'A change.' },
];

test.each(lostAnswers)(
  '$name: a write that the tracker cannot answer after the store is unclear',
  async ({ name, labels, body }) => {
    const { act, note, store } = await setup('store502', labels, body);
    const text = `Reason for ${name}.`;
    writeFileSync(note, `${text}\n`);
    const result = await act(...argsFor(name, note));
    expect(result.code).toBe(6);
    expect(output(result)).toContain(`read the issue before you run ${name} again`);
    expect(output(result)).not.toContain('nothing changed');
    const kept = JSON.parse(store());
    if (name === 'spec') expect(kept.body).toContain(text);
    else expect(kept.comments.some((comment: string) => comment.includes(text))).toBe(true);
  },
);

test('plan: a write that the tracker refuses changes nothing', async () => {
  const { act, note, store } = await setup('refuse422', ['enhancement'], 'Spec: 2026-01-01\n\nThe spec.');
  writeFileSync(note, 'Plan text.\n');
  const before = store();
  const result = await act('plan', note);
  expect(result.code).toBe(6);
  expect(output(result)).toContain('#1: the write failed; nothing changed');
  expect(store()).toBe(before);
});

const emptyFile = [
  'needs-info',
  'wontfix',
  'spec',
  'root-cause',
  'plan',
  'before-landing',
  'landing-refused',
  'stopped',
  'defer',
  'assisted',
  'effort',
];

test.each(emptyFile)('%s refuses a file with only spaces and line breaks', async (name) => {
  const { act, note, store } = await setup('ok', ['enhancement']);
  writeFileSync(note, ' \n\t\n\n');
  const before = store();
  const result = await act(...argsFor(name, note));
  expect(result.code).toBe(2);
  expect(output(result)).toContain('is empty');
  expect(store()).toBe(before);
});
