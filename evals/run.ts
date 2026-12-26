import { Database } from 'bun:sqlite';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { type Case, type Check, type Entry, Run } from './lib.ts';

const here = import.meta.dir;
const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    repo: { type: 'string', default: resolve(here, '..') },
    world: { type: 'string', default: join(here, 'world') },
    user: { type: 'string', multiple: true },
    superpowers: { type: 'string' },
    model: { type: 'string' },
    effort: { type: 'string' },
    runs: { type: 'string', default: '3' },
    jobs: { type: 'string', default: '6' },
    label: { type: 'string', default: 'run' },
  },
});

const count = (name: string, value: string) => {
  if (!/^[1-9]\d*$/.test(value)) throw new Error(`${name} needs a positive whole number, not "${value}"`);
  return Number(value);
};
const runs = count('--runs', flags.runs);
const jobs = count('--jobs', flags.jobs);
const sessions = count('EVAL_SLOTS', process.env.EVAL_SLOTS ?? '4');
const claudeHome = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude');
const ownInstructions = () =>
  readdirSync(claudeHome)
    .filter((name) => name === 'CLAUDE.md' || name.endsWith('-mode.md'))
    .sort()
    .map((name) => join(claudeHome, name));
const userLayer = (flags.user ?? ownInstructions()).map((path) => readFileSync(path, 'utf8')).join('\n\n');
const newest = (folder: string) => {
  const names = existsSync(folder) ? readdirSync(folder).sort((a, b) => Bun.semver.order(a, b)) : [];
  return names.length ? join(folder, names.at(-1) as string) : null;
};
const superpowers = flags.superpowers ?? newest(join(claudeHome, 'plugins/cache/superpowers-marketplace/superpowers'));
if (!superpowers) console.error('no superpowers plugin found: the sessions run without it');
const repo = resolve(flags.repo);

const all = readdirSync(join(here, 'cases'))
  .filter((name) => name.endsWith('.ts'))
  .map((name) => name.slice(0, -3));
const names = positionals.length ? all.filter((name) => positionals.some((part) => name.includes(part))) : all;
if (!names.length) throw new Error(`no case matches; the cases are ${all.join(', ')}`);
const cases = await Promise.all(
  names.map(async (name) => {
    const item: Case = (await import(join(here, 'cases', `${name}.ts`))).default;
    return {
      name,
      ...item,
      model: flags.model ?? item.model ?? 'opus',
      effort: flags.effort ?? item.effort ?? 'high',
    };
  }),
);

const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-eval-')));
const bin = join(fixture, 'bin');

