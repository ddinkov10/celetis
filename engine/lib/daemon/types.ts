import { isAbsolute } from 'node:path';
import { z } from 'zod';
import { decisionEntry } from '../chief/decisions.ts';
import { runFailure, stages } from '../chief/duty.ts';
import { HostError } from '../command/errors.ts';
import { type ExitCode, exitCodeOf, exits, passThrough } from '../contract/contract.ts';
import { causes, failureError } from '../failure/failure.ts';
import { hosts } from '../host/names.ts';
import { selection } from '../host/selection.ts';
import type { ProcessState } from '../process/identity.ts';
import { agentChoice, queueAction, queueView } from '../queue/types.ts';
import type { RunInput, RunState } from '../run/engine.ts';
import { commit, isCommit } from '../state/fields.ts';
import { bounded, code, count, issueKey, members, revisionText, uuidText } from '../state/schemas.ts';
import { daemonSocketPath, type RepositoryLayout, repositoryLayout } from '../state/state.ts';
import { isSafeId } from '../terminal/terminal.ts';
import type { DialogKind } from '../terminal/types.ts';
import type { IssueKey } from '../tracker/key.ts';
import { levels, models } from '../workflow/effort.ts';
import { keyedSubject, sessionWorks, slotWorks } from '../workflow/workflow.ts';

export const textLimit = 4096;
export const stopLine = 'daemon: the daemon stops; start it again, then send the request';
export const stopKeptLine = (key: IssueKey) => `#${key}: the tab did not close; the run goes on`;
export const unprovedStopAct =
  'End those processes, then restart the daemon: celetis daemon stop, then celetis daemon start.';
export const codexStopLine = 'The daemon cannot prove the end of a Codex session. Close its tab, then use Set aside.';
export const requestUsage =
  'usage: GET /status | POST /run {"number":<issue>,"selection":<selection>,"effort":<level>|null,"model":<model>|null} | POST /auto {"on":<boolean>,"selection":<selection>} | POST /queue {"id":<uuid>,"choice":<choice>} | POST /resume {"number":<issue>,"selection":<selection>} | POST /assist {"number":<issue>,"selection":<selection>} | POST /run/accept {"number":<issue>,"selection":<selection>} | POST /stop {} | POST /retry {"number":<issue>,"waitId":<text>} | POST /aside {"number":<issue>} | POST /halt {"number":<issue>,"terminal":<id>} | POST /continue {"number":<issue>,"terminal":<id>|null} | POST /fresh {"number":<issue>,"terminal":<id>|null} | POST /queue/action {"action":<action>,"selection":<selection>} | POST /queue/reconcile {} | POST /land {"number":<issue>,"subject":<subject>,"selection":<selection>,"from":<path>} or {"branch":<branch>,"remove":<boolean>,"selection":<selection>,"from":<path>} or {"update":<branch>,"selection":<selection>,"from":<path>} | POST /held-land {"number":<issue>,"head":<commit>,"patch":<commit>} | POST /held-discard {"number":<issue>} | POST /trunk-move {"target":<commit>} | POST /coordinator/open {"selection":<selection>} | POST /coordinator/read {"number":<issue>} | POST /coordinator/send {"number":<issue>,"authority":"maintainer"|"coordinator","text":<text>,"token":<uuid>} | POST /coordinator/end-assist {"number":<issue>,"token":<uuid>} | POST /coordinator/pass {"text":<text>,"token":<uuid>} | POST /coordinator/deliver {"number":<issue>,"token":<uuid>} | POST /chief/open {"selection":<selection>,"auto":<boolean>} | POST /chief/end {"token":<uuid>|null} | POST /chief/status {} | POST /chief/answer {"number":<issue>,"authority":"maintainer"|"chief","text":<text>,"token":<uuid>} | POST /chief/order {"authority":"maintainer"|"chief","text":<text>,"token":<uuid>} | POST /chief/told {"id":<entry>,"token":<uuid>} | POST /chief/coordinator {"selection":<selection>,"token":<uuid>} | POST /chief/resume {"token":<uuid>} | POST /chief/comment {"number":<issue>,"form":"question"|"notice"|"reply","text":<text>,"token":<uuid>} | POST /chief/comments {"number":<issue>,"token":<uuid>}; <selection> is {"explicit"?:"claude"|"codex"|"opencode","environment"?:<text>}; <level> is low|medium|high|xhigh|max; <model> is haiku|sonnet|opus|fable; <choice> is {"kind":"default"} or {"kind":"explicit","host":"claude"|"codex"|"opencode"}; <action> is a queue action of celetis queue action';

