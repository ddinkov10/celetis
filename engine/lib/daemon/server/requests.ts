import type { BoardDaemon } from '../../../board/adapter.ts';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { pressDiscard, pressLand } from '../../landing/press.ts';
import { shownTarget, targetOf, targetTag } from '../../landing/target.ts';
import { daemonState, type ProcessState } from '../../process/identity.ts';
import { sameStart } from '../../process/start.ts';
import { admitQueue, reconcileQueue } from '../../queue/actions.ts';
import { setAside } from '../../queue/set-aside.ts';
import type { RunInput, RunState, RunView } from '../../run/engine.ts';
import { type QuotaRecovery, retryOwner, retryQuota } from '../../run/quota-recovery.ts';
import { createLockOwner, issueLock } from '../../state/locks.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { cancelLine } from '../handover.ts';
import {
  type CoordinatorAnswer,
  codexStopLine,
  type DaemonAnswer,
  type DaemonRequest,
  type DaemonStatus,
  landingOf,
  parseRequest,
  requestPaths,
  requestUsage,
  stopLine,
} from '../types.ts';
import type { Auto } from './auto.ts';
import type { Phase } from './phase.ts';
import type { Presses } from './presses.ts';
import type { DaemonQueue } from './queue.ts';
import { crashed, refusal, refused409, reply, send, sessionReply } from './reply.ts';
import type { Runs } from './runs.ts';
import type { Scope } from './server.ts';
import type { DaemonSessions } from './sessions.ts';
import type { Trunk } from './trunk.ts';

const takeoverLine = 'daemon: the daemon takes over its runs; send the request again after its start';

const boardRequests: ReadonlySet<DaemonRequest['kind']> = new Set([
  'run',
  'resume',
  'assist',
  'run-accept',
  'retry',
  'aside',
  'halt',
  'continue',
  'fresh',
  'queue-action',
  'queue-reconcile',
  'held-land',
  'held-discard',
  'trunk-move',
]);

const bodyLimit = 16 * 1024;

const stoppable: ReadonlySet<RunState> = new Set(['running', 'waiting', 'checking', 'stopping', 'slot-wait']);

function stopRefusal(
  number: IssueKey,
  view: RunView | null,
  kind: RunInput['kind'] | null,
  landing: boolean,
  terminal: string,
): string | null {
  if (view === null || kind === null)
    return `#${number} has no live run of the daemon; close its tab, then use Set aside`;
  if (landing) return `a landing of #${number} runs. Wait for the landing to end, then stop again.`;
  if (view.state !== 'slot-wait' && view.terminal !== terminal)
    return `the card of #${number} is stale: its run has another session now; read the board again`;
  if (!stoppable.has(view.state)) return `#${number} has no session that runs now`;
  if (view.host === 'codex') return codexStopLine;
  return null;
}

function landingStopRefusal(number: IssueKey, views: readonly Pick<RunView, 'issue' | 'state'>[]): string | null {
  return views.some((view) => view.issue === number && view.state === 'stopping')
    ? `#${number} is stopping; the landing does not start`
    : null;
}

async function bodyText(request: Request): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > bodyLimit) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body)
    for await (const chunk of request.body) {
      size += chunk.byteLength;
      if (size > bodyLimit) return null;
      chunks.push(chunk);
    }
  return Buffer.concat(chunks).toString('utf8');
}

type Parts = Readonly<{
  sessions: DaemonSessions;
  trunk: Trunk;
  runs: Runs;
  auto: Auto;
  queue: DaemonQueue;
  presses: Presses;
  status: () => Promise<DaemonStatus>;
}>;

