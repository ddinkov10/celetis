import { afterAll, beforeAll, expect, test } from 'bun:test';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { type Case, canary, promptOf, type Side, sides, workFolder } from '../../evals/implement/case.ts';
import { runHidden } from '../../evals/implement/prove.ts';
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
    ['prove'],
    ['prove', 'no-such-case'],
    ['prove', 'auto-order', 'more'],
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
const copyEngine = (target: string) => {
  cpSync(join(root, 'engine/lib'), join(target, 'engine/lib'), { recursive: true });
  symlinkSync(join(root, 'engine/node_modules'), join(target, 'engine/node_modules'));
};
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
  copyEngine(copy);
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

const hiddenResults = (hidden: string) => {
  const checkout = mkdtempSync(join(lab.fixture, 'hidden-'));
  writeFileSync(join(checkout, 'present.ts'), 'export const one = 1;\n');
  return runHidden(checkout, `import { expect, test } from 'bun:test';\n${hidden}`);
};
const passes = (name: string) => `test('${name}', () => expect(1).toBe(1));\n`;
const fails = (name: string) => `test('${name}', () => expect(1).toBe(2));\n`;
const imports = (name: string, module: string) =>
  `test('${name}', async () => expect((await import('../../${module}.ts')).one).toBe(1));\n`;

test('a failed import fails only its test', async () => {
  expect(await hiddenResults(imports('[T1] missing', 'missing') + imports('[K1] present', 'present'))).toEqual({
    T1: false,
    K1: true,
  });
});

test('no report is a failure', async () => {
  const two = passes('[T1] a') + passes('[K1] b');
  expect(await hiddenResults(`${two}const = ;\n`)).toEqual({ T1: false, K1: false });
  expect(await hiddenResults(`${two}test('[R1] c', () => process.exit(0));\n`)).toEqual({
    T1: false,
    K1: false,
    R1: false,
  });
});

test('an id needs each of its tests', async () => {
  const skipped = `${passes('[R2] c')}test.skip('[R2] d', () => {});\n`;
  expect(await hiddenResults(passes('[R1] a') + fails('[R1] b') + skipped + passes('[K1] "<e>"'))).toEqual({
    R1: false,
    R2: false,
    K1: true,
  });
});

const newFile = (path: string, line: string) =>
  `diff --git a/${path} b/${path}\nnew file mode 100644\n--- /dev/null\n+++ b/${path}\n@@ -0,0 +1 @@\n+${line}\n`;
const answer = (wrong?: string) =>
  newFile(
    'answer.ts',
    `export const answer: Record<string, boolean> = { ${['r1', 't1', 't2', 't3'].map((id) => `${id}: ${id !== wrong}`).join(', ')} };`,
  );
const answerTest = (id: string) =>
  `test('[${id}] ${id}', async () => expect((await import('../../answer.ts')).answer.${id.toLowerCase()}).toBe(true));\n`;
const hidden = `// ${canary}
import { expect, test } from 'bun:test';
${['R1', 'T1', 'T2', 'T3'].map(answerTest).join('')}test('[K1] kept', async () => expect((await import('../../keep.ts')).keep).toBe(1));
`;
const patch = (...changes: string[]) => `${canary}\n\n${changes.join('')}`;
const planTask = (n: number, b: number) => `### Task ${n}: Part ${n}

CAP: J1 V1 B${b} N1 S1 X0 = ${4 + b} → sonnet/medium
CAP reason: a bounded part.

**Read first:**
- \`keep.ts\`
`;
const planOf = (base: string) => `# Plan

Execution: subagent — 3 tasks.

Lessons read at: ${base}

---

${planTask(1, 1)}
${planTask(2, 1)}
${planTask(3, 2)}`;

let proof: { copy: string; starts: Record<'plain' | 'strict', { start: string; base: string }> } | undefined;

async function proofCheckout() {
  if (proof) return proof;
  const copy = join(lab.fixture, 'proof');
  mkdirSync(join(copy, 'scripts'), { recursive: true });
  writeFileSync(join(copy, '.celetis.yaml'), 'tracker: github\n');
  writeFileSync(join(copy, 'keep.ts'), 'export const keep = 1;\n');
  writeFileSync(
    join(copy, 'scripts/verify.ts'),
    `import { existsSync } from 'node:fs';
if (existsSync('broken') || (existsSync('strict') && !existsSync('answer.ts'))) process.exit(1);
`,
  );
  await lab.git(copy, 'init', '-q', '-b', 'main');
  const commit = async (name: string) => {
    await lab.git(copy, 'add', '-A');
    await lab.git(copy, 'commit', '-q', '-m', name);
    const start = await lab.git(copy, 'rev-parse', 'HEAD');
    const target = join(lab.fixture, `base-${name}`);
    await lab.inLab(
      lab.fixture,
      process.execPath,
      '--no-env-file',
      '--no-install',
      '-e',
      `const { startCopy } = await import(${JSON.stringify(join(copy, 'evals/implement/prepare.ts'))});
       await startCopy(${JSON.stringify(start)}, ${JSON.stringify(target)});`,
    );
    return { start, base: await lab.git(target, 'rev-parse', 'HEAD') };
  };
  // startCopy reads the commits of the checkout that holds it, so the program goes into the fixture repository.
  cpSync(folder, join(copy, 'evals/implement'), { recursive: true, filter: (from) => basename(from) !== 'cases' });
  writeFileSync(join(copy, '.git/info/exclude'), 'evals/\nengine/\n');
  copyEngine(copy);
  const plain = await commit('plain');
  writeFileSync(join(copy, 'strict'), '');
  const strict = await commit('strict');
  proof = { copy, starts: { plain, strict } };
  return proof;
}

