import type { BoardHandle } from '../../../board/start.ts';
import { processState } from '../../process/identity.ts';
import type { DaemonStatus, RunRow } from '../types.ts';
import type { Auto } from './auto.ts';
import { clip } from './reply.ts';
import type { Entry } from './runs.ts';
import type { Scope } from './server.ts';
import type { DaemonSessions } from './sessions.ts';
import type { Trunk } from './trunk.ts';

export function createStatus(
  { identity, entries, slots }: Scope,
  { coordinator, chief }: DaemonSessions,
  { landings }: Trunk,
  { autoNow }: Auto,
  opened: Readonly<{ promise: Promise<BoardHandle> }>,
) {
  const row = async ({ handle, frame, outcome }: Entry): Promise<RunRow> => {
    const view = handle.view();
    return {
      id: handle.id,
      kind: handle.input.kind,
      issue: view.issue,
      numbers: view.numbers === null ? null : [...view.numbers],
      step: view.step,
      host: view.host,
      tab: view.tab,
      terminal: view.terminal,
      state: view.state,
      line: frame.last === null ? null : clip(frame.last),
      changedMs: view.changedMs,
      session: view.barrier === null ? null : await processState(view.barrier.pid, view.barrier.start),
      attention: coordinator.attention(handle.id),
      outcome,
      failure: view.failure && { ...view.failure, detail: clip(view.failure.detail) },
      revision: view.revision ?? undefined,
    };
  };
  const status = async (): Promise<DaemonStatus> => {
    const coordinatorRevision = coordinator.startRevision();
    return {
      schema: 1,
      daemon: identity,
      board: (await opened.promise).url,
      auto: autoNow(),
      runs: await Promise.all([...entries.values()].map(row)),
      landings: landings.rows(),
      coordinator: coordinator.live(),
      coordinatorRevision,
      chief: chief.live(),
      chiefStopped: chief.stopped(),
      chiefRevision: chief.startRevision(),
      errand: chief.errand(),
      slots: await slots.fresh(),
    };
  };
  return { status };
}