export function createRequests({ place, identity, entries }: Scope, phase: Phase, parts: Parts) {
  const { main, common } = place;
  const { start } = identity;
  const { stop, claim } = phase;
  const { status } = parts;
  const { coordinator, chief } = parts.sessions;
  const { landings, trunkMove } = parts.trunk;
  const { begin, liveEntry, answerRun } = parts.runs;
  const { switchAuto } = parts.auto;
  const { wakeQueue, changeQueue } = parts.queue;
  const { pressOnce, releaseIssue, resumeRun, freshRun, acceptRun, press } = parts.presses;
  const respond = async (request: Request): Promise<Response> => {
    if (phase.stopping && claim.successor === null) return refusal(503, stopLine, exits.prerequisite);
    let body: unknown = null;
    if (request.method === 'POST') {
      const text = await bodyText(request);
      if (text === null) return refusal(413, `daemon: a request body has at most ${bodyLimit} bytes`, exits.usage);
      try {
        body = JSON.parse(text);
      } catch {
        return refusal(400, requestUsage, exits.usage);
      }
    }
    const parsed = parseRequest(request.method, new URL(request.url).pathname, body);
    if ('status' in parsed) return refusal(parsed.status, parsed.line, exits.usage);
    if (phase.stopping && (parsed.kind !== 'stop' || claim.successor === null))
      return refusal(503, stopLine, exits.prerequisite);
    if (phase.taking && boardRequests.has(parsed.kind)) return refusal(503, takeoverLine, exits.prerequisite);
    switch (parsed.kind) {
      case 'status':
        return reply(200, await status());
      case 'stop':
        if (phase.stopping) {
          stop(exits.done);
          return refusal(200, cancelLine, exits.done);
        }
        stop(exits.done);
        return reply(200, { accepted: true, run: null });
      case 'auto':
        return send(await switchAuto(parsed));
      case 'queue':
        return send(await wakeQueue(parsed));
      case 'queue-action': {
        const { action, selection } = parsed;
        return changeQueue(action.kind === 'add' ? 'add' : 'act', selection, (operation) =>
          admitQueue(operation, action),
        );
      }
      case 'queue-reconcile':
        return changeQueue('read', {}, (operation) => reconcileQueue(operation));
      case 'land': {
        if (!('number' in parsed)) {
          const target = targetOf(parsed);
          return landings.rows().some((row) => targetTag(row) === targetTag(target))
            ? refusal(
                409,
                `daemon: the landing of ${shownTarget(target)} runs or waits; wait for its end`,
                exits.prerequisite,
              )
            : landings.answer(parsed, request.signal);
        }
        const line = landingStopRefusal(
          parsed.number,
          [...entries.values()].map(({ handle }) => handle.view()),
        );
        if (line !== null) return refusal(409, `daemon: ${line}`, exits.prerequisite);
        return landings.answer(parsed, request.signal);
      }
      case 'held-land':
        return press(parsed.number, (io) => pressLand(parsed, io));
      case 'held-discard':
        return press(parsed.number, (io) => pressDiscard(parsed.number, io));
      case 'trunk-move': {
        if (trunkMove === null)
          return refusal(409, 'daemon: this daemon runs no trunk copy of a Celetis source', exits.prerequisite);
        const answer = await trunkMove.request(parsed.target);
        return answer.accepted ? reply(200, { accepted: true, run: null }) : refusal(409, answer.line, answer.code);
      }
      case 'coordinator-open': {
        const { status, answer } = await coordinator.open(parsed.selection);
        return reply(status, answer);
      }
      case 'coordinator-read': {
        const { status, answer } = await coordinator.read(parsed.number);
        return reply(status, answer);
      }
      case 'coordinator-send':
        return sessionReply(() => coordinator.send(parsed));
      case 'coordinator-deliver':
        return sessionReply(() => coordinator.deliver(parsed));
      case 'coordinator-pass':
        return sessionReply(() => coordinator.pass(parsed));
      case 'coordinator-end-assist': {
        const { status, answer } = await coordinator.end(parsed);
        return reply(status, answer);
      }
      case 'chief-open':
        return sessionReply(() => (parsed.auto ? chief.leave(parsed.selection) : chief.open(parsed.selection, 'user')));
      case 'chief-end':
        return sessionReply(() => chief.end(parsed));
      case 'chief-status':
        return sessionReply(() => chief.status());
      case 'chief-answer':
        return sessionReply(() => chief.answer(parsed));
      case 'chief-order':
        return sessionReply(() => chief.order(parsed));
      case 'chief-told':
        return sessionReply(() => chief.told(parsed));
      case 'chief-coordinator':
        return sessionReply(() => chief.openCoordinator(parsed));
      case 'chief-resume':
        return sessionReply(() => chief.resume(parsed));
      case 'chief-comment':
        return sessionReply(() => chief.comment(parsed));
      case 'chief-comments':
        return sessionReply(() => chief.comments(parsed));
      case 'run': {
        const { number, selection, effort, model } = parsed;
        return answerRun(begin({ kind: 'number', number: number, selection, effort, model }, true));
      }
      case 'resume':
        return answerRun(begin({ kind: 'resume', number: parsed.number, selection: parsed.selection }, false));
      case 'assist':
        return answerRun(begin({ kind: 'assist', number: parsed.number, selection: parsed.selection }, true));
      case 'run-accept':
        return acceptRun(parsed.number, parsed.selection);
      case 'aside': {
        const { number } = parsed;
        const asideOwner = createLockOwner(main, start);
        const holder = await asideOwner.take(issueLock(number));
        try {
          if (
            holder !== null ||
            [...entries.values()].some(({ handle }) => {
              const view = handle.view();
              return view.issue === number && view.state !== 'finished';
            })
          )
            return refusal(409, `daemon: #${number} runs now; use Stop`, exits.prerequisite);
          await setAside(common, number);
        } finally {
          await releaseIssue(asideOwner, number);
        }
        return reply(200, { accepted: true, run: null });
      }
      case 'halt': {
        const { number, terminal } = parsed;
        const entry = liveEntry(number);
        const line = stopRefusal(
          number,
          entry?.handle.view() ?? null,
          entry?.handle.input.kind ?? null,
          landingOf(landings.rows(), number) !== undefined,
          terminal,
        );
        if (line !== null) return refusal(409, `daemon: ${line}`, exits.prerequisite);
        try {
          await entry?.handle.halt(terminal);
        } catch (error) {
          return refused409(error);
        }
        return reply(200, { accepted: true, run: null });
      }
      case 'continue':
        return pressOnce(parsed.number, () => resumeRun(parsed.number, parsed.terminal));
      case 'fresh':
        return pressOnce(parsed.number, () => freshRun(parsed.number, parsed.terminal));
      case 'retry': {
        const { number, waitId } = parsed;
        const waiting = async (record: QuotaRecovery): Promise<ProcessState> => {
          if (record.daemon.pid !== identity.pid || !sameStart(record.daemon.start, identity.start))
            return daemonState(record.daemon);
          return retryOwner(
            number,
            [...entries.values()].map(({ handle }) => handle.view()),
          );
        };
        try {
          await retryQuota(main, number, waitId, waiting);
        } catch (error) {
          if (!(error instanceof HostError)) throw error;
          return refusal(409, error.message, error.code);
        }
        return reply(200, { accepted: true, run: null });
      }
    }
  };
  const answering = new Set<Promise<Response>>();
  const answered = async (answer: Promise<Response>) => {
    answering.add(answer);
    try {
      return await (await answer).json();
    } finally {
      answering.delete(answer);
    }
  };
  const inProcess = async (work: () => Promise<{ status: number; answer: DaemonAnswer | CoordinatorAnswer }>) => {
    if (phase.stopping) return refusal(503, stopLine, exits.prerequisite);
    if (phase.taking) return refusal(503, takeoverLine, exits.prerequisite);
    const { status, answer } = await work();
    return reply(status, answer);
  };
  const dispatcher: BoardDaemon = {
    send: ({ kind, ...fields }) => {
      const request = new Request(`http://daemon${requestPaths[kind]}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(fields),
      });
      return answered(respond(request).catch(crashed));
    },
    status,
    coordinator: {
      facts: () => coordinator.facts(),
      open: () => answered(inProcess(() => coordinator.open({}, true)).catch(crashed)),
      act: (request) => answered(inProcess(() => coordinator.act(request)).catch(crashed)),
    },
  };
  return { respond, answering, dispatcher };
}