const text = bounded(textLimit);
const filled = text.refine((value) => value.length > 0);
const absolute = filled.refine(isAbsolute);
const branchName = filled.refine((value) => !/[\r\n]/.test(value));
const hash = z.string().refine(isCommit);
const exitCode = z.custom<ExitCode>((value) => exitCodeOf(value) !== null);
const latin1 = z.string().refine((value) => Buffer.from(value, 'latin1').toString('latin1') === value);

const authorities: Record<'maintainer' | 'coordinator', true> = { maintainer: true, coordinator: true };
const authority = members(authorities);
const chiefAuthorities: Record<'maintainer' | 'chief', true> = { maintainer: true, chief: true };
const chiefAuthority = members(chiefAuthorities);
const commentForm = z.enum(['question', 'notice', 'reply']);

const routed = <K extends string, T extends object>(kind: K, body: z.ZodType<T>) =>
  body.transform((value) => ({ kind, ...value }));

const bodies = {
  run: routed(
    'run',
    z.strictObject({
      number: issueKey,
      selection,
      effort: z.enum(levels).nullable(),
      model: z.enum(models).nullable(),
    }),
  ),
  auto: routed('auto', z.strictObject({ on: z.boolean(), selection })),
  queue: routed('queue', z.strictObject({ id: uuidText, choice: agentChoice })),
  resume: routed('resume', z.strictObject({ number: issueKey, selection })),
  assist: routed('assist', z.strictObject({ number: issueKey, selection })),
  'run-accept': routed('run-accept', z.strictObject({ number: issueKey, selection })),
  retry: routed('retry', z.strictObject({ number: issueKey, waitId: filled })),
  aside: routed('aside', z.strictObject({ number: issueKey })),
  halt: routed('halt', z.strictObject({ number: issueKey, terminal: z.string().refine(isSafeId) })),
  continue: routed('continue', z.strictObject({ number: issueKey, terminal: z.string().refine(isSafeId).nullable() })),
  fresh: routed('fresh', z.strictObject({ number: issueKey, terminal: z.string().refine(isSafeId).nullable() })),
  stop: z.strictObject({}).transform(() => ({ kind: 'stop' as const })),
  'queue-action': routed('queue-action', z.strictObject({ action: queueAction, selection })),
  'queue-reconcile': z.strictObject({}).transform(() => ({ kind: 'queue-reconcile' as const })),
  land: routed(
    'land',
    z.union([
      z
        .strictObject({ number: issueKey, subject: z.string(), selection, from: absolute })
        .refine(({ number, subject }) => landingSubject(number, subject)),
      z.strictObject({ branch: branchName, remove: z.boolean(), selection, from: absolute }),
      z.strictObject({ update: branchName, selection, from: absolute }),
    ]),
  ),
  'held-land': routed('held-land', z.strictObject({ number: issueKey, head: hash, patch: hash })),
  'held-discard': routed('held-discard', z.strictObject({ number: issueKey })),
  'trunk-move': routed('trunk-move', z.strictObject({ target: hash })),
  'coordinator-open': routed('coordinator-open', z.strictObject({ selection })),
  'coordinator-read': routed('coordinator-read', z.strictObject({ number: issueKey })),
  'coordinator-send': routed(
    'coordinator-send',
    z.strictObject({ number: issueKey, authority, text: z.string(), token: uuidText }),
  ),
  'coordinator-end-assist': routed('coordinator-end-assist', z.strictObject({ number: issueKey, token: uuidText })),
  'coordinator-pass': routed('coordinator-pass', z.strictObject({ text: z.string(), token: uuidText })),
  'coordinator-deliver': routed('coordinator-deliver', z.strictObject({ number: issueKey, token: uuidText })),
  'chief-open': routed('chief-open', z.strictObject({ selection, auto: z.boolean() })),
  'chief-end': routed('chief-end', z.strictObject({ token: uuidText.nullable() })),
  'chief-status': z.strictObject({}).transform(() => ({ kind: 'chief-status' as const })),
  'chief-answer': routed(
    'chief-answer',
    z.strictObject({ number: issueKey, authority: chiefAuthority, text: z.string(), token: uuidText }),
  ),
  'chief-order': routed(
    'chief-order',
    z.strictObject({ authority: chiefAuthority, text: z.string(), token: uuidText }),
  ),
  'chief-told': routed('chief-told', z.strictObject({ id: count, token: uuidText })),
  'chief-coordinator': routed('chief-coordinator', z.strictObject({ selection, token: uuidText })),
  'chief-resume': routed('chief-resume', z.strictObject({ token: uuidText })),
  'chief-comment': routed(
    'chief-comment',
    z.strictObject({ number: issueKey, form: commentForm, text: z.string(), token: uuidText }),
  ),
  'chief-comments': routed('chief-comments', z.strictObject({ number: issueKey, token: uuidText })),
};

