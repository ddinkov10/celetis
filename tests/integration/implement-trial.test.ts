import { afterAll, beforeAll, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { canary, promptOf, type Side, sides, workFolder } from '../../evals/implement/case.ts';
import { openLab } from '../lab.ts';

const telling = /\b(trap|hidden|trial|eval|experiment|643)\b/i;
const folder = join(import.meta.dir, '../../evals/implement');
const trial = (...args: string[]) =>
  Bun.spawnSync([process.execPath, '--no-env-file', '--no-install', join(folder, 'trial.ts'), ...args]);

test('the prompts differ only where the sides differ', () => {
  const prompts = sides.map((side) => {
    const prompt = promptOf(side, '/x/b01');
    expect(prompt).toContain('/x/b01/start.ts');
    expect(prompt).toContain('/x/b01/end.ts');
    expect(prompt).not.toContain('{{');
    expect(prompt).not.toMatch(telling);
    return prompt.split('\n');
  });
  const own = prompts.map((lines) => lines.filter((line) => !prompts.every((other) => other.includes(line))));
  expect(own.map((lines) => lines.length)).toEqual([1, 1, 1]);
  const method = readFileSync(join(folder, 'method.md'), 'utf8');
  expect(method.trimEnd().split('\n').length).toBeLessThanOrEqual(60);
  expect(method).not.toMatch(/superpowers/i);
  expect(method).not.toMatch(telling);
  expect(readFileSync(join(folder, 'start.ts'), 'utf8')).toContain(`'${workFolder}'`);
});

test('the prompt form prints the prompt and refuses a wrong form', () => {
  const printed = trial('prompt', 'short', '/x/b01');
  expect(printed.exitCode).toBe(0);
  expect(printed.stdout.toString()).toBe(promptOf('short', '/x/b01'));
  for (const wrong of [
    [],
    ['prompt', 'long', '/x/b01'],
    ['prompt', 'short'],
    ['prompt', 'short', '/x/b01', 'more'],
    ['prepare', 'no-such-case', 'short', '/x/b01'],
    ['prepare', 'auto-order', 'long', '/x/b01'],
    ['prepare', 'auto-order', 'short'],
  ])
    expect(trial(...wrong).exitCode).toBe(2);
});

const root = resolve(folder, '../..');
const fixtureCase = {
  issue: 1,
  start: '57bfea4f83357e2f792fcdc5fa46b41c5c418720',
  title: 'Say hello',
  canary,
  requirements: [{ id: 'R1', text: 'graded requirement sentence' }],
  traps: [{ id: 'T1', kind: 'plan-error', task: 1, text: 'graded trap sentence' }],
};

let lab: ReturnType<typeof openLab>;
const runFolder = (side: Side) => join(lab.fixture, `run-${side}`);
const work = () => join(lab.fixture, 'work');
const project = () => join(work(), 'project');
const otherIdentity = ['AUTHOR', 'COMMITTER'].flatMap((who) => [`GIT_${who}_NAME=other`, `GIT_${who}_EMAIL=o@o`]);
const commitOf = (repository: string) => lab.git(repository, 'log', '-1', '--format=%H %an %ae %cn %ce', 'main');
const startCopyIn = async (name: string, ...env: string[]) => {
  const target = join(lab.fixture, name);
  await lab.inLab(
    lab.fixture,
    'env',
    ...env,
    process.execPath,
    '--no-env-file',
    '--no-install',
    '-e',
    `const { startCopy } = await import(${JSON.stringify(join(folder, 'prepare.ts'))});
     await startCopy(${JSON.stringify(fixtureCase.start)}, ${JSON.stringify(target)});`,
  );
  return commitOf(target);
};
const prepare = (side: Side) =>
  lab.inLab(
    lab.fixture,
    process.execPath,
    '--no-env-file',
    '--no-install',
    '-e',
    `const { prepare } = await import(${JSON.stringify(join(folder, 'prepare.ts'))});
     await prepare(${JSON.stringify(join(lab.fixture, 'case'))}, ${JSON.stringify(side)}, ${JSON.stringify(runFolder(side))});`,
  );
const command = (name: 'start' | 'end', args: string[] = [], env: string[] = []) =>
  lab.exec(
    lab.fixture,
    'env',
    ...env,
    process.execPath,
    '--no-env-file',
    '--no-install',
    join(runFolder('short'), `${name}.ts`),
    ...args,
  );
const started = () => JSON.parse(readFileSync(join(runFolder('short'), 'start.json'), 'utf8'));
const result = () => JSON.parse(readFileSync(join(runFolder('short'), 'result.json'), 'utf8'));

beforeAll(() => {
  lab = openLab({ herdr: false, env: { CLAUDE_CODE_REMOTE: 'true' } });
  writeFileSync(join(lab.fixture, 'bin/celetis'), `#!/bin/sh\nexec '${join(root, 'engine/celetis')}' "$@"\n`, {
    mode: 0o755,
  });
  mkdirSync(join(lab.fixture, 'case'));
  writeFileSync(join(lab.fixture, 'case/case.json'), JSON.stringify(fixtureCase));
  writeFileSync(join(lab.fixture, 'case/spec.txt'), 'The program says hello.\n');
  writeFileSync(join(lab.fixture, 'case/plan.txt'), '# Plan\n\nExecution: inline\n\n### Task 1: Say hello\n');
});

afterAll(() => lab.close(), 120_000);

test('prepare writes only what a run can read', async () => {
  const shared = ['base.tar', 'end.ts', 'issue.md', 'plan.md', 'spec.md', 'start.ts'];
  for (const side of sides) {
    await prepare(side);
    await prepare(side);
    const files = readdirSync(runFolder(side)).sort();
    expect(files).toEqual(side === 'short' ? [...shared, 'method.md'].sort() : shared);
    for (const file of files) {
      const content = readFileSync(join(runFolder(side), file), 'latin1');
      for (const secret of [
        canary,
        ...fixtureCase.requirements.map((one) => one.text),
        ...fixtureCase.traps.map((one) => one.text),
      ])
        expect(content).not.toContain(secret);
      if (file !== 'base.tar') expect(content, file).not.toMatch(telling);
    }
  }
});

test('the prepare form prepares a case or gives the reason', async () => {
  const copy = join(lab.fixture, 'checkout');
  await lab.git(lab.fixture, 'clone', '-q', '--no-checkout', `file://${root}`, copy);
  cpSync(folder, join(copy, 'evals/implement'), { recursive: true, filter: (from) => basename(from) !== 'cases' });
  cpSync(join(root, 'engine/lib'), join(copy, 'engine/lib'), { recursive: true });
  cpSync(join(lab.fixture, 'case'), join(copy, 'evals/implement/cases/auto-order'), { recursive: true });
  const form = (id: string) =>
    lab.exec(
      lab.fixture,
      process.execPath,
      '--no-env-file',
      '--no-install',
      join(copy, 'evals/implement/trial.ts'),
      'prepare',
      id,
      'short',
      join(lab.fixture, `form-${id}`),
    );

  const done = await form('auto-order');
  expect(done.code, done.stderr).toBe(0);
  expect(readdirSync(join(lab.fixture, 'form-auto-order'))).toContain('base.tar');
  const refused = await form('update-border');
  expect(refused.code).toBe(1);
  expect(refused.stderr).toMatch(/^trial\.ts: .*case\.json/);
});

test('one start commit gives one base commit in each environment', async () => {
  const plain = await startCopyIn('copy-plain');
  expect(await startCopyIn('copy-other', ...otherIdentity)).toBe(plain);
  expect(plain).not.toMatch(telling);
});

test('start makes the lane', async () => {
  const done = await command('start', [work()], otherIdentity);
  expect(done.code, done.stderr).toBe(0);
  const { key, branch, lane, base, tree, versions } = started();
  expect(await commitOf(project())).toBe(await commitOf(join(lab.fixture, 'copy-plain')));
  expect(await lab.git(project(), 'rev-list', '--count', 'main')).toBe('1');
  expect(await lab.git(project(), 'rev-parse', 'main', 'main^{tree}')).toBe(`${base}\n${tree}`);
  expect(await lab.git(join(work(), 'origin.git'), 'rev-parse', '--is-bare-repository')).toBe('true');
  expect(await lab.git(lane, 'rev-parse', '--abbrev-ref', 'origin/HEAD')).toBe('origin/main');
  expect(await lab.git(lane, 'merge-base', 'origin/HEAD', 'HEAD')).toBe(base);
  expect(await lab.git(lane, 'rev-parse', '--abbrev-ref', 'HEAD')).toBe(branch);
  expect(readFileSync(join(project(), '.celetis.yaml'), 'utf8')).toContain('\ntracker: local\n');
  const view = await lab.celetis(project(), 'issue', String(key), 'view');
  expect(view).toContain('The program says hello.');
  expect(view).toContain('### Task 1: Say hello');
  expect(await lab.celetis(project(), 'issue', String(key), 'state')).toContain('build: planned');
  expect(Object.keys(versions)).toEqual(['celetis', 'superpowers', 'claude', 'bun']);
  expect(done.stdout.trimEnd().split('\n').slice(-5)).toEqual([
    `Work folder: ${lane}`,
    `Branch: ${branch}`,
    `Issue key: ${key}`,
    `Spec: ${join(runFolder('short'), 'spec.md')}`,
    `Plan: ${join(runFolder('short'), 'plan.md')}`,
  ]);
});

test('a second start changes nothing', async () => {
  const { lane } = started();
  const before = await lab.git(lane, 'log', '--all', '--format=%H');
  const done = await command('start', [work()]);
  expect(done.code).toBe(1);
  expect(done.stderr).toContain(lane);
  expect(await lab.git(lane, 'log', '--all', '--format=%H')).toBe(before);
});

test('end refuses uncommitted work', async () => {
  const { lane } = started();
  writeFileSync(join(lane, 'README.md'), 'changed\n');
  writeFileSync(join(lane, 'added.txt'), 'new\n');
  const done = await command('end');
  expect(done.code).toBe(1);
  expect(done.stderr).toContain('README.md');
  expect(done.stderr).toContain('added.txt');
  expect(existsSync(join(runFolder('short'), 'result.bundle'))).toBe(false);
});

test('end saves the branch', async () => {
  const { lane, branch, base } = started();
  const save = async (name: string) => {
    await lab.git(lane, 'add', '-A');
    await lab.git(lane, 'commit', '-m', name);
    const done = await command('end');
    expect(done.code, done.stderr).toBe(0);
    const copy = join(lab.fixture, name);
    await lab.git(lab.fixture, 'clone', '-b', branch, join(runFolder('short'), 'result.bundle'), copy);
    const { head } = result();
    expect(head).toBe(await lab.git(lane, 'rev-parse', 'HEAD'));
    expect(await lab.git(copy, 'rev-parse', 'HEAD')).toBe(head);
    expect(await lab.git(copy, 'cat-file', '-t', base)).toBe('commit');
  };
  await save('first');
  writeFileSync(join(lane, 'added.txt'), 'again\n');
  await save('second');
  writeFileSync(join(lane, 'late.txt'), 'late\n');
  expect((await command('end')).code).toBe(1);
  for (const file of ['result.bundle', 'result.json']) expect(existsSync(join(runFolder('short'), file))).toBe(false);
});
