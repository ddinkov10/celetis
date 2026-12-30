import { constants } from 'node:fs';
import { open, readdir } from 'node:fs/promises';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { type Cause, causes, cleanDetail, type FailureError, failureError } from '../failure/failure.ts';
import { type Host, hosts } from '../host/names.ts';
import { recordEvent } from '../state/events.ts';
import { forbidden, issueKey, lowerUuid } from '../state/schemas.ts';
import { checkFolder, ensureFolder, repositoryLayout, writeAtomic } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type Level, levels } from '../workflow/effort.ts';
import { type SessionWork, sessionWorks } from '../workflow/workflow.ts';

const outcomes = ['exited', 'no-saved-turn', 'usage-limit', 'stopped', 'unverified', 'not-started'] as const;
export type AttemptOutcome = (typeof outcomes)[number];
export type AttemptFinish = Readonly<
  | { outcome: AttemptOutcome; code: number | null; reason: string | null }
  | {
      outcome: 'failed';
      code: number | null;
      reason: null;
      cause: Cause;
      detail: string;
      error: FailureError | null;
    }
>;
export type AttemptOpen = Readonly<{
  id: string;
  issue: IssueKey;
  work: SessionWork;
  start: 'new' | 'resume';
  host: Host;
  model: string | null;
  effort: Level | null;
  startedAt: number;
}>;

export const entryName = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.json$/;
const textLimit = 512;

function clean(value: string | null): string | null {
  if (value === null) return null;
  const text = [...value.replace(forbidden, ' ').trim()].slice(0, textLimit).join('').trimEnd();
  return text === '' ? null : text;
}

const time = z.string().refine((value) => {
  const at = new Date(value);
  return !Number.isNaN(at.getTime()) && at.toISOString() === value;
});
const text = z.string().refine((value) => clean(value) === value);
const count = z.int().nonnegative();
export type AttemptUse = Readonly<{
  sessionId: string;
  costUsd: number | null;
  tokens: Readonly<{ input: number; output: number; cacheRead: number; cacheWrite: number }> | null;
  waits: readonly Readonly<{ from: string; to: string }>[] | null;
  children:
    | readonly Readonly<{ name: string; model: string | null; startedAt: string; endedAt: string; tokens: number }>[]
    | null;
}>;
const notBefore = (from: string, to: string) => Date.parse(to) >= Date.parse(from);
const attemptUse: z.ZodType<AttemptUse> = z.strictObject({
  sessionId: text,
  costUsd: z.number().nonnegative().nullable(),
  tokens: z.strictObject({ input: count, output: count, cacheRead: count, cacheWrite: count }).nullable(),
  waits: z
    .array(z.strictObject({ from: time, to: time }).refine((wait) => notBefore(wait.from, wait.to)))
    .refine((waits) => waits.every((wait, i) => i === 0 || notBefore((waits[i - 1] as typeof wait).to, wait.from)))
    .nullable(),
  children: z
    .array(
      z
        .strictObject({
          name: text,
          model: text.nullable(),
          startedAt: time,
          endedAt: time,
          tokens: count,
        })
        .refine((child) => notBefore(child.startedAt, child.endedAt)),
    )
    .nullable(),
});
export const attemptEntry = z.strictObject({
  schema: z.literal(1),
  id: lowerUuid,
  issue: issueKey,
  work: z.enum(sessionWorks),
  start: z.enum(['new', 'resume']),
  host: z.enum(hosts),
  model: text.nullable(),
  effort: z.enum(levels).nullable(),
  startedAt: time,
  end: z
    .discriminatedUnion('outcome', [
      z.strictObject({ at: time, outcome: z.enum(outcomes), code: z.int().nullable(), reason: text.nullable() }),
      z.strictObject({
        at: time,
        outcome: z.literal('failed'),
        code: z.int().nullable(),
        reason: z.null(),
        cause: z.enum(causes),
        detail: z.string().refine((detail) => detail !== '' && cleanDetail(detail) === detail),
        error: failureError.nullable(),
      }),
    ])
    .nullable(),
  use: attemptUse.optional(),
});
const isAttempt = (value: unknown): value is z.output<typeof attemptEntry> => attemptEntry.safeParse(value).success;
export type AttemptEntry = Readonly<z.output<typeof attemptEntry>>;

export function attemptModel(host: Host, chosen: string, kept: string | null): string | null {
  return host === 'claude' ? chosen : kept;
}

const unreadable = (path: string, reason: string) => new HostError(`attempts: ${path}: ${reason}`, exits.blocked);

export const byStart = (a: AttemptEntry, b: AttemptEntry) =>
  a.startedAt.localeCompare(b.startedAt) || a.id.localeCompare(b.id);

async function readEntry(path: string): Promise<AttemptEntry> {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    if (!(await handle.stat()).isFile()) throw unreadable(path, 'need a regular file');
    const value: unknown = JSON.parse(await handle.readFile('utf8'));
    if (!isAttempt(value)) throw unreadable(path, 'not a valid attempt record');
    return value;
  } finally {
    await handle.close();
  }
}

