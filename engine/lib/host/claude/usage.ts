import { createHash } from 'node:crypto';
import { constants, type Stats } from 'node:fs';
import { lstat, open, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { z } from 'zod';
import {
  type Failures,
  failureDetail,
  isFailureError,
  noFailures,
  type Observation,
  observationRecord,
  type RetryEntry,
  retryEntry,
} from '../../failure/failure.ts';
import { mainCheckout } from '../../process/git.ts';
import { bunArgs } from '../../process/process.ts';
import { isSessionId } from '../../state/fields.ts';
import { uuidText } from '../../state/schemas.ts';
import { captureFiles, privateMode, withLock, writeAtomic } from '../../state/state.ts';
import {
  type ObservedUsage,
  type UsageAttempt,
  type UsageObservation,
  unknownUsage,
  usageAttempt,
  usageAttemptSchema,
} from '../usage.ts';

const observation = z.discriminatedUnion('kind', [
  z.looseObject({ kind: z.literal('blocked'), reason: z.string().min(1), resetAt: z.null() }),
  z.looseObject({ kind: z.literal('available') }),
  z.looseObject({ kind: z.literal('unknown') }),
]) satisfies z.ZodType<UsageObservation>;
const entry = z.looseObject({ key: z.string().regex(/^[0-9a-f]{64}$/), observation });
export const attemptFile = z.looseObject({ schema: z.literal(1), attempt: usageAttemptSchema });
export const eventsFile = z.looseObject({ schema: z.literal(1), attempt: usageAttemptSchema, events: z.array(entry) });
export const failuresFile = z.looseObject({
  schema: z.literal(1),
  attempt: usageAttemptSchema,
  observations: z.array(observationRecord),
});
export const retriesFile = z.looseObject({
  schema: z.literal(1),
  attempt: usageAttemptSchema,
  retries: z.array(retryEntry),
});
const hookEvent = z.looseObject({
  session_id: z.string(),
  prompt_id: uuidText,
  cwd: z.string(),
  agent_id: z.never().optional(),
  hook_event_name: z.enum(['Stop', 'StopFailure']),
});
const stopEvent = z.looseObject({
  hook_event_name: z.literal('Stop'),
  error: z.never().optional(),
  stop_hook_active: z.boolean(),
  last_assistant_message: z.string(),
});
const limitEvent = z.looseObject({
  hook_event_name: z.literal('StopFailure'),
  error: z.literal('rate_limit'),
  last_assistant_message: z.string(),
});

const failureEvent = z.looseObject({
  hook_event_name: z.literal('StopFailure'),
  error: z.string().catch('unknown'),
  error_details: z.string().optional().catch(undefined),
  last_assistant_message: z.string().optional().catch(undefined),
});

type Entry = z.infer<typeof entry>;
type State = { schema: 1; attempt: UsageAttempt; events: Entry[] };
const limit = 16 * 1024 * 1024;
const listLimit = 64;
const sameAttempt = (a: UsageAttempt, b: UsageAttempt) =>
  a.id === b.id && a.host === b.host && a.main === b.main && a.startedAt === b.startedAt && a.sessionId === b.sessionId;
const failure = () => new Error('usage-hook: invalid or unsafe attempt capture');

async function directory(path: string): Promise<void> {
  const stat = await lstat(path);
  if (!isAbsolute(path) || !stat.isDirectory() || !privateMode(stat) || (await realpath(path)) !== path)
    throw failure();
}

async function read(path: string): Promise<string | null> {
  let before: Stats;
  try {
    before = await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
  if (!before.isFile() || !privateMode(before) || before.size > limit) throw failure();
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const opened = await file.stat();
    if (!opened.isFile() || opened.ino !== before.ino || opened.dev !== before.dev) throw failure();
    return new TextDecoder('utf-8', { fatal: true }).decode(await file.readFile());
  } finally {
    await file.close();
  }
}

async function binding(path: string): Promise<UsageAttempt> {
  await directory(path);
  const parsed = attemptFile.safeParse(JSON.parse((await read(captureFiles(path).attempt)) ?? 'null'));
  if (
    !parsed.success ||
    parsed.data.attempt.host !== 'claude' ||
    !isSessionId('claude', parsed.data.attempt.sessionId) ||
    (await realpath(parsed.data.attempt.main)) !== parsed.data.attempt.main
  )
    throw failure();
  return parsed.data.attempt;
}

async function state(path: string, attempt: UsageAttempt): Promise<State> {
  const text = await read(captureFiles(path).events);
  if (text === null) return { schema: 1, attempt, events: [] };
  const parsed = eventsFile.safeParse(JSON.parse(text));
  if (!parsed.success || !sameAttempt(attempt, parsed.data.attempt)) throw failure();
  const events = parsed.data.events;
  if (new Set(events.map((event) => event.key)).size !== events.length) throw failure();
  return { schema: 1, attempt, events };
}

async function locked<T>(path: string, work: () => Promise<T>): Promise<T> {
  await directory(path);
  return withLock(captureFiles(path).lock, work);
}

async function create(path: string, text: string): Promise<void> {
  const previous = await read(path);
  if (previous !== null) {
    if (previous !== text) throw failure();
    return;
  }
  await writeFile(path, text, { flag: 'wx', mode: 0o600 });
}

const engineVariables = { BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', DO_NOT_TRACK: '1' };
const windowsHookWrapper = `const r = require("node:child_process").spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, ...${JSON.stringify(engineVariables)} } }); process.exit(r.status ?? 1);`;

// A command hook of Claude Code has no env field, and its exec form runs with no shell.
function engineHook(args: string[]): { command: string; args: string[] } {
  if (process.platform === 'win32')
    return { command: process.execPath, args: bunArgs('-e', [windowsHookWrapper, ...args]) };
  return {
    command: '/usr/bin/env',
    args: [...Object.entries(engineVariables).map(([name, value]) => `${name}=${value}`), process.execPath, ...args],
  };
}

export async function prepareClaudeUsage(
  attempt: UsageAttempt,
  captureDirectory: string,
  start: Readonly<{ resumed: boolean }>,
): Promise<string[]> {
  if (
    !usageAttempt(attempt) ||
    attempt.host !== 'claude' ||
    !isSessionId('claude', attempt.sessionId) ||
    (await realpath(attempt.main)) !== attempt.main
  )
    throw failure();
  const files = captureFiles(captureDirectory);
  const settings = files.settings;
  await locked(captureDirectory, async () => {
    await create(files.attempt, `${JSON.stringify({ schema: 1, attempt })}\n`);
    const hook = engineHook(bunArgs(join(import.meta.dir, '../../../usage-hook.ts'), [captureDirectory, attempt.id]));
    const hooks = Object.fromEntries(
      ['Stop', 'StopFailure'].map((event) => [event, [{ hooks: [{ type: 'command', ...hook }] }]]),
    );
    await create(settings, `${JSON.stringify({ hooks })}\n`);
  });
  return start.resumed ? ['--settings', settings] : ['--session-id', attempt.sessionId, '--settings', settings];
}

export function limitReason(message: string): string | null {
  const name = /^You've hit your (session|weekly|5-hour|Opus|Sonnet|Fable|usage) limit · resets [^\r\n]{1,160}$/.exec(
    message,
  )?.[1];
  if (!name) return null;
  return name === 'usage' ? 'Claude usage allowance is exhausted.' : `Claude ${name} usage allowance is exhausted.`;
}

function classify(event: z.infer<typeof hookEvent>): Entry['observation'] {
  if (stopEvent.safeParse(event).success) return { kind: 'available' };
  const limited = limitEvent.safeParse(event);
  if (!limited.success) return { kind: 'unknown' };
  const reason = limitReason(limited.data.last_assistant_message);
  return reason ? { kind: 'blocked', reason, resetAt: null } : { kind: 'unknown' };
}

function digest(parts: unknown[]): string {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

function observe(event: z.infer<typeof hookEvent>, at: number): Observation | null {
  if (stopEvent.safeParse(event).success) return { kind: 'success', key: digest([event.prompt_id, 'Stop']), at };
  const failed = failureEvent.safeParse(event);
  if (!failed.success || failed.data.error === 'rate_limit') return null;
  const error = isFailureError(failed.data.error) ? failed.data.error : 'unknown';
  const detail = failureDetail(failed.data.error_details || failed.data.last_assistant_message, error);
  return { kind: 'failure', key: digest([event.prompt_id, 'StopFailure', error, detail]), error, detail, at };
}

async function load<S extends z.ZodType<{ attempt: UsageAttempt }>>(
  path: string,
  schema: S,
  attempt: UsageAttempt,
): Promise<z.output<S> | null> {
  const text = await read(path);
  if (text === null) return null;
  const parsed = schema.safeParse(JSON.parse(text));
  if (!parsed.success || !sameAttempt(attempt, parsed.data.attempt)) throw failure();
  return parsed.data;
}

async function noteObservation(path: string, attempt: UsageAttempt, noted: Observation): Promise<void> {
  const file = captureFiles(path).failures;
  const list = (await load(file, failuresFile, attempt).catch(() => null))?.observations ?? [];
  if (list.some((previous) => previous.key === noted.key)) return;
  if (noted.kind === 'success' && list.at(-1)?.kind !== 'failure') return;
  const next = failuresFile.parse({ schema: 1, attempt, observations: [...list, noted].slice(-listLimit) });
  await writeAtomic(file, `${JSON.stringify(next)}\n`);
}

export async function receiveClaudeUsage(captureDirectory: string, attemptId: string, value: unknown): Promise<void> {
  const attempt = await binding(captureDirectory);
  if (attempt.id !== attemptId) throw failure();
  const parsed = hookEvent.safeParse(value);
  if (
    !parsed.success ||
    parsed.data.session_id !== attempt.sessionId ||
    (await mainCheckout(parsed.data.cwd).catch(() => null)) !==
      (await mainCheckout(attempt.main).catch(() => undefined)) ||
    Date.now() < attempt.startedAt
  )
    return;
  const event = parsed.data;
  const result = classify(event);
  const key = digest([event.prompt_id, event.hook_event_name, result]);
  const noted = observe(event, Date.now());
  await locked(captureDirectory, async () => {
    if (!sameAttempt(attempt, await binding(captureDirectory))) throw failure();
    const previous = await state(captureDirectory, attempt);
    if (!previous.events.some((event) => event.key === key)) {
      const next: State = { schema: 1, attempt, events: [...previous.events, { key, observation: result }] };
      await writeAtomic(captureFiles(captureDirectory).events, `${JSON.stringify(next)}\n`);
    }
    if (noted) await noteObservation(captureDirectory, attempt, noted);
  });
}

export async function readClaudeUsage(attempt: UsageAttempt, captureDirectory: string): Promise<ObservedUsage> {
  const unknown = unknownUsage(attempt);
  if (!usageAttempt(attempt) || attempt.host !== 'claude' || attempt.sessionId === null) return unknown;
  try {
    if (!sameAttempt(attempt, await binding(captureDirectory))) return unknown;
    const record = await state(captureDirectory, attempt);
    const latest = record.events.at(-1);
    if (!latest) return unknown;
    return {
      attemptId: attempt.id,
      sessionId: attempt.sessionId,
      sequence: record.events.length,
      observation: latest.observation,
    };
  } catch {
    return unknown;
  }
}

export async function readClaudeFailures(attempt: UsageAttempt, captureDirectory: string): Promise<Failures> {
  if (!usageAttempt(attempt) || attempt.host !== 'claude' || attempt.sessionId === null) return noFailures;
  try {
    if (!sameAttempt(attempt, await binding(captureDirectory))) return noFailures;
    const files = captureFiles(captureDirectory);
    const [failures, retries] = await Promise.all([
      load(files.failures, failuresFile, attempt).catch(() => null),
      load(files.retries, retriesFile, attempt).then(
        (record) => record?.retries ?? [],
        () => null,
      ),
    ]);
    return { observations: failures?.observations ?? [], retries };
  } catch {
    return noFailures;
  }
}

export async function recordClaudeRetry(
  attempt: UsageAttempt,
  captureDirectory: string,
  entry: RetryEntry,
): Promise<void> {
  if (!usageAttempt(attempt) || attempt.host !== 'claude') throw failure();
  const recorded = retryEntry.parse(entry);
  await locked(captureDirectory, async () => {
    if (!sameAttempt(attempt, await binding(captureDirectory))) throw failure();
    const file = captureFiles(captureDirectory).retries;
    const list = (await load(file, retriesFile, attempt))?.retries ?? [];
    const same = (previous: RetryEntry) => previous.answers === recorded.answers && previous.kind === recorded.kind;
    const retries = list.some(same)
      ? list.map((previous) => (same(previous) ? recorded : previous))
      : [...list, recorded];
    const next = retriesFile.parse({ schema: 1, attempt, retries: retries.slice(-listLimit) });
    await writeAtomic(file, `${JSON.stringify(next)}\n`);
  });
}
