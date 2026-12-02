import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { z } from 'zod';
import { childEnv, run } from '../../process/process.ts';
import { containProcess, type Job } from '../../process/windows.ts';

export type OpenCodeCall = (
  operation: string,
  request?: Readonly<{ params?: Readonly<Record<string, string>>; data?: unknown }>,
) => Promise<unknown>;

const startMs = 10_000;
const callMs = 10_000;
const pluginMs = 30_000;
const termMs = 1_000;
const drainMs = 250;
const lineLimit = 65_536;
const listening = /^server listening on (http:\/\/127\.0\.0\.1:\d{1,5})$/;
const passworded = /^server password ([A-Za-z0-9_-]+)$/;

const reply = z.object({ data: z.unknown() }).refine((value) => 'data' in value);

function listen(child: ChildProcess): Promise<{ url: string; password: string }> {
  return new Promise((resolve, reject) => {
    let url: string | undefined;
    let password: string | undefined;
    let buffer = '';
    const timer = setTimeout(() => fail(new Error('opencode serve printed no URL and password in time')), startMs);
    const fail = (error: Error) => {
      clearTimeout(timer);
      child.stdout?.off('data', onData);
      reject(error);
    };
    const onData = (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      for (let end = buffer.indexOf('\n'); end >= 0; end = buffer.indexOf('\n')) {
        const line = buffer.slice(0, end).replace(/\r$/, '');
        buffer = buffer.slice(end + 1);
        url ??= listening.exec(line)?.[1];
        password ??= passworded.exec(line)?.[1];
      }
      if (url && password) {
        clearTimeout(timer);
        child.stdout?.off('data', onData);
        child.stdout?.resume();
        resolve({ url, password });
      } else if (buffer.length > lineLimit) fail(new Error('opencode serve printed a line that is too long'));
    };
    child.stdout?.on('data', onData);
    child.once('error', (error) => fail(error));
    child.once('exit', () => fail(new Error('opencode serve ended before it printed its URL and password')));
  });
}

async function stop(child: ChildProcess, job: Job | null | undefined, exited: Promise<void>): Promise<void> {
  const pid = child.pid;
  if (pid) {
    if (process.platform === 'win32') {
      if (job) {
        job.terminate();
        job.close();
      } else spawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore', windowsHide: true });
    } else {
      try {
        process.kill(-pid, 'SIGTERM');
      } catch {}
      await Promise.race([exited, Bun.sleep(termMs)]);
      try {
        process.kill(-pid, 'SIGKILL');
      } catch {}
    }
  }
  await exited;
  await Promise.race([new Promise<void>((resolve) => child.once('close', () => resolve())), Bun.sleep(drainMs)]);
  child.stdout?.destroy();
  child.stderr?.destroy();
}

export async function withOpenCodeServer<T>(
  cwd: string,
  env: NodeJS.ProcessEnv,
  use: (call: OpenCodeCall) => Promise<T>,
): Promise<T> {
  const win = process.platform === 'win32';
  const child = spawn('opencode', ['serve', '--hostname', '127.0.0.1', '--port', '0'], {
    cwd,
    env: childEnv(env),
    detached: !win,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const exited = new Promise<void>((resolve) => {
    child.once('exit', () => resolve());
    child.once('error', () => resolve());
  });
  let job: Job | null | undefined;
  try {
    if (win && child.pid) job = containProcess(child.pid);
    const { url, password } = await listen(child);
    const callEnv = { ...env, OPENCODE_PASSWORD: password };
    const call: OpenCodeCall = async (operation, request = {}) => {
      const args = ['api', '--server', url, operation];
      for (const [key, value] of Object.entries(request.params ?? {})) args.push('--param', `${key}=${value}`);
      if (request.data !== undefined) args.push('--data', JSON.stringify(request.data));
      const result = await run('opencode', args, { cwd, env: callEnv, timeout: callMs });
      if (result.code !== 0) throw new Error(`opencode api ${operation} failed (exit ${result.code})`);
      let parsed: unknown;
      try {
        parsed = JSON.parse(result.stdout);
      } catch {
        throw new Error(`opencode api ${operation} printed no JSON`);
      }
      // The real config.get prints a bare JSON array, with no data field.
      if (operation === 'config.get' && Array.isArray(parsed)) return parsed;
      const checked = reply.safeParse(parsed);
      if (!checked.success) throw new Error(`opencode api ${operation} printed no data field`);
      return checked.data.data;
    };
    const deadline = Date.now() + pluginMs;
    for (;;) {
      const asked = Date.now();
      const plugins = await call('plugin.list').catch(() => undefined);
      if (Array.isArray(plugins) && plugins.length > 0) break;
      if (asked >= deadline) throw new Error('opencode serve loaded no plugin in time');
      await Bun.sleep(25);
    }
    return await use(call);
  } finally {
    await stop(child, job, exited);
  }
}
