import { type Engine, engineBranch } from '../../install/installation.ts';
import { targetTag } from '../../landing/target.ts';
import { createTrunkMove, type TrunkMove } from '../../source/move.ts';
import { runsTrunkCopy } from '../../source/source.ts';
import { nextStage } from '../../source/stage.ts';
import { installTrunkCopy } from '../../source/trunk.ts';
import { createLandings } from '../landing.ts';
import type { Phase } from './phase.ts';
import type { Scope } from './server.ts';

export async function createTrunk({ place, identity, frames, lifecycle }: Scope, { restart }: Phase) {
  const { main, top, common, root } = place;
  const { start } = identity;
  let staged: Engine | null = null;
  const landings = createLandings({
    main,
    top,
    common,
    kept: () => staged?.revision ?? identity.revision,
    start,
    pid: process.pid,
    lifecycle,
    enter: (target, sink, work) => frames.run({ tag: targetTag(target), last: null, sink }, work),
    installed: (engine) => {
      staged = engine;
    },
    idle: () => settle(),
  });
  const settle = () => {
    const stage = nextStage({
      waiting: landings.rows().length,
      staged: staged?.revision ?? null,
      own: identity.revision,
    });
    if (staged && stage === 'restarting.handover') restart(staged, common);
  };
  const trunkMove: TrunkMove | null = (await runsTrunkCopy(root, top, common))
    ? createTrunkMove({
        main: top,
        own: identity.revision,
        install: async (revision) =>
          installTrunkCopy({ main: top, common, branch: (await engineBranch(top)).name, revision }),
        staged: () => staged,
        landing: () => landings.rows().length > 0,
        stage: (engine) => {
          staged = engine;
          settle();
        },
      })
    : null;
  return { landings, trunkMove };
}

export type Trunk = Awaited<ReturnType<typeof createTrunk>>;