export async function readAttempt(common: string, issue: IssueKey, id: string): Promise<AttemptEntry> {
  const path = repositoryLayout(common).attemptEntry(issue, id);
  const entry = await readEntry(path);
  if (entry.id !== id || entry.issue !== issue) throw unreadable(path, 'not the record of its name');
  return entry;
}

function report(issue: IssueKey, error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error);
  recordEvent({ name: 'attempt-record', message: `attempt-record: ${reason}`, issue });
}

export async function recordAttemptStart(common: string, open: AttemptOpen): Promise<void> {
  try {
    const layout = repositoryLayout(common);
    ensureFolder(layout.root);
    ensureFolder(layout.attempts);
    ensureFolder(layout.attemptFolder(open.issue));
    const entry: AttemptEntry = {
      schema: 1,
      id: open.id,
      issue: open.issue,
      work: open.work,
      start: open.start,
      host: open.host,
      model: clean(open.model),
      effort: open.effort,
      startedAt: new Date(open.startedAt).toISOString(),
      end: null,
    };
    await writeAtomic(layout.attemptEntry(open.issue, open.id), `${JSON.stringify(entry)}\n`, { mode: 0o600 });
  } catch (error) {
    report(open.issue, error);
  }
}

export async function recordAttemptEnd(
  common: string,
  issue: IssueKey,
  id: string,
  finish: AttemptFinish,
): Promise<void> {
  try {
    const layout = repositoryLayout(common);
    const path = layout.attemptEntry(issue, id);
    checkFolder(layout.root);
    checkFolder(layout.attempts);
    checkFolder(layout.attemptFolder(issue));
    let entry: AttemptEntry;
    try {
      entry = await readEntry(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT' && finish.outcome === 'not-started') return;
      throw error;
    }
    if (entry.end !== null) return;
    const at = new Date().toISOString();
    const end =
      finish.outcome === 'failed'
        ? { at, ...finish, detail: cleanDetail(finish.detail) || finish.cause }
        : { at, ...finish, reason: clean(finish.reason) };
    await writeAtomic(path, `${JSON.stringify({ ...entry, end })}\n`, { mode: 0o600 });
  } catch (error) {
    report(issue, error);
  }
}

function cleanUse(use: AttemptUse): AttemptUse {
  return {
    ...use,
    sessionId: clean(use.sessionId) ?? '',
    children:
      use.children?.map((child) => ({
        ...child,
        name: clean(child.name) ?? 'child agent',
        model: clean(child.model),
      })) ?? null,
  };
}

export async function recordAttemptUse(
  common: string,
  issue: IssueKey,
  id: string,
  read: (entry: AttemptEntry) => Promise<AttemptUse | null>,
): Promise<void> {
  try {
    const layout = repositoryLayout(common);
    const path = layout.attemptEntry(issue, id);
    checkFolder(layout.root);
    checkFolder(layout.attempts);
    checkFolder(layout.attemptFolder(issue));
    const entry = await readEntry(path);
    if (entry.end === null || entry.use !== undefined) return;
    const use = await read(entry);
    if (use === null) return;
    const next: unknown = { ...entry, use: cleanUse(use) };
    if (!isAttempt(next)) throw unreadable(path, 'the use of the session is not valid');
    await writeAtomic(path, `${JSON.stringify(next)}\n`, { mode: 0o600 });
  } catch (error) {
    report(issue, error);
  }
}

export async function readAttempts(
  common: string,
  issue: IssueKey,
): Promise<Readonly<{ entries: readonly AttemptEntry[]; invalid: readonly string[] }>> {
  const layout = repositoryLayout(common);
  const folder = layout.attemptFolder(issue);
  if (checkFolder(layout.root) === null || checkFolder(layout.attempts) === null || checkFolder(folder) === null)
    return { entries: [], invalid: [] };
  let names: string[];
  try {
    names = await readdir(folder.path);
  } catch (error) {
    throw unreadable(folder.path, `cannot read the folder: ${error instanceof Error ? error.message : error}`);
  }
  const entries: AttemptEntry[] = [];
  const invalid: string[] = [];
  for (const name of names.sort()) {
    const id = entryName.exec(name)?.[1];
    if (id === undefined) continue;
    try {
      entries.push(await readAttempt(common, issue, id));
    } catch {
      invalid.push(name);
    }
  }
  entries.sort(byStart);
  return { entries, invalid };
}

export async function readFailedAttempt(
  common: string,
  issue: IssueKey,
): Promise<Readonly<{
  attempt: AttemptEntry;
  cause: Cause;
  detail: string;
  error: FailureError | null;
}> | null> {
  const attempt = (await readAttempts(common, issue)).entries.at(-1);
  if (attempt?.end?.outcome !== 'failed') return null;
  const { cause, detail, error } = attempt.end;
  return { attempt, cause, detail, error };
}