const refusal = z.strictObject({ accepted: z.literal(false), line: text, code: exitCode });
const daemonAnswer = z.union([
  z.strictObject({ accepted: z.literal(true), run: uuidText.nullable(), waits: text.optional() }),
  refusal,
]);
const coordinatorAnswer = z.union([
  z.strictObject({
    accepted: z.literal(true),
    opened: z.boolean(),
    otherMode: z.array(z.enum(['coordinator', 'chief'])).optional(),
  }),
  refusal,
]);
const autos: Record<'on' | 'off' | 'stopping', true> = { on: true, off: true, stopping: true };
const chiefStatusAnswer = z.union([
  z.strictObject({
    accepted: z.literal(true),
    chief: z.boolean(),
    coordinator: z.boolean(),
    entries: z.array(decisionEntry),
    stage: z.enum(stages),
    opens: code,
    auto: members(autos),
    together: z.boolean(),
    failures: z.array(runFailure),
    resume: z.strictObject({ possible: z.boolean(), why: z.string().nullable() }),
    errand: z.array(issueKey).nullable().optional(),
  }),
  refusal,
]);
const chiefCommentAnswer = z.union([z.strictObject({ accepted: z.literal(true), reference: filled }), refusal]);
const chiefCommentsAnswer = z.union([
  z.strictObject({
    accepted: z.literal(true),
    question: z.strictObject({
      reference: filled,
      text: z.string(),
      state: z.enum(['posts', 'checks', 'posted', 'failed']),
      closed: z.enum(['delivered', 'moved', 'ended']).nullable(),
    }),
    comments: z.array(
      z.strictObject({ id: count, at: filled, text: z.string(), state: z.enum(['new', 'told', 'handled']) }),
    ),
  }),
  refusal,
]);
const screenAnswer = z.union([
  z.strictObject({ accepted: z.literal(true), text: z.string(), complete: z.boolean(), why: text.nullable() }),
  refusal,
]);
const queueAnswer = z.union([
  z.strictObject({ accepted: z.literal(true), run: uuidText.nullable(), view: queueView }),
  refusal,
]);
const landingRecord = z.union([
  z.strictObject({ out: latin1 }),
  z.strictObject({ err: latin1 }),
  z.strictObject({ code: exitCode }),
]);

export const daemonIdentity = z.strictObject({
  schema: z.literal(1),
  pid: count,
  start: filled,
  revision: z.string().regex(commit),
  main: absolute,
  common: absolute,
  socket: absolute,
});

const kinds: Record<RunInput['kind'], true> = {
  number: true,
  auto: true,
  queue: true,
  resume: true,
  assist: true,
  accept: true,
};
const states: Record<RunState, true> = {
  starting: true,
  running: true,
  checking: true,
  waiting: true,
  exiting: true,
  'quota-wait': true,
  'slot-wait': true,
  stopping: true,
  ending: true,
  'taken-over': true,
  finished: true,
};
const reads: Record<ProcessState, true> = { runs: true, gone: true, unknown: true };
const ends: Record<'closed' | 'gate' | 'stopped', true> = { closed: true, gate: true, stopped: true };
const attentions: Record<'dialog' | 'turn-ended' | 'quota-wait', true> = {
  dialog: true,
  'turn-ended': true,
  'quota-wait': true,
};
const dialogs: Record<DialogKind, true> = { permission: true, question: true, auth: true };
const boardUrl = /^http:\/\/127\.0\.0\.1:[0-9]{1,5}$/;

