import { rm, writeFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import type { Host } from '../../config/core.ts';
import { hostAdapter } from '../../host/hosts.ts';
import { versionFolderGone } from '../../install/version-folder.ts';
import { terminateChild } from '../../process/identity.ts';
import { recordEvent } from '../../state/events.ts';
import type { Identity } from '../../state/locks.ts';
import { startFiles } from '../../state/state.ts';
import { exitGraceMs, inSequence, readTerminal, requestExit, waitTerminal } from '../../terminal/terminal.ts';
import type { TerminalStatus } from '../../terminal/types.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { type Decision, type Run, sameResult } from '../../workflow/workflow.ts';
import { observeSession, readSession, type SessionRecord, startupError } from '../session.ts';
import {
  heldBy,
  removeStepEnd,
  type StepEndRecord,
  type StepEndState,
  type TurnKey,
  verdictOf,
  writeStepEnd,
} from '../step-end.ts';
import type { Scope } from './io.ts';
import type { Operations } from './operation.ts';
import type { Status } from './status.ts';

const waitingReadMs = 60_000;

export const idle: Record<TerminalStatus, boolean> = {
  idle: true,
  done: true,
  error: true,
  working: false,
  blocked: false,
};

export function createWatch({ place, options, halted, tab }: Scope, status: Status, operations: Operations) {
  const { main, common, root } = place;
  const { hooks, locks } = options;
  const { mark } = status;
  const { removal, fresh, nextOf } = operations;
  let watcher: AbortController | undefined;
  let watching: Promise<void> | undefined;
  let stepEndIssue: IssueKey | undefined;
  let stepEndOwner: StepEndRecord['daemon'];
  let unremovable = false;
  const clearStepEnd = async () => {
    if (stepEndIssue === undefined || unremovable) return;
    try {
      await removeStepEnd(main, stepEndIssue);
    } catch (error) {
      console.error(`daemon: #${stepEndIssue} cannot remove step-end: ${(error as Error).message}`);
      console.error(
        `daemon: cannot revoke watcher ownership; the daemon stops. Exit the session in the tab ${tab.tab} when ready.`,
      );
      unremovable = true;
      hooks.fatal();
    }
  };
  const publish = async (host: Host, state: StepEndState, turn: TurnKey | null) => {
    try {
      await writeStepEnd(main, stepEndIssue as IssueKey, {
        daemon: stepEndOwner,
        terminal: tab.terminal,
        host,
        state,
        turn,
      });
      mark(state);
      status.shown = { ...status.shown, turn: turn?.sequence ?? null };
      return true;
    } catch (error) {
      await clearStepEnd();
      const line = `daemon: #${stepEndIssue} cannot write step-end: ${(error as Error).message}`;
      console.error(line);
      recordEvent({ name: 'step-end-write', message: line, issue: stepEndIssue });
      return false;
    }
  };
  const sessionTurn = async (
    id: string,
    host: Host,
    startedMs: number,
    abort: AbortSignal,
  ): Promise<{ turn: TurnKey; idle: boolean } | null> => {
    const view = await readTerminal(tab.terminal, { signal: abort });
    if (!view || view.host !== host || view.status === null || view.statusMs === null || view.statusMs < startedMs)
      return null;
    return { turn: { terminalId: tab.terminal, sessionId: id, sequence: view.turn }, idle: idle[view.status] };
  };
  const sameTurn = (a: TurnKey | null, b: TurnKey | null) =>
    a !== null &&
    b !== null &&
    a.terminalId === b.terminalId &&
    a.sessionId === b.sessionId &&
    a.sequence === b.sequence;
  const endAtNewResult = async (
    n: IssueKey,
    host: Host,
    id: string,
    start: Decision,
    startedMs: number,
    ended: Promise<number | null>,
    barrier: Identity,
    abort: AbortSignal,
  ) => {
    const adapter = hostAdapter(host);
    let retained: TurnKey | null = null;
    let decidedMs = 0;
    let reported: string | null = null;
    let waitFailed = false;
    while (!abort.aborted) {
      const cause = await waitTerminal(tab.terminal, 60, { signal: abort });
      if (abort.aborted) break;
      if (cause !== null && !waitFailed) {
        const line = `daemon: #${n} the step end cannot wait for the session: ${cause}; it reads the session each 5 seconds`;
        console.error(line);
        recordEvent({ name: 'step-end-wait', message: line, issue: n });
      }
      waitFailed = cause !== null;
      if (await versionFolderGone(root)) {
        await removal();
      }
      const observed = await sessionTurn(id, host, startedMs, abort);
      const turn = observed?.turn;
      if (observed && !observed.idle) {
        retained = null;
        if (!(await publish(host, 'checking', observed.turn))) return false;
      } else if (turn && sameTurn(turn, retained) && performance.now() - decidedMs < waitingReadMs) {
        // The verdict of this turn holds: only a change from outside the session can move it.
      } else if (turn) {
        if (!sameTurn(turn, retained) && !(await publish(host, 'checking', turn))) return false;
        const { next: first, line: firstLine } = await nextOf(n, await fresh(), abort);
        let changed = false;
        if (first.kind !== 'observed' && !sameResult(first, start)) {
          const { next: second } = await nextOf(n, await fresh(), abort);
          changed = second.kind !== 'observed' && sameResult(second, first);
        }
        const current = await sessionTurn(id, host, startedMs, abort);
        if (!current) {
          retained = null;
          await clearStepEnd();
        } else if (!current.idle || !sameTurn(turn, current.turn)) {
          retained = null;
          if (!(await publish(host, 'checking', current.turn))) return false;
          if (current.idle) continue;
        } else if (!abort.aborted) {
          const held = heldBy(first, reported);
          reported = held.path;
          if (held.report) {
            const line = `daemon: #${n} the step end waits: ${firstLine}`;
            console.error(line);
            recordEvent({ name: 'step-end-dirty', message: line, issue: n });
          }
          const verdict = verdictOf(first, changed);
          const requested =
            verdict === 'exiting'
              ? await inSequence(tab.terminal, async () => {
                  if (abort.aborted) return null;
                  const again = await sessionTurn(id, host, startedMs, abort);
                  if (!again?.idle || !sameTurn(turn, again.turn)) return null;
                  if (!(await publish(host, 'exiting', turn))) return false;
                  tab.exitBegun = true;
                  // hc send can return seconds after the delivery, while it waits for a turn to start.
                  const begun = performance.now();
                  if (await requestExit(tab.terminal, host, abort)) return begun;
                  if (!abort.aborted) {
                    await publish(host, 'waiting', turn);
                    const line = `daemon: #${n} cannot request ${host} exit; the session stays open. Exit it in the tab ${tab.tab} when ready.`;
                    console.error(line);
                    recordEvent({ name: 'exit-request', message: line, issue: n });
                  }
                  return false;
                })
              : null;
          if (requested === false) return false;
          if (requested !== null) {
            const mark = startFiles(tab.watchDir).terminated;
            let settled = false;
            let after: ReturnType<typeof setTimeout> | undefined;
            const report = (name: string, line: string) => {
              console.error(line);
              recordEvent({ name, message: line, issue: n });
            };
            const signalHost = async () => {
              try {
                await writeFile(mark, '');
              } catch {
                return null;
              }
              const pid = await terminateChild(barrier, abort);
              if (pid === null) await rm(mark, { force: true }).catch(() => {});
              return pid;
            };
            const escalate = async () => {
              if (settled || abort.aborted) return;
              const pid = adapter.terminatesAfterGrace ? await signalHost() : null;
              if (pid === null) {
                if (!settled && !abort.aborted)
                  report(
                    'exit-timeout',
                    `daemon: #${n} ${host} did not exit within 10 seconds; the session stays open. Exit it in the tab ${tab.tab} when ready.`,
                  );
                return;
              }
              report(
                'exit-signal',
                process.platform === 'win32'
                  ? `daemon: #${n} ${host} did not exit within 10 seconds; the daemon ended its host process (PID ${pid}).`
                  : `daemon: #${n} ${host} did not exit within 10 seconds; the daemon sent SIGTERM to its host process (PID ${pid}).`,
              );
              if (settled || abort.aborted) return;
              after = setTimeout(() => {
                if (abort.aborted) return;
                report(
                  'exit-timeout',
                  process.platform === 'win32'
                    ? `daemon: #${n} ${host} did not exit within 10 seconds after the end of its host process; the session stays open. Exit it in the tab ${tab.tab} when ready.`
                    : `daemon: #${n} ${host} did not exit within 10 seconds after SIGTERM; the session stays open. Exit it in the tab ${tab.tab} when ready.`,
                );
              }, exitGraceMs);
            };
            const timer = setTimeout(() => void escalate(), requested + exitGraceMs - performance.now());
            try {
              await Promise.race([ended, halted]);
            } finally {
              settled = true;
              clearTimeout(timer);
              clearTimeout(after);
            }
            return true;
          }
          if (verdict !== 'exiting' && !(await publish(host, verdict, turn))) return false;
          retained = verdict === 'waiting' ? turn : null;
          decidedMs = performance.now();
        }
      } else {
        retained = null;
        await clearStepEnd();
      }
      await pause(5000, undefined, { signal: abort }).catch(() => {});
    }
  };
  const endWhenDone = async (
    n: IssueKey,
    start: Run,
    record: SessionRecord,
    announced: string,
    startedMs: number,
    ended: Promise<number | null>,
    barrier: Identity,
    abort: AbortSignal,
  ) => {
    const startedAt = Math.floor(startedMs / 1000);
    const deadline = performance.now() + 60_000;
    const adapter = hostAdapter(record.host);
    let saved = false;
    let warned = false;
    while (!abort.aborted) {
      const claim = await adapter.claim(main, adapter.stepPrompt(record.step, n), announced, startedAt);
      const result = await observeSession(record, claim, startedAt, locks);
      if (result.kind === 'saved') {
        saved = true;
        break;
      }
      if (result.kind === 'refused') {
        await writeFile(startFiles(tab.watchDir).error, '');
        await startupError(n, record.host, result, tab.terminal, tab.tab);
        return;
      }
      if (!warned && performance.now() >= deadline) {
        warned = true;
        console.error(
          `daemon: #${n} ${record.host} startup: no saved turn with a verified identity after 60 seconds; monitoring continues. Check setup prompts in the tab ${tab.tab}.`,
        );
      }
      await Bun.sleep(1000);
    }
    if (!saved || abort.aborted) return false;
    const id = (await readSession(main, n, common, locks)).session_id ?? '';
    return endAtNewResult(n, record.host, id, start, startedMs, ended, barrier, abort);
  };
  const stepEndStopped = (n: IssueKey, abort: AbortSignal) => (error: unknown) => {
    const { message } = error as Error;
    if (message && !abort.aborted) {
      const line = `daemon: #${n} the step end stopped: ${message}; the session stays open. Exit it in the tab ${tab.tab} when ready.`;
      console.error(line);
      recordEvent({ name: 'step-end-stopped', message: line, issue: n });
    }
    throw error;
  };
  return {
    get watcher() {
      return watcher;
    },
    set watcher(value: AbortController | undefined) {
      watcher = value;
    },
    get watching() {
      return watching;
    },
    set watching(value: Promise<void> | undefined) {
      watching = value;
    },
    get stepEndIssue() {
      return stepEndIssue;
    },
    set stepEndIssue(value: IssueKey | undefined) {
      stepEndIssue = value;
    },
    get stepEndOwner() {
      return stepEndOwner;
    },
    set stepEndOwner(value: StepEndRecord['daemon']) {
      stepEndOwner = value;
    },
    get unremovable() {
      return unremovable;
    },
    clearStepEnd,
    publish,
    endAtNewResult,
    endWhenDone,
    stepEndStopped,
  };
}
