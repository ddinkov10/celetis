import { type ExitCode, exits } from '../../contract/contract.ts';
import type { Engine } from '../../install/installation.ts';
import { carriedOf } from '../autostart.ts';
import { shortRevision } from '../client.ts';
import { cancelLine } from '../handover.ts';
import type { Scope } from './server.ts';
import type { Successor } from './successor.ts';

const removedLine = 'daemon: the engine version of this daemon was removed after an update; start the daemon again';

export function createPhase(frames: Scope['frames'], autoMode: Scope['autoMode']) {
  const { loops } = autoMode;
  let taking = true;
  let stopping = false;
  let code: ExitCode = exits.done;
  const claim: { successor: Successor | null } = { successor: null };
  let wake: () => void = () => {};
  const asked = new Promise<void>((done) => {
    wake = done;
  });
  const stop = (status: ExitCode, line?: string) => {
    if (stopping && claim.successor === null) {
      if (status === exits.blocked || status === exits.prerequisite) code = status;
      return;
    }
    code = status;
    if (line) frames.exit(() => console.error(line));
    if (stopping) {
      claim.successor = null;
      frames.exit(() => console.error(cancelLine));
      return;
    }
    stopping = true;
    wake();
  };
  const restart = (engine: Engine, common: string | null) => {
    if (stopping) return;
    frames.exit(() => console.log(`daemon: restarts on the engine at ${shortRevision(engine.revision)}`));
    const kept = [...loops].find(({ control }) => control.active && !control.leaving) ?? null;
    claim.successor = { engine, auto: carriedOf(kept, autoMode.due), common };
    stop(exits.done);
  };
  const fatal = () => stop(exits.blocked);
  const removed = () => stop(exits.prerequisite, removedLine);
  return {
    get taking() {
      return taking;
    },
    set taking(value: boolean) {
      taking = value;
    },
    get stopping() {
      return stopping;
    },
    get code() {
      return code;
    },
    claim,
    asked,
    stop,
    restart,
    fatal,
    removed,
  };
}

export type Phase = ReturnType<typeof createPhase>;