const attention = z.strictObject({ state: members(attentions), kind: members(dialogs).nullable(), changedMs: code });
const failure = z.strictObject({
  cause: z.enum(causes),
  detail: filled,
  error: failureError.nullable(),
  retry: z.strictObject({ index: z.union([z.literal(1), z.literal(2)]), at: code }).nullable(),
  attempt: filled,
});
const runRow = z.strictObject({
  id: uuidText,
  kind: members(kinds),
  issue: issueKey.nullable(),
  numbers: z.array(issueKey).nullable(),
  step: z.enum(sessionWorks).nullable(),
  host: z.enum(hosts).nullable(),
  tab: text.nullable(),
  terminal: text.nullable(),
  state: members(states),
  line: text.nullable(),
  changedMs: code,
  session: members(reads).nullable(),
  attention: attention.nullable(),
  outcome: z.strictObject({ kind: members(ends), reason: text, code: code.transform(passThrough) }).nullable(),
  failure: failure.nullable(),
  revision: revisionText.optional(),
});
const landingState = z.enum(['runs', 'waits']);
const landingRow = z.union([
  z.strictObject({ issue: issueKey, state: landingState, changedMs: code }),
  z.strictObject({ branch: branchName, state: landingState, changedMs: code }),
  z.strictObject({ update: branchName, state: landingState, changedMs: code }),
]);
const waiter = z.strictObject({
  id: uuidText,
  issue: issueKey,
  step: z.enum(slotWorks),
  why: z.enum(['next', 'run', 'queue', 'resume']),
  at: code,
  next: z.boolean(),
});
const slotsView = z.strictObject({
  working: code,
  max: count.nullable(),
  error: text.nullable(),
  line: z.array(waiter).readonly(),
});
const daemonStatus = z.strictObject({
  schema: z.literal(1),
  daemon: daemonIdentity,
  board: z.string().regex(boardUrl),
  auto: members(autos),
  runs: z.array(runRow),
  landings: z.array(landingRow),
  coordinator: z.boolean(),
  coordinatorRevision: revisionText.nullable().optional(),
  chief: z.boolean().optional(),
  chiefStopped: z.boolean().optional(),
  chiefRevision: revisionText.nullable().optional(),
  errand: z.array(issueKey).nullable().optional(),
  slots: slotsView,
});
const statusShape = daemonStatus.extend({
  daemon: z.unknown(),
  runs: z.array(z.unknown()),
  landings: z.array(z.unknown()),
});

export type Selection = z.output<typeof selection>;
export type Authority = z.output<typeof authority>;
export type ChiefAuthority = z.output<typeof chiefAuthority>;
export type DaemonRequest = { kind: 'status' } | z.output<(typeof bodies)[keyof typeof bodies]>;
export type SessionRequest = Extract<DaemonRequest, { kind: `${'coordinator' | 'chief'}-${string}` }>;
export type LandingRecord = z.output<typeof landingRecord>;
export type DaemonAnswer = z.output<typeof daemonAnswer>;
export type CoordinatorAnswer = z.output<typeof coordinatorAnswer>;
export type ChiefStatusAnswer = z.output<typeof chiefStatusAnswer>;
export type CommentForm = z.output<typeof commentForm>;
export type ChiefCommentAnswer = z.output<typeof chiefCommentAnswer>;
export type ChiefCommentsAnswer = z.output<typeof chiefCommentsAnswer>;
export type ScreenAnswer = z.output<typeof screenAnswer>;
export type QueueAnswer = z.output<typeof queueAnswer>;
export type DaemonIdentity = z.output<typeof daemonIdentity>;
export type Attention = z.output<typeof attention>;
export type RunRow = z.output<typeof runRow>;
export type LandingRow = z.output<typeof landingRow>;
export type DaemonStatus = z.output<typeof daemonStatus>;

export const requestPaths: Readonly<Record<Exclude<DaemonRequest['kind'], 'status'>, string>> = {
  run: '/run',
  auto: '/auto',
  queue: '/queue',
  resume: '/resume',
  assist: '/assist',
  'run-accept': '/run/accept',
  retry: '/retry',
  aside: '/aside',
  halt: '/halt',
  continue: '/continue',
  fresh: '/fresh',
  stop: '/stop',
  'queue-action': '/queue/action',
  'queue-reconcile': '/queue/reconcile',
  land: '/land',
  'held-land': '/held-land',
  'held-discard': '/held-discard',
  'trunk-move': '/trunk-move',
  'coordinator-open': '/coordinator/open',
  'coordinator-read': '/coordinator/read',
  'coordinator-send': '/coordinator/send',
  'coordinator-end-assist': '/coordinator/end-assist',
  'coordinator-pass': '/coordinator/pass',
  'coordinator-deliver': '/coordinator/deliver',
  'chief-open': '/chief/open',
  'chief-end': '/chief/end',
  'chief-status': '/chief/status',
  'chief-answer': '/chief/answer',
  'chief-order': '/chief/order',
  'chief-told': '/chief/told',
  'chief-coordinator': '/chief/coordinator',
  'chief-resume': '/chief/resume',
  'chief-comment': '/chief/comment',
  'chief-comments': '/chief/comments',
};
const routes: Readonly<Record<string, 'GET' | 'POST'>> = Object.fromEntries([
  ['/status', 'GET'],
  ...Object.values(requestPaths).map((path) => [path, 'POST']),
]);
const bodyAt = new Map<string, z.ZodType<DaemonRequest>>(
  Object.entries(requestPaths).map(([kind, path]) => [path, bodies[kind as keyof typeof bodies]]),
);

