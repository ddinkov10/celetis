import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runGit } from '../../engine/lib/process/git.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { createLockOwner, lockHolder } from '../../engine/lib/state/locks.ts';

const home = { saved: process.env.CELETIS_HOME, dir: '' };

beforeEach(() => {
  home.saved = process.env.CELETIS_HOME;
  home.dir = mkdtempSync(join(tmpdir(), 'celetis-home-'));
  process.env.CELETIS_HOME = home.dir;
});

afterEach(() => {
  if (home.saved === undefined) delete process.env.CELETIS_HOME;
  else process.env.CELETIS_HOME = home.saved;
  rmSync(home.dir, { recursive: true, force: true });
});

const locks = resolve(import.meta.dir, '../../engine/lib/state/locks.ts');
const lock = 'issue-12';
const path = process.env.PATH;
const unread = 'daemon: cannot read the owner of a lock; check Git access and run the command again';

let main: string;
let flag: string;
let faulty: string;
let holders: ChildProcess[];

async function git(args: string[], input?: string): Promise<string> {
  const result = await runGit(args, { cwd: main, input });
  if (result.code !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

const refValue = () => git(['rev-parse', `refs/celetis/locks/${lock}`]);

async function hold(body: string): Promise<{ holder: ChildProcess; said: string }> {
  const program = join(main, 'daemon.ts');
  writeFileSync(
    program,
    `import { spawn } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { createLockOwner } from ${JSON.stringify(locks)};
const owner = createLockOwner(${JSON.stringify(main)});
if ((await owner.take('${lock}')) !== null) throw new Error('the lock is held');
${body}
setInterval(() => {}, 1000);
`,
  );
  const holder = spawn(process.execPath, bunArgs(program, []), {
    env: { ...process.env, PATH: faulty },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  holders.push(holder);
  const said = await new Promise<string>((report, fail) => {
    holder.stdout.once('data', (data) => report(String(data).trim()));
    holder.once('exit', () => fail(new Error('the holder ended before its report')));
  });
  return { holder, said };
}

const failing = (command: string) => `for a in "$@"; do [ "$a" = ${command} ] && exit 128; done`;

const refusedUpdate = () =>
  `for a in "$@"; do [ "$a" = update-ref ] && { : > '${flag}.seen'; exit 1; }; [ "$a" = rev-parse ] && [ -e '${flag}.seen' ] && exit 128; done`;

function failReads(script: string): void {
  writeFileSync(flag, script);
  process.env.PATH = faulty;
}

describe.skipIf(process.platform === 'win32')('a failed read of a lock owner', () => {
  beforeEach(async () => {
    holders = [];
    main = mkdtempSync(join(tmpdir(), 'celetis-lock-owner-'));
    flag = join(main, 'fail');
    const bin = join(main, 'bin');
    mkdirSync(bin);
    writeFileSync(
      join(bin, 'git'),
      `#!/bin/sh\nif [ -e '${flag}' ]; then . '${flag}'; fi\nexec '${Bun.which('git')}' "$@"\n`,
      { mode: 0o700 },
    );
    faulty = `${bin}:${path}`;
    await git(['init', '-q']);
  });

  afterEach(async () => {
    process.env.PATH = path;
    for (const holder of holders) {
      if (holder.exitCode !== null || holder.signalCode !== null) continue;
      const ended = new Promise((done) => holder.once('exit', done));
      holder.kill('SIGKILL');
      await ended;
    }
    rmSync(main, { recursive: true, force: true });
  });

  test('registerSession keeps the daemon with a failed read', async () => {
    const { holder, said } = await hold(`const child = spawn('sleep', ['600'], { stdio: 'ignore' });
writeFileSync(${JSON.stringify(flag)}, ${JSON.stringify(failing('cat-file'))});
const result = await owner.registerSession(child.pid).then(() => 'registered', (error) => error.message);
rmSync(${JSON.stringify(flag)});
child.kill();
await new Promise((done) => child.once('close', done));
console.log(result);`);
    expect(said).toBe('registered');
    expect(JSON.parse(await git(['cat-file', 'blob', await refValue()])).daemon.pid).toBe(holder.pid);
    expect(await lockHolder(main, lock)).toBe(String(holder.pid));
  });

  describe.each(['rev-parse', 'cat-file'])('with a failed %s', (command) => {
    test('lockHolder and take stop, and the lock stays', async () => {
      await hold("console.log('held');");
      const old = await refValue();
      failReads(failing(command));
      await expect(lockHolder(main, lock)).rejects.toThrow(unread);
      await expect(createLockOwner(main).take(lock)).rejects.toThrow(unread);
      process.env.PATH = path;
      expect(await refValue()).toBe(old);
    });

    test('adopt answers unknown, and the lock stays', async () => {
      await hold("console.log('held');");
      const old = await refValue();
      failReads(failing(command));
      expect(await createLockOwner(main).adopt(lock, null)).toEqual({ kind: 'unknown' });
      process.env.PATH = path;
      expect(await refValue()).toBe(old);
    });
  });

  test('a failed read after a refused update stops take and leaves adopt unknown', async () => {
    failReads(refusedUpdate());
    await expect(createLockOwner(main).take(lock)).rejects.toThrow(unread);
    rmSync(`${flag}.seen`);
    expect(await createLockOwner(main).adopt(lock, null)).toEqual({ kind: 'unknown' });
  });

  test('an absent ref is free', async () => {
    expect(await lockHolder(main, lock)).toBe('');
    expect(await createLockOwner(main).take(lock)).toBeNull();
  });

  test('an absent ref is free with Git tracing', async () => {
    const trace = process.env.GIT_TRACE;
    process.env.GIT_TRACE = '1';
    try {
      expect(await lockHolder(main, lock)).toBe('');
      expect(await createLockOwner(main).take(lock)).toBeNull();
    } finally {
      if (trace === undefined) delete process.env.GIT_TRACE;
      else process.env.GIT_TRACE = trace;
    }
  });

  test('a blob with no owner record is free', async () => {
    const blob = await git(['hash-object', '-w', '--stdin'], 'not json\n');
    await git(['update-ref', '--no-deref', `refs/celetis/locks/${lock}`, blob]);
    expect(await createLockOwner(main).take(lock)).toBeNull();
    expect(await refValue()).not.toBe(blob);
  });
});