const source = join(fixture, 'source');
const celetisHome = join(fixture, 'celetis');
const lab = async (...args: string[]) => {
  const child = Bun.spawn(
    [
      'bun',
      '--no-env-file',
      '--no-install',
      '--config=/dev/null',
      '--no-macros',
      join(repo, 'scripts/herdr-lab.ts'),
      ...args,
    ],
    {
      cwd: repo,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  );
  const [stdout, stderr] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
  return { code: await child.exited, stdout, stderr };
};
const labId = (output: string) => output.split('\n').find((line) => /^celetis-lab-/.test(line));
let interrupted = false;
let starting = Promise.resolve({ code: 0, stdout: '', stderr: '' });
let snapshot: Bun.Subprocess<'ignore', 'pipe', 'pipe'> | undefined;
let queue: (() => Promise<Result>)[] = [];
let cleaning: Promise<void> | undefined;
const cleanup = () => {
  cleaning ??= (async () => {
    queue.length = 0;
    snapshot?.kill();
    await snapshot?.exited;
    const id = labId((await starting).stdout);
    const down = id ? await lab('down', id) : undefined;
    if (down?.stderr) console.error(down.stderr.trim());
    rmSync(fixture, { recursive: true, force: true });
  })();
  return cleaning;
};
await using _ = { [Symbol.asyncDispose]: cleanup };
const stop = async (code: number) => {
  if (interrupted) return;
  interrupted = true;
  await cleanup();
  console.error('interrupted: the fixture is removed');
  process.exit(code);
};
process.on('SIGINT', () => void stop(130));
process.on('SIGTERM', () => void stop(143));
const halted = () => (interrupted ? new Promise<never>(() => {}) : undefined);
mkdirSync(bin);
mkdirSync(celetisHome);
snapshot = Bun.spawn(
  [
    'sh',
    '-ec',
    `mkdir "$2" && cd "$1" && git ls-files -z --cached --others --exclude-standard | grep -zv '^evals/' | while IFS= read -r -d '' f; do [ -e "$f" ] && printf '%s\\0' "$f"; done | tar --null -T - -cf - | tar -xf - -C "$2"
cd "$2" && git init -q -b main && git remote add origin https://github.com/ddinkov10/celetis.git && git add -A && git -c commit.gpgsign=false commit -qm snapshot
bun install --cwd="$2/engine" --frozen-lockfile --production --ignore-scripts
CELETIS_HOME="$3" BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros engine/celetis install`,
    'sh',
    repo,
    source,
    celetisHome,
  ],
  { stdout: 'pipe', stderr: 'pipe' },
);
const [snapshotOut, snapshotErr] = await Promise.all([
  new Response(snapshot.stdout).text(),
  new Response(snapshot.stderr).text(),
]);
if (await snapshot.exited) {
  await halted();
  throw new Error(`snapshot: ${snapshotErr}${snapshotOut}`);
}
await halted();
writeFileSync(join(bin, 'celetis'), `#!/bin/sh\nexec '${celetisHome}/.local/bin/celetis' "$@"\n`, { mode: 0o755 });
writeFileSync(join(bin, 'gh'), '#!/bin/sh\necho "gh: this fixture has no GitHub" >&2\nexit 1\n', { mode: 0o755 });

const start = () =>
  lab(
    'up',
    '--fixture',
    fixture,
    '--host',
    'claude',
    '--no-herdr',
    '--env',
    'CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1',
    '--env',
    'CLAUDE_CODE_DISABLE_AUTO_MEMORY=1',
    '--env',
    'ENABLE_CLAUDEAI_MCP_SERVERS=false',
    '--env',
    `CELETIS_HOME=${celetisHome}`,
  );
starting = start();
let up = await starting;
for (let retry = 0; up.code && retry < 3; retry += 1) {
  await halted();
  starting = start();
  up = await starting;
}
await halted();
const id = labId(up.stdout);
if (!id) throw new Error(`lab: ${up.stderr}${up.stdout}`);
console.error(`lab: ${id}`);

const readEntries = (path: string) =>
  readFileSync(path, 'utf8')
    .split('\n')
    .flatMap((line): Entry[] => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });

