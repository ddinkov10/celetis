import { HostError } from '../command/errors.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import { shortRevision } from '../daemon/client.ts';
import type { Engine } from '../install/installation.ts';
import { isCommit } from '../state/fields.ts';
import { isStrictAncestor, type TrunkCheck, trunkCheck } from './tip.ts';

export type MoveState =
  | Readonly<{ kind: 'idle' }>
  | Readonly<{ kind: 'staging' | 'waitingForLanding'; target: string }>
  | Readonly<{ kind: 'failed'; target: string; error: string }>;

export type MoveAnswer = Readonly<{ accepted: true }> | Readonly<{ accepted: false; line: string; code: ExitCode }>;

export type TrunkMove = Readonly<{
  check(signal?: AbortSignal): Promise<TrunkCheck>;
  request(target: string): Promise<MoveAnswer>;
  state(): MoveState;
}>;

const refused = (line: string, code: ExitCode = exits.prerequisite): MoveAnswer => ({ accepted: false, line, code });
const described = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function createTrunkMove(
  context: Readonly<{
    main: string;
    own: string;
    install(revision: string): Promise<Engine>;
    staged(): Engine | null;
    landing(): boolean;
    stage(engine: Engine): void;
  }>,
): TrunkMove {
  let state: MoveState = { kind: 'idle' };
  const newer = (older: string, target: string) => isStrictAncestor(context.main, older, target);

  const busy = (target: string): MoveAnswer | null => {
    if (state.kind === 'staging' || state.kind === 'waitingForLanding')
      return state.target === target
        ? { accepted: true }
        : refused(`update: an update to ${shortRevision(state.target)} runs; wait for its end`);
    if (context.landing()) return refused('update: a landing runs; the landing restarts the daemon on its own tip');
    return null;
  };

  const stageWhenNewest = async (engine: Engine) => {
    for (;;) {
      const staged = context.staged();
      if (staged === null) return context.stage(engine);
      const forward = await newer(staged.revision, engine.revision);
      if (context.staged() !== staged) continue;
      if (forward) context.stage(engine);
      return;
    }
  };

  const run = async (target: string) => {
    try {
      await stageWhenNewest(await context.install(target));
      state = { kind: 'waitingForLanding', target };
    } catch (error) {
      state = { kind: 'failed', target, error: described(error) };
    }
  };

  return {
    check(signal) {
      if (state.kind === 'failed') state = { kind: 'idle' };
      return trunkCheck(context.main, context.own, signal);
    },
    async request(target) {
      if (!isCommit(target)) return refused('update: the target is not a full commit', exits.usage);
      const early = busy(target);
      if (early) return early;
      const read = await trunkCheck(context.main, context.own);
      if (read.kind === 'unread')
        return refused(`update: the remote trunk cannot be read: ${read.reason}`, exits.blocked);
      const tip = read.kind === 'current' ? context.own : read.tip;
      if (tip !== target)
        return refused(
          `update: ${shortRevision(target)} is not the remote trunk tip ${shortRevision(tip)}; check again`,
        );
      for (;;) {
        const held = busy(target);
        if (held) return held;
        const staged = context.staged();
        let older: string | null = null;
        try {
          for (const base of staged ? [context.own, staged.revision] : [context.own])
            if (!(await newer(base, target))) {
              older = base;
              break;
            }
        } catch (error) {
          return refused(
            `update: ${described(error).split('\n')[0]}`,
            error instanceof HostError ? error.code : exits.internal,
          );
        }
        if (busy(target) !== null || context.staged() !== staged) continue;
        if (older !== null)
          return refused(`update: ${shortRevision(target)} is not newer than the daemon at ${shortRevision(older)}`);
        state = { kind: 'staging', target };
        void run(target);
        return { accepted: true };
      }
    },
    state: () => state,
  };
}
