import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import {
  type Admission,
  createRun,
  type RunEnd,
  type RunHandle,
  type RunHooks,
  type RunInput,
  requireSetup,
} from '../../run/engine.ts';
import { type RunRecord, removeRunRecord, writeRunRecord } from '../../run/record.ts';
import { recordEvent } from '../../state/events.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { slotWorks } from '../../workflow/workflow.ts';
import { type RunRow, stopLine } from '../types.ts';
import type { Frame } from './output.ts';
import type { Phase } from './phase.ts';
import { clip, described, refused, type Said, send } from './reply.ts';
import type { Scope } from './server.ts';
import type { DaemonSessions } from './sessions.ts';

type Answer = 'none' | 'pending' | 'sent' | 'refused';

export type Entry = {
  handle: RunHandle;
  frame: Frame;
  outcome: RunRow['outcome'];
  settled: Promise<void>;
  answer: Answer;
};

export function createRuns(
  { place, frames, entries, slots, runLifecycle, autoMode }: Scope,
  phase: Phase,
  { desk, chief }: DaemonSessions,
) {
  const { main, state: layout } = place;
  const { removed, fatal } = phase;
  const { loops } = autoMode;
  const hooksOf = (gh: boolean): RunHooks => ({
    ready: () => requireSetup(gh, main),
    removed,
    fatal,
    chief: chief.wanted,
  });
  const tellDesk = ({ handle }: Entry) => {
    const { issue } = handle.view();
    if (issue !== null) desk.ended(issue, handle.id);
  };
  const ended = (entry: Entry, end: RunEnd) => {
    if (end.kind === 'detached') return;
    entry.outcome = { kind: end.kind, reason: clip(end.reason), code: end.code };
    tellDesk(entry);
    if (end.code !== exits.done)
      recordEvent({
        name: 'run-exit',
        message: entry.frame.last ?? end.reason,
        issue: entry.handle.view().issue,
        code: end.code,
      });
    const { input } = entry.handle;
    const counts =
      autoMode.due !== null || [...loops].some(({ control }) => control.active && control.ending !== 'error');
    if (input.kind !== 'auto' || end.code === exits.done || !counts) return;
    const { step } = entry.handle.view();
    void chief
      .apply({
        type: 'RUN_FAILED',
        failure: {
          issue: input.number,
          step: slotWorks.find((work) => work === step) ?? null,
          cause: end.failure?.cause ?? null,
          error: end.failure?.error ?? null,
          detail: end.failure?.detail ?? clip(end.reason),
          at: Date.now(),
        },
      })
      .catch(() => {});
  };
  const failed = (entry: Entry, error: unknown) => {
    const message = described(error);
    frames.run(entry.frame, () => console.error(error instanceof Error ? (error.stack ?? message) : message));
    entry.outcome = { kind: 'stopped', reason: clip(message), code: exits.internal };
    tellDesk(entry);
    recordEvent({ name: 'run-defect', message, issue: entry.handle.view().issue, error });
  };
  const journal = (record: RunRecord) =>
    writeRunRecord(layout.runs.path, record).catch((error: unknown) => {
      throw new HostError(
        `daemon: cannot write the run record ${layout.runRecord(record.id)}: ${described(error)}`,
        exits.blocked,
      );
    });
  const forget = async (entry: Entry, end: RunEnd | null) => {
    if (end?.kind === 'detached' && (entry.answer === 'none' || entry.answer === 'sent')) return;
    await removeRunRecord(layout.runs.path, entry.handle.id).catch((error: unknown) =>
      frames.run(entry.frame, () => console.error(`daemon: cannot remove the run record: ${described(error)}`)),
    );
  };
  const launch = <T extends Readonly<{ handle: RunHandle }>>(start: () => T, answer: Answer = 'none'): T => {
    const frame: Frame = { tag: '', last: null, sink: null };
    const run = frames.run(frame, start);
    const { handle } = run;
    frame.tag = handle.id.slice(0, 8);
    const entry: Entry = { handle, frame, outcome: null, settled: Promise.resolve(), answer };
    entry.settled = handle.done.then(
      async (end) => {
        slots.leave(handle.id);
        ended(entry, end);
        await forget(entry, end);
      },
      async (error: unknown) => {
        slots.leave(handle.id);
        failed(entry, error);
        await forget(entry, null);
      },
    );
    entries.set(handle.id, entry);
    if (phase.stopping) handle.detach();
    return run;
  };
  const begin = (input: RunInput, gh: boolean) =>
    launch(
      () => ({ handle: createRun(place, input, { hooks: hooksOf(gh), journal, lifecycle: runLifecycle, slots }) }),
      'pending',
    ).handle;
  const liveEntry = (number: IssueKey) =>
    [...entries.values()].find(({ handle }) => {
      const view = handle.view();
      return view.issue === number && view.state !== 'ending' && view.state !== 'finished';
    });
  const verdict = (admission: Admission, run: string | null): Said => {
    if (phase.stopping) return refused(503, stopLine, exits.prerequisite);
    if (admission.ok) {
      const { waits } = admission;
      if (waits === undefined) return { status: 200, answer: { accepted: true, run } };
      return {
        status: 200,
        answer: { accepted: true, run, waits: `waits for a free slot (${waits.working} of ${waits.max ?? '?'} work)` },
      };
    }
    return refused(409, admission.line, admission.code);
  };
  const runVerdict = async (handle: RunHandle): Promise<Said> => {
    const said = verdict(await handle.admitted, handle.id);
    const entry = entries.get(handle.id);
    if (entry) entry.answer = said.status === 200 ? 'sent' : 'refused';
    return said;
  };
  const answerRun = async (handle: RunHandle) => send(await runVerdict(handle));
  const accepted: Said = { status: 200, answer: { accepted: true, run: null } };
  return { hooksOf, journal, launch, begin, liveEntry, verdict, answerRun, accepted };
}

export type Runs = ReturnType<typeof createRuns>;