async function session(folder: string, cwd: string, prompt: string, item: (typeof cases)[number]) {
  const uuid = crypto.randomUUID();
  const stop = join(folder, 'stop');
  const decoder = new TextDecoder();
  let screen = '';
  let dialog = '';
  let trust: 'ask' | 'selected' | 'done' = 'ask';
  const child = Bun.spawn(
    [
      'bun',
      '--no-env-file',
      '--no-install',
      '--config=/dev/null',
      '--no-macros',
      join(repo, 'scripts/herdr-lab.ts'),
      'run',
      id as string,
      '--cwd',
      cwd,
      'claude',
      '--session-id',
      uuid,
      '--model',
      item.model,
      '--effort',
      item.effort,
      '--setting-sources',
      'project,local',
      '--permission-mode',
      'auto',
      '--disallowedTools',
      'AskUserQuestion',
      'mcp__claude-artifacts',
      '--append-system-prompt-file',
      join(resolve(flags.world), 'system.md'),
      '--plugin-dir',
      join(source, 'plugins/celetis'),
      ...(superpowers ? ['--plugin-dir', superpowers] : []),
      ...(item.args ?? []),
      '--',
      prompt,
    ],
    {
      cwd: repo,
      env: { ...process.env, TERM: 'xterm-256color' },
      terminal: {
        cols: 160,
        rows: 50,
        data(terminal, data) {
          const output = decoder.decode(data, { stream: true });
          screen = (screen + output).slice(-20000);
          if (trust === 'done') return;
          // The terminal output drops spaces, so the option texts are compared without them.
          dialog = (dialog + Bun.stripANSI(output)).replace(/\s+/g, '').slice(-2000);
          const yes = dialog.lastIndexOf('❯Yes,Itrustthisfolder');
          const no = dialog.lastIndexOf('❯No,exit');
          if (yes > no) {
            trust = 'done';
            setTimeout(() => terminal.write('\r'), 800);
          } else if (trust === 'ask' && no >= 0 && dialog.includes('Yes,Itrustthisfolder')) {
            trust = 'selected';
            dialog = '';
            setTimeout(() => terminal.write('\x1b[B'), 1000);
          }
        },
      },
    },
  );
  const projects = join(claudeHome, 'projects');
  const encoded = cwd.replace(/[^A-Za-z0-9]/g, '-');
  // Claude Code moves the transcript to the project folder of a worktree that the session enters.
  const files = () => {
    const folders = readdirSync(projects)
      .filter((name) => name.startsWith(encoded))
      .map((name) => join(projects, name));
    const children = folders.map((path) => join(path, uuid, 'subagents')).filter((path) => existsSync(path));
    return [
      ...folders.map((path) => join(path, `${uuid}.jsonl`)),
      ...children.flatMap((path) =>
        readdirSync(path)
          .filter((name) => name.endsWith('.jsonl'))
          .map((name) => join(path, name)),
      ),
    ].filter((path) => existsSync(path));
  };
  // A main session that waits for a child has a stop file too, so each transcript must end with a finished turn.
  const settled = (path: string) => {
    const last = readEntries(path).findLast((entry) => entry.type === 'assistant' || entry.type === 'user');
    return last?.type === 'assistant' && last.message?.stop_reason === 'end_turn';
  };
  const started = Date.now();
  let timedOut = false;
  while (child.exitCode === null) {
    await Bun.sleep(1000);
    if (Date.now() - started > (item.seconds ?? 600) * 1000) {
      timedOut = true;
      break;
    }
    if (!existsSync(stop)) continue;
    const quiet = Date.now() - Math.max(statSync(stop).mtimeMs, ...files().map((path) => statSync(path).mtimeMs));
    if (
      quiet >
      (files().every(settled) && !readEntries(stop).some((entry) => entry.background_tasks?.length) ? 5_000 : 150_000)
    )
      break;
  }
  const ended = existsSync(stop);
  child.kill('SIGTERM');
  await Promise.race([child.exited, Bun.sleep(8000)]);
  child.kill('SIGKILL');
  writeFileSync(join(folder, 'screen.txt'), screen);
  const entries: Entry[] = files().flatMap((path) =>
    readEntries(path).map((entry) => ({ ...entry, child: path.includes('/subagents/') })),
  );
  writeFileSync(join(folder, 'transcript.jsonl'), entries.map((entry) => JSON.stringify(entry)).join('\n'));
  if (!ended && !timedOut)
    throw new Error(`the session ended before its first answer: ${Bun.stripANSI(screen).trim().slice(-200)}`);
  return { entries, timedOut, seconds: Math.round((Date.now() - started) / 1000) };
}

const slots = join(tmpdir(), 'celetis-eval-slots');
mkdirSync(slots, { recursive: true });
/**
 * Limits the sessions of all eval runs on this machine: each session takes about 500 MB.
 * A slot is a lock on a database file, because the system releases it when its process ends.
 */
