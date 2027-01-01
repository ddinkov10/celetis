import { type ExitCode, exits } from '../../contract/contract.ts';
import { type Admission, autoLoop } from '../../run/engine.ts';
import { recordEvent } from '../../state/events.ts';
import { type AutoRequest, type Control, endingAfter, endLine, turnOf } from '../autostart.ts';
import { type DaemonStatus, type Selection, stopLine } from '../types.ts';
import type { Phase } from './phase.ts';
import { described, refused, type Said } from './reply.ts';
import type { Entry, Runs } from './runs.ts';
import type { Scope } from './server.ts';
import type { DaemonSessions } from './sessions.ts';

export type Loop = {
  control: Control;
  abort: AbortController;
  admitted: Promise<Admission>;
  done: Promise<void>;
  selection: Selection;
  adopts: boolean;
};

export function createAuto(
  { place, lifecycle, daemonSite, slots, runLifecycle, autoMode }: Scope,
  phase: Phase,
  { chief }: DaemonSessions,
  { hooksOf, journal, launch, verdict, accepted }: Runs,
) {
  const { loops } = autoMode;
  const autoNow = (): DaemonStatus['auto'] =>
    [...loops].some(({ control }) => control.active && !control.leaving) ? 'on' : loops.size ? 'stopping' : 'off';
  let autoWritten: DaemonStatus['auto'] = 'off';
  const noteAuto = (code: ExitCode | null) => {
    const from = autoWritten;
    const to = autoNow();
    if (to === from) return;
    autoWritten = to;
    lifecycle.record(daemonSite, () => [{ type: 'auto.status', data: { from, to, code: to === 'off' ? code : null } }]);
  };
  const takenOver = new Set<Entry>();
  const endCodeOf = ({ outcome }: Entry): ExitCode => outcome?.code ?? exits.done;
  const failedTakenOver = () => [...takenOver].map(endCodeOf).find((code) => code !== exits.done);
  const takeOver = (entry: Entry) => {
    takenOver.add(entry);
    const endOnFailure = () => {
      if (endCodeOf(entry) === exits.done) return;
      for (const { adopts, control } of loops) if (adopts) control.ending ??= 'run';
    };
    entry.handle.done.then(endOnFailure, endOnFailure);
  };
  const openLoop = (selection: Selection, adopted?: Promise<ExitCode>): Loop => {
    const control: Control = {
      active: true,
      leaving: false,
      ending: adopted && failedTakenOver() !== undefined ? 'run' : null,
    };
    const abort = new AbortController();
    const started = autoLoop(
      place,
      { selection },
      {
        hooks: hooksOf(true),
        active: () => control.active,
        signal: abort.signal,
        launch,
        ending: (why) => {
          if (!control.leaving) control.ending = endingAfter(control.ending, why);
        },
        leaving: () => {
          control.leaving = true;
          noteAuto(null);
        },
        journal,
        lifecycle: runLifecycle,
        slots,
        adopted,
      },
    );
    let exit: ExitCode = exits.internal;
    let began = false;
    void started.admitted.then(({ ok }) => {
      began = ok;
    });
    const loop: Loop = {
      control,
      abort,
      admitted: started.admitted,
      done: started.done
        .then(
          (code) => {
            exit = code;
          },
          (error: unknown) => {
            console.error(error instanceof Error ? (error.stack ?? described(error)) : described(error));
            recordEvent({ name: 'run-defect', message: described(error), error });
          },
        )
        .finally(() => {
          loops.delete(loop);
          noteAuto(exit);
          if (began && control.active && control.ending !== null) chief.autoEnded(control.ending);
        }),
      selection,
      adopts: adopted !== undefined,
    };
    loops.add(loop);
    noteAuto(null);
    return loop;
  };
  const waiting: AutoRequest[] = [];
  const loopsDone = () => Promise.all([...loops].map((each) => each.done));
  const auto = async (request: AutoRequest, adopted?: Promise<ExitCode>): Promise<Said> => {
    const { on, selection } = request;
    if (!on) {
      waiting.length = 0;
      autoMode.due = null;
      for (const { control } of loops) control.active = false;
      noteAuto(null);
      return accepted;
    }
    waiting.push(request);
    for (;;) {
      if (phase.stopping) return refused(503, stopLine, exits.prerequisite);
      const turn = turnOf(waiting, request);
      if (turn === 'replaced') return accepted;
      if (turn === 'wait') {
        await loopsDone();
        continue;
      }
      const kept = [...loops].find((each) => !each.control.leaving);
      const line = endLine(kept?.control ?? null);
      if (line !== null) {
        waiting.pop();
        console.error(line);
        return refused(409, line, exits.prerequisite);
      }
      if (kept) {
        waiting.length = 0;
        autoMode.due = null;
        kept.control.active = true;
        noteAuto(null);
        return verdict(await kept.admitted, null);
      }
      if (!loops.size) {
        waiting.length = 0;
        autoMode.due = null;
        return verdict(await openLoop(selection, adopted).admitted, null);
      }
      await loopsDone();
    }
  };
  const switchAuto = async (request: AutoRequest): Promise<Said> => {
    const said = await auto(request);
    // The chief logs its own fault, and a fault of its record never refuses auto mode.
    if (said.answer.accepted)
      await chief.apply({ type: request.on ? 'YOU_TURNED_AUTO_ON' : 'YOU_TURNED_AUTO_OFF' }).catch(() => {});
    return said;
  };
  return { autoNow, noteAuto, takenOver, failedTakenOver, takeOver, auto, switchAuto };
}

export type Auto = ReturnType<typeof createAuto>;