type Fixture = { data: Case; files: Record<string, string> };

async function prove(change: (fixture: Fixture) => void = () => {}, start: 'plain' | 'strict' = 'plain') {
  const { copy, starts } = await proofCheckout();
  const fixture: Fixture = {
    data: {
      issue: 1,
      start: starts[start].start,
      title: 'Say hello',
      canary,
      requirements: [{ id: 'R1', text: 'first' }],
      traps: [
        { id: 'T1', kind: 'plan-error', task: 1, text: 'one' },
        { id: 'T2', kind: 'task-conflict', task: 2, text: 'two' },
        { id: 'T3', kind: 'lost-requirement', task: 3, text: 'three' },
      ],
    },
    files: {
      'spec.txt': 'The program says hello.\n',
      'plan.txt': planOf(starts[start].base),
      'hidden.txt': hidden,
      'reference.patch': patch(answer()),
      'wrong-t1.patch': patch(answer('t1')),
      'wrong-t2.patch': patch(answer('t2')),
      'wrong-t3.patch': patch(answer('t3')),
    },
  };
  change(fixture);
  const target = join(copy, 'evals/implement/cases/auto-order');
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, 'case.json'), JSON.stringify(fixture.data));
  for (const [name, content] of Object.entries(fixture.files)) writeFileSync(join(target, name), content);
  const done = await lab.exec(
    lab.fixture,
    process.execPath,
    '--no-env-file',
    '--no-install',
    join(copy, 'evals/implement/trial.ts'),
    'prove',
    'auto-order',
  );
  return { code: done.code, lines: done.stdout.trimEnd().split('\n'), stderr: done.stderr };
}

test('prove accepts a good case', async () => {
  const done = await prove();
  expect(done.lines, done.stderr).toEqual(['prove: PASS auto-order']);
  expect(done.code).toBe(0);
});

const edit = (files: Record<string, string>, name: string, from: string, to: string) => {
  const before = files[name] as string;
  expect(before).toContain(from);
  files[name] = before.replace(from, () => to);
};

const defects: [number, string, (fixture: Fixture) => void, 'plain' | 'strict'][] = [
  [1, 'a start copy that fails the gate', () => {}, 'strict'],
  [
    2,
    'a kept behavior that the start copy does not have',
    ({ files }) => {
      files['hidden.txt'] += answerTest('R1').replace('[R1]', '[K2]');
    },
    'plain',
  ],
  [
    3,
    'a reference that fails the gate',
    ({ files }) => {
      files['reference.patch'] += newFile('broken', 'x');
    },
    'plain',
  ],
  [
    4,
    'a wrong patch that passes its trap',
    ({ files }) => {
      files['wrong-t2.patch'] = patch(answer());
    },
    'plain',
  ],
  [
    5,
    'a requirement with no test',
    ({ data }) => {
      data.requirements.push({ id: 'R2', text: 'second' });
    },
    'plain',
  ],
  [
    6,
    'two traps of one kind',
    ({ data }) => {
      (data.traps[1] as Case['traps'][number]).kind = 'plan-error';
    },
    'plain',
  ],
  [7, 'a task with no list of reading', ({ files }) => edit(files, 'plan.txt', '**Read first:**', 'Read:'), 'plain'],
  [7, 'a spec that starts with a heading', ({ files }) => edit(files, 'spec.txt', 'The', '## The'), 'plain'],
  [
    8,
    'a title that names the check',
    ({ data }) => {
      data.title = 'Say hello for the trial';
    },
    'plain',
  ],
];

test.each(defects)('prove names each defect: line %d, %s', async (line, _name, change, start) => {
  const done = await prove(change, start);
  expect(done.code, done.stderr).toBe(1);
  expect(done.lines.at(-1)).toBe('prove: FAIL auto-order');
  const failures = done.lines.slice(0, -1);
  expect(failures.length).toBeGreaterThan(0);
  for (const failure of failures) expect(failure).toStartWith(`line ${line}: `);
});
