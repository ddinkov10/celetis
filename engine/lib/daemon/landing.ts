import { constants } from 'node:os';
import { HostError } from '../command/errors.ts';
import { exits, signalExit } from '../contract/contract.ts';
import type { Engine } from '../install/installation.ts';
import { described, type LandingEnd } from '../landing/frame.ts';
import { lockedLanding } from '../landing/landing.ts';
import { againCommand, type LandingTarget, shownTarget, targetOf } from '../landing/target.ts';
import { installLanded } from '../source/stage.ts';
import { recordEvent } from '../state/events.ts';
import { createLockOwner } from '../state/locks.ts';
import type { Lifecycle } from './lifecycle.ts';
import type { DaemonRequest, LandingRow } from './types.ts';

// One latin1 character per written byte; `own` is false for the wait line and the suite output that streamBun forwards.
export type Sink = (stream: 'out' | 'err', text: string, own: boolean) => void;
type LandRequest = Extract<DaemonRequest, { kind: 'land' }>;
type Context = Readonly<{
  main: string;
  top: string;
  common: string;
  kept(): string;
  start: string;
  pid: number;
  lifecycle: Lifecycle;
  enter<T>(target: LandingTarget, sink: Sink, work: () => T): T;
  installed(engine: Engine): void;
  idle(): void;
}>;
export type Landings = Readonly<{
  answer(request: LandRequest, signal: AbortSignal): Response;
  rows(): LandingRow[];
  stop(): Promise<void>;
}>;
type Place = Readonly<{ target: LandingTarget; again: string }> & {
  state: LandingRow['state'];
  changedMs: number;
  abort: AbortController;
  first: PromiseWithResolvers<void>;
  reason: HostError | null;
};
type Running = { place: Place; done: Promise<void> };

const heartbeat = 5_000;
const drain = 5_000;
const encoder = new TextEncoder();
const aborted = () => new HostError('', signalExit(constants.signals.SIGTERM));
const stopped = (again: string) =>
  new HostError(`the daemon stops; start it again, then run ${again} again`, exits.blocked);
const aborts = (signal: AbortSignal) =>
  new Promise<void>((resolve) =>
    signal.aborted ? resolve() : signal.addEventListener('abort', () => resolve(), { once: true }),
  );
const abortWith = (place: Place, reason: HostError) => {
  place.reason ??= reason;
  place.abort.abort(reason);
};

export function createLandings(context: Context): Landings {
  const running = new Set<Running>();
  // The change is on the trunk when the install starts, so a client that leaves does not own it; only the stop does.
  const halt = new AbortController();
  const line: Place[] = [];
  const leave = (place: Place) => {
    line.splice(line.indexOf(place), 1);
    line[0]?.first.resolve();
  };

  return {
    answer(request, signal) {
      const ahead = line[0];
      const target = targetOf(request);
      const place: Place = {
        target,
        again: againCommand(request),
        state: ahead ? 'waits' : 'runs',
        changedMs: Date.now(),
        abort: new AbortController(),
        first: Promise.withResolvers<void>(),
        reason: null,
      };
      let stream: ReadableStreamDefaultController<Uint8Array> | null = null;
      let last = '';
      const push = (value: string) => {
        try {
          stream?.enqueue(encoder.encode(value));
        } catch {
          stream = null;
        }
      };
      const away = Promise.withResolvers<void>();
      const gone = () => {
        stream = null;
        abortWith(place, aborted());
        away.resolve();
      };
      const sink: Sink = (kind, text, own) => {
        if (own) for (const line of text.split('\n')) if (line.startsWith('land: ')) last = line;
        push(`${JSON.stringify(kind === 'out' ? { out: text } : { err: text })}\n`);
      };
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          stream = controller;
        },
        cancel: gone,
      });
      if (signal.aborted) gone();
      else signal.addEventListener('abort', gone, { once: true });
      push('\n');
      const beat = setInterval(() => push('\n'), heartbeat);
      if (!ahead) place.first.resolve();
      line.push(place);
      const site =
        'issue' in target
          ? { run: null, issue: target.issue }
          : 'branch' in target
            ? { run: null, issue: null, branch: target.branch }
            : { run: null, issue: null, update: target.update };
      if (ahead) {
        context.lifecycle.record(site, () => [
          {
            type: 'landing.waits',
            data:
              'issue' in ahead.target
                ? { ahead: ahead.target.issue }
                : 'branch' in ahead.target
                  ? { aheadBranch: ahead.target.branch }
                  : { aheadUpdate: ahead.target.update },
          },
        ]);
        context.enter(
          target,
          (kind, text) => sink(kind, text, false),
          () =>
            console.log(
              `land: ${shownTarget(target)} waits for the landing of ${shownTarget(ahead.target)} in the daemon PID ${context.pid}`,
            ),
        );
      }
      const entry: Running = { place, done: Promise.resolve() };
      const settle = async () => {
        let end: LandingEnd;
        try {
          await Promise.race([place.first.promise, aborts(place.abort.signal)]);
          const { reason } = place;
          if (reason) {
            if (reason.code === exits.blocked)
              context.enter(target, sink, () => console.error(`land: blocked: ${reason.message}`));
            end = { status: reason.code, defect: null, landed: null };
          } else {
            place.state = 'runs';
            place.changedMs = Date.now();
            context.lifecycle.record(site, () => [{ type: 'landing.started', data: {} }]);
            end = await context.enter(target, sink, () =>
              lockedLanding(request, context.main, createLockOwner(context.main, context.start), place.abort.signal),
            );
          }
        } catch (error) {
          end = { status: exits.internal, defect: { error }, landed: null };
        }
        const { landed } = end;
        if (landed) {
          const engine = await context.enter(target, sink, () =>
            installLanded({
              main: context.top,
              common: context.common,
              landed,
              kept: context.kept(),
              daemon: true,
              signal: halt.signal,
            }),
          );
          if (engine) context.installed(engine);
        }
        context.lifecycle.record(site, () => [{ type: 'landing.ended', data: { code: end.status } }]);
        leave(place);
        clearInterval(beat);
        push(`${JSON.stringify({ code: end.status })}\n`);
        if (line.length === 0) context.idle();
        if (end.status !== exits.done)
          recordEvent(
            end.defect
              ? {
                  name: 'land-defect',
                  message: described(end.defect.error),
                  issue: 'number' in request ? request.number : null,
                  code: end.status,
                  error: end.defect.error,
                }
              : {
                  name: 'land-exit',
                  message: Buffer.from(last, 'latin1').toString('utf8'),
                  issue: 'number' in request ? request.number : null,
                  code: end.status,
                },
          );
        // Open until the client leaves: a stop of the daemon then removes the socket after the client exits.
        const timer = setTimeout(away.resolve, drain);
        await away.promise;
        clearTimeout(timer);
        signal.removeEventListener('abort', gone);
        try {
          stream?.close();
        } catch {}
        running.delete(entry);
      };
      running.add(entry);
      entry.done = settle();
      return new Response(body, { status: 200, headers: { 'content-type': 'application/x-ndjson' } });
    },
    rows: () => line.map(({ target, state, changedMs }) => ({ ...target, state, changedMs })),
    async stop() {
      halt.abort();
      for (const { place } of running) abortWith(place, place.state === 'waits' ? stopped(place.again) : aborted());
      await Promise.all([...running].map(({ done }) => done));
    },
  };
}