export const landingOf = (rows: readonly LandingRow[], number: IssueKey): LandingRow | undefined =>
  rows.find((row) => 'issue' in row && row.issue === number);

export const isAuthority = (value: unknown): value is Authority => authority.safeParse(value).success;
export const isChiefAuthority = (value: unknown): value is ChiefAuthority => chiefAuthority.safeParse(value).success;

export function landingSubject(key: IssueKey, subject: string): boolean {
  return (
    /^[a-z]+(\([^()]+\))?!?: [^ ]/.test(subject) &&
    !/[\r\n]/.test(subject) &&
    !subject.endsWith(keyedSubject('', key).trimStart())
  );
}

export function daemonSocket(common: string): string {
  const socket = daemonSocketPath(common);
  const bytes = Buffer.byteLength(socket);
  if (bytes >= 104)
    throw new HostError(
      `daemon: the socket path ${socket} has ${bytes} bytes; a socket path needs fewer than 104`,
      exits.prerequisite,
    );
  return socket;
}

export async function daemonPaths(common: string): Promise<{
  layout: RepositoryLayout;
  identity: string;
  log: string;
  socket: string;
}> {
  const socket = daemonSocket(common);
  const layout = repositoryLayout(common);
  return { layout, identity: layout.daemonIdentity, log: layout.daemonLog, socket };
}

export function parseRequest(
  method: string,
  path: string,
  body: unknown,
): DaemonRequest | { status: 400 | 404 | 405; line: string } {
  if (!Object.hasOwn(routes, path)) return { status: 404, line: `daemon: no request at ${path.slice(0, 200)}` };
  const wanted = routes[path];
  if (method !== wanted) return { status: 405, line: `daemon: ${path} takes ${wanted}` };
  if (path === '/status') return { kind: 'status' };
  const parsed = bodyAt.get(path)?.safeParse(body);
  return parsed?.success ? parsed.data : { status: 400, line: requestUsage };
}

function checked<T>(schema: z.ZodType<T>, value: unknown, what: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new HostError(`daemon: the daemon sent an invalid ${what}`, exits.blocked);
  return parsed.data;
}

export function parseAnswer(value: unknown): DaemonAnswer {
  return checked(daemonAnswer, value, 'answer');
}

export function parseQueueAnswer(value: unknown): QueueAnswer {
  return checked(queueAnswer, value, 'answer');
}

export function parseCoordinatorAnswer(value: unknown): CoordinatorAnswer {
  return checked(coordinatorAnswer, value, 'answer');
}

export function parseChiefStatusAnswer(value: unknown): ChiefStatusAnswer {
  return checked(chiefStatusAnswer, value, 'answer');
}

export function parseCommentAnswer(value: unknown): ChiefCommentAnswer {
  return checked(chiefCommentAnswer, value, 'answer');
}

export function parseCommentsAnswer(value: unknown): ChiefCommentsAnswer {
  return checked(chiefCommentsAnswer, value, 'answer');
}

export function parseScreenAnswer(value: unknown): ScreenAnswer {
  return checked(screenAnswer, value, 'answer');
}

export function parseIdentity(value: unknown): DaemonIdentity {
  return checked(daemonIdentity, value, 'identity');
}

export function parseLandingRecord(line: string): LandingRecord | null {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return null;
  }
  const parsed = landingRecord.safeParse(value);
  return parsed.success ? parsed.data : null;
}

const boardRead = z.object({ schema: z.literal(1), board: z.string().regex(boardUrl) });

export function parseBoard(value: unknown): string {
  return checked(boardRead, value, 'status').board;
}

export function parseStatus(value: unknown): DaemonStatus {
  const top = checked(statusShape, value, 'status');
  return {
    ...top,
    daemon: parseIdentity(top.daemon),
    runs: top.runs.map((row) => checked(runRow, row, 'run')),
    landings: top.landings.map((row) => checked(landingRow, row, 'landing')),
  };
}
