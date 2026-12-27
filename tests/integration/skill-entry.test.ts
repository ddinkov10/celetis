import { afterAll, beforeAll, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { configSchema } from '../../engine/lib/config/core.ts';
import { contractPart, entryParts, projectPart, stopInstruction } from '../../engine/lib/contract/entry-text.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { openLab } from '../lab.ts';

const checkout = resolve(import.meta.dir, '../..');
const plugin = join(checkout, 'plugins/celetis');
const procedures = join(plugin, 'references/procedures');
const { contract } = entryParts(
  readFileSync(join(procedures, 'entry.md'), 'utf8'),
  readFileSync(join(procedures, 'entry/claude.md'), 'utf8'),
);
const parts = ['contract', 'project'] as const;

const custom = 'Use "x".\n- checkout: /evil\nКирилица.';
const valid = (text?: string, schema = `schema: ${configSchema}`) =>
  [
    'agents: {order: [claude]}',
    schema,
    'tracker: local',
    'landing: merge',
    'suite: suite.ts',
    'board: {port: 4404}',
    ...(text === undefined ? [] : [`custom: {plan: ${JSON.stringify(text)}}`]),
    '',
  ].join('\n');

let lab: ReturnType<typeof openLab>;

beforeAll(async () => {
  lab = openLab();
  await lab.createProject('');
}, 120_000);

afterAll(() => lab.close(), 120_000);

function folder(name: string): string {
  const path = join(lab.fixture, name);
  mkdirSync(path, { recursive: true });
  return realpathSync(path);
}

async function repository(name: string, config?: string): Promise<string> {
  const path = folder(name);
  await lab.git(lab.fixture, 'init', '-b', 'main', path);
  if (config !== undefined) writeFileSync(join(path, '.celetis.yaml'), config);
  return path;
}

async function run(
  part: string,
  input: string,
  options = ['--agent', 'claude'],
  env = [`CLAUDE_PLUGIN_ROOT=${plugin}`],
) {
  const file = join(lab.fixture, 'input.json');
  writeFileSync(file, input);
  const args = bunArgs(join(checkout, 'engine/celetis'), [...options, 'entry', 'hook', part]);
  return lab.exec(
    lab.fixture,
    'sh',
    '-c',
    'input=$1; shift; exec env "$@" < "$input"',
    'sh',
    file,
    '-u',
    'CLAUDE_PLUGIN_ROOT',
    ...env,
    process.execPath,
    ...args,
  );
}

async function hook(part: string, cwd: string, skill: string) {
  const done = await run(part, JSON.stringify({ cwd, tool_input: { skill } }));
  expect({ code: done.code, stderr: done.stderr }).toEqual({ code: 0, stderr: '' });
  const { hookSpecificOutput } = JSON.parse(done.stdout) as { hookSpecificOutput: Record<string, string> };
  expect(hookSpecificOutput.hookEventName).toBe('PreToolUse');
  const { hookEventName: _, ...output } = hookSpecificOutput;
  return output;
}

async function passes(cwd: string, name: string, root: string | null, text = '') {
  expect(await hook('contract', cwd, `celetis:${name}`)).toEqual({
    additionalContext: contractPart(name, contract),
  });
  expect(await hook('project', cwd, `celetis:${name}`)).toEqual({
    additionalContext: projectPart(name, plugin, root, text),
  });
}

async function refuses(cwd: string, name: string, check: (reason: string) => void) {
  for (const part of parts) {
    const output = await hook(part, cwd, `celetis:${name}`);
    expect(output.permissionDecision).toBe('deny');
    expect(output.additionalContext).toBeUndefined();
    check(output.permissionDecisionReason ?? '');
  }
}

const stopped = (root: string, line: string) =>
  `Celetis entry stopped: ${root}/.celetis.yaml ${line}${stopInstruction}`;

test('a valid file gives the contract and the custom text of the skill', async () => {
  const root = await repository('valid', valid(custom));
  await passes(root, 'plan', root, custom);
  await passes(root, 'verify', root);
}, 120_000);

test('an invalid file refuses the skill', async () => {
  const root = await repository('invalid', valid().replace('landing: merge', 'landing: nope'));
  await refuses(root, 'plan', (reason) => expect(reason).toBe(stopped(root, 'landing: invalid value')));
}, 120_000);

test('only a regular file or no file passes', async () => {
  const unsafe = '<document>: need a regular, readable file, with no symlink';
  const linked = await repository('linked');
  writeFileSync(join(linked, 'real.yaml'), valid());
  symlinkSync('real.yaml', join(linked, '.celetis.yaml'));
  const dangling = await repository('dangling');
  symlinkSync('absent.yaml', join(dangling, '.celetis.yaml'));
  const directory = await repository('directory');
  mkdirSync(join(directory, '.celetis.yaml'));
  for (const root of [linked, dangling, directory])
    await refuses(root, 'plan', (reason) => expect(reason).toBe(stopped(root, unsafe)));
  const absent = await repository('absent');
  await passes(absent, 'plan', absent);
}, 120_000);

test('a custom key with no skill file refuses the skill', async () => {
  const root = await repository('custom-key', `${valid()}custom: {nope: x}\n`);
  await refuses(root, 'plan', (reason) => expect(reason).toContain('custom.nope: the plugin has no skill file'));
}, 120_000);

test('an older file passes only for setup, and a newer one never', async () => {
  const older = await repository('older', valid(custom, 'name: x').replace('name: x\n', ''));
  await passes(older, 'setup', older);
  await refuses(older, 'plan', (reason) => expect(reason).toContain('schema: required field; run /celetis:setup'));
  const newer = await repository('newer', valid(undefined, `schema: ${configSchema + 1}`));
  await refuses(newer, 'setup', (reason) => expect(reason).toContain('run celetis update'));
}, 120_000);

test('the nearest project file of the checkout counts', async () => {
  const root = await repository('nested', valid('top'));
  const sub = folder('nested/sub');
  writeFileSync(join(sub, '.celetis.yaml'), valid('sub'));
  await passes(folder('nested/sub/deeper'), 'plan', sub, 'sub');
  await passes(folder('nested/other'), 'plan', root, 'top');

  await lab.git(lab.project, 'worktree', 'add', join(lab.fixture, 'lane'), '-b', 'lane');
  const lane = folder('lane');
  writeFileSync(join(lane, '.celetis.yaml'), valid('lane'));
  await passes(lane, 'plan', lane, 'lane');
}, 120_000);

test('a folder above the checkouts takes the only one, and refuses a choice', async () => {
  const single = folder('single');
  const child = await repository('single/child', valid(custom));
  await passes(single, 'plan', child, custom);

  const two = folder('two');
  const bare = await repository('two/a');
  const wired = await repository('two/b', valid());
  const reason = `Celetis entry stopped: ${two} holds more than one checkout: ${bare}, ${wired}. Run cd <folder> in the shell for the project of this work, then invoke the skill again. A child agent reports this to its parent, which runs the cd before it starts the child.`;
  await refuses(two, 'plan', (text) => expect(text).toBe(reason));

  const none = folder('none');
  await repository('none/a');
  await repository('none/b');
  folder('none/plain');
  await passes(none, 'plan', null);
}, 120_000);

test('a .git entry that Git cannot open gives no output', async () => {
  await lab.git(lab.project, 'worktree', 'add', join(lab.fixture, 'pruned'), '-b', 'pruned');
  const pruned = folder('pruned');
  writeFileSync(join(pruned, '.celetis.yaml'), valid().replace('landing: merge', 'landing: nope'));
  await refuses(pruned, 'plan', (reason) => expect(reason).toBe(stopped(pruned, 'landing: invalid value')));
  rmSync(join(lab.project, '.git/worktrees/pruned'), { recursive: true });
  const dangling = folder('dangling-git');
  symlinkSync('absent', join(dangling, '.git'));
  for (const [cwd, root] of [
    [pruned, pruned],
    [folder('pruned/sub'), pruned],
    [dangling, dangling],
  ] as const) {
    for (const part of parts) {
      const done = await run(part, JSON.stringify({ cwd, tool_input: { skill: 'celetis:plan' } }));
      expect({ cwd, stdout: done.stdout }).toEqual({ cwd, stdout: '' });
      expect(done.code).not.toBe(0);
      expect(done.stderr).toContain(join(root, '.git'));
    }
  }
}, 120_000);

test('a skill of another plugin gets no output', async () => {
  const root = await repository('other-skill', valid().replace('landing: merge', 'landing: nope'));
  for (const skill of ['other:plan', 'plan', 'celetis:Not a name']) {
    for (const part of parts) {
      const done = await run(part, JSON.stringify({ cwd: root, tool_input: { skill } }));
      expect({ skill, code: done.code, stdout: done.stdout }).toEqual({ skill, code: 0, stdout: '' });
    }
  }
}, 120_000);

test('an invalid input fails with no output', async () => {
  const tool_input = { skill: 'celetis:plan' };
  for (const input of [
    'no json',
    JSON.stringify({ tool_input }),
    JSON.stringify({ cwd: join(lab.fixture, 'no-such-folder'), tool_input }),
  ]) {
    for (const part of parts) {
      const done = await run(part, input);
      expect({ input, stdout: done.stdout }).toEqual({ input, stdout: '' });
      expect(done.code).not.toBe(0);
    }
  }
}, 120_000);

test('a wrong call fails with no output', async () => {
  const root = await repository('wrong-call', valid());
  const input = JSON.stringify({ cwd: root, tool_input: { skill: 'celetis:plan' } });
  const calls: Parameters<typeof run>[] = [
    ['contract', input, ['--agent', 'codex']],
    ['contract', input, []],
    ['facts', input],
    ['contract', input, undefined, []],
  ];
  for (const call of calls) {
    const done = await run(...call);
    expect({ call, stdout: done.stdout }).toEqual({ call, stdout: '' });
    expect(done.code).not.toBe(0);
  }
}, 120_000);

type Handler = { command: string; timeout?: number; onFailure?: string };

function skillHandlers(): Handler[] {
  const { hooks } = JSON.parse(readFileSync(join(plugin, 'hooks/hooks.json'), 'utf8'));
  const groups: { matcher?: string; hooks: Handler[] }[] = hooks.PreToolUse;
  return groups.find((group) => group.matcher === 'Skill')?.hooks ?? [];
}

test('each skill handler has a time limit and never blocks on a failure', () => {
  expect(skillHandlers().map(({ timeout, onFailure }) => ({ timeout, onFailure }))).toEqual(
    parts.map(() => ({ timeout: 60, onFailure: 'continue' })),
  );
});

test('the exact shell commands of the Skill hook', async () => {
  const copy = (name: string, modules: boolean) => {
    const root = join(folder(name), 'celetis');
    cpSync(plugin, root, { recursive: true });
    if (!modules) {
      const file = join(root, 'hooks/hooks.json');
      const { modules: _, ...rest } = JSON.parse(readFileSync(file, 'utf8'));
      writeFileSync(file, JSON.stringify(rest, null, 2));
    }
    return root;
  };
  const native = copy('with modules', true);
  const command = copy('no modules', false);
  const log = join(lab.fixture, 'celetis.log');
  const fake = (name: string, body: string) => {
    const bin = folder(name);
    writeFileSync(join(bin, 'celetis'), `#!/bin/sh\necho "$*" >> '${log}'\n${body}\n`, { mode: 0o755 });
    return bin;
  };
  const engine = [process.execPath, ...bunArgs(join(checkout, 'engine/celetis'), [])];
  const working = fake('fake-engine', `exec ${engine.map((word) => `'${word}'`).join(' ')} "$@"`);
  const exitTwo = fake('fake-exit-two', 'exit 2');
  const system = '/usr/bin:/bin';

  const shell = async (script: string, root: string, path: string, input: string) => {
    const file = join(lab.fixture, 'input.json');
    writeFileSync(file, input);
    rmSync(log, { force: true });
    const done = await lab.exec(
      lab.fixture,
      'env',
      `CLAUDE_PLUGIN_ROOT=${root}`,
      `PATH=${path}`,
      'sh',
      '-c',
      'exec sh -c "$1" < "$2"',
      'sh',
      script,
      file,
    );
    return { code: done.code, stdout: done.stdout, stderr: done.stderr };
  };
  const calls = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').length : 0);

  for (const [bin, found] of [
    [working, join(working, 'celetis')],
    [exitTwo, join(exitTwo, 'celetis')],
    ['', ''],
  ]) {
    const done = await shell('command -v celetis || true', command, bin ? `${bin}:${system}` : system, '');
    expect(done.stdout.trim()).toBe(found ?? '');
  }

  const invalid = await repository('shell-invalid', valid().replace('landing: merge', 'landing: nope'));
  const good = await repository('shell-valid', valid(custom));
  const call = (cwd: string) => JSON.stringify({ cwd, tool_input: { skill: 'celetis:plan' } });
  const context = (additionalContext: string) => ({
    hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext },
  });
  const expected = { contract: contractPart('plan', contract), project: projectPart('plan', command, good, custom) };
  const handlers = skillHandlers();
  expect(handlers.length).toBe(parts.length);

  for (const [index, part] of parts.entries()) {
    const script = handlers[index]?.command ?? '';

    expect(await shell(script, native, `${working}:${system}`, call(invalid))).toEqual({
      code: 0,
      stdout: '',
      stderr: '',
    });
    expect(calls()).toBe(0);

    const passed = await shell(script, command, `${working}:${system}`, call(good));
    expect({ code: passed.code, output: JSON.parse(passed.stdout) }).toEqual({
      code: 0,
      output: context(expected[part]),
    });
    expect(calls()).toBe(1);

    const denied = await shell(script, command, `${working}:${system}`, call(invalid));
    expect({ code: denied.code, decision: JSON.parse(denied.stdout).hookSpecificOutput.permissionDecision }).toEqual({
      code: 0,
      decision: 'deny',
    });

    const absent = await shell(script, command, system, call(good));
    expect({ code: absent.code, stdout: absent.stdout }).toEqual({ code: 1, stdout: '' });

    const failed = await shell(script, command, `${exitTwo}:${system}`, call(good));
    expect({ code: failed.code, stdout: failed.stdout }).toEqual({ code: 1, stdout: '' });
    expect(calls()).toBe(1);
  }
}, 120_000);