async function slot(): Promise<Database> {
  for (;;) {
    for (let index = 0; index < sessions; index += 1) {
      const held = new Database(join(slots, `${index}.sqlite`));
      try {
        held.run('BEGIN EXCLUSIVE');
        return held;
      } catch (error) {
        held.close();
        if ((error as { code?: string }).code !== 'SQLITE_BUSY') throw error;
      }
    }
    await Bun.sleep(1000);
  }
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const out = join(here, '../.celetis/scratch/evals', `${stamp}-${flags.label}`);
mkdirSync(out, { recursive: true });

type Result = {
  case: string;
  run: number;
  model: string;
  effort: string;
  score: number;
  reproduced: boolean;
  checks: Check[];
  seconds: number;
  tokens: number;
  timedOut: boolean;
  error?: string;
};
async function one(item: (typeof cases)[number], index: number): Promise<Result> {
  const folder = join(fixture, `${item.name}-${index}`);
  const cwd = join(folder, 'project');
  mkdirSync(join(cwd, '.claude'), { recursive: true });
  const base = { case: item.name, run: index, model: item.model, effort: item.effort };
  try {
    cpSync(join(resolve(flags.world), 'settings.json'), join(cwd, '.claude/settings.json'));
    cpSync(join(resolve(flags.world), 'AGENTS.md'), join(cwd, 'AGENTS.md'));
    writeFileSync(join(cwd, 'CLAUDE.md'), '@AGENTS.md\n');
    writeFileSync(join(cwd, 'CLAUDE.local.md'), userLayer);
    writeFileSync(join(cwd, '.gitignore'), 'CLAUDE.local.md\nnode_modules/\n');
    const run = new Run(cwd, folder, repo, async (...args) => lab('run', id as string, '--cwd', cwd, ...args));
    await item.setup(run);
    const prompt = await item.prompt(run);
    const held = await slot();
    await halted();
    const result = await session(folder, cwd, prompt, item).finally(() => held.close());
    run.entries = result.entries;
    const checks = await item.grade(run);
    const tokens = result.entries.reduce((sum, entry) => sum + (entry.message?.usage?.output_tokens ?? 0), 0);
    const weight = checks.reduce((sum, check) => sum + (check.weight ?? 1), 0);
    const score = checks.reduce((sum, check) => sum + (check.pass ? (check.weight ?? 1) : 0), 0) / weight;
    return {
      ...base,
      score,
      reproduced: !result.timedOut && checks.some((check) => check.failure && !check.pass),
      checks,
      seconds: result.seconds,
      tokens,
      timedOut: result.timedOut,
    };
  } catch (error) {
    return {
      ...base,
      score: 0,
      reproduced: false,
      checks: [],
      seconds: 0,
      tokens: 0,
      timedOut: false,
      error: String(error),
    };
  } finally {
    const kept = join(out, `${item.name}-${index}`);
    try {
      cpSync(folder, kept, { recursive: true, filter: (path) => !path.includes('node_modules') });
    } catch (error) {
      console.error(`no evidence of ${item.name}#${index}: ${error}`);
    }
  }
}

queue = cases.flatMap((item) => Array.from({ length: runs }, (_, index) => () => one(item, index + 1)));
const results: Result[] = [];
const save = () =>
  writeFileSync(
    join(out, 'results.json'),
    JSON.stringify({ label: flags.label, repo, model: flags.model, effort: flags.effort, results }, null, 2),
  );
await Promise.all(
  Array.from({ length: Math.min(jobs, queue.length) }, async (_, worker) => {
    await Bun.sleep(worker * 700);
    for (let next = queue.shift(); next; next = queue.shift()) {
      const result = await next();
      results.push(result);
      save();
      console.error(
        `${result.case}#${result.run} ${result.score.toFixed(2)} ${result.seconds}s ${
          result.error ??
          [
            ...(result.timedOut ? ['timed out'] : []),
            ...result.checks.filter((check) => !check.pass).map((check) => check.name),
          ].join('; ')
        }`,
      );
    }
  }),
);
await halted();
await cleanup();

console.log(
  '| case | score | failure reproduced | not finished | mean s | mean output tokens |\n| --- | --- | --- | --- | --- | --- |',
);
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
const finished = (result: Result) => !result.error && !result.timedOut;
const scores: number[] = [];
for (const { name } of cases) {
  const own = results.filter((result) => result.case === name);
  const good = own.filter(finished);
  const score = good.length ? mean(good.map((r) => r.score)) : null;
  if (score !== null) scores.push(score);
  console.log(
    `| ${name} | ${score?.toFixed(2) ?? '-'} | ${good.filter((r) => r.reproduced).length}/${good.length} | ${own.length - good.length} | ${mean(good.map((r) => r.seconds)).toFixed(0)} | ${mean(good.map((r) => r.tokens)).toFixed(0)} |`,
  );
}
console.log(`| **all** | **${scores.length ? mean(scores).toFixed(2) : '-'}** | | | | |\n\n${out}`);
process.exit(results.some((result) => result.error) ? 1 : 0);
