import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { shortRevision } from '../daemon/client.ts';
import type { Engine } from '../install/installation.ts';
import { described, type Landed } from '../landing/landing.ts';
import { unattended } from '../landing/press.ts';
import { git } from '../process/git.ts';
import { run } from '../process/process.ts';
import { isSourceCheckout } from './source.ts';
import { installTrunkCopy, moveTrunkCopy } from './trunk.ts';

export type Stage = 'landing.running' | 'restarting.handover' | 'serving';

export const nextStage = ({
  waiting,
  staged,
  own,
}: Readonly<{ waiting: number; staged: string | null; own: string }>): Stage =>
  waiting > 0 ? 'landing.running' : staged !== null && staged !== own ? 'restarting.handover' : 'serving';

export async function installLanded(
  at: Readonly<{ main: string; common: string; landed: Landed; kept: string; daemon: boolean; signal: AbortSignal }>,
): Promise<Engine | null> {
  if (!(await isSourceCheckout(at.main))) return null;
  const { trunk } = at.landed;
  const tracked = `refs/remotes/origin/${trunk}^{commit}`;
  let revision = trunk;
  try {
    revision = await git(['rev-parse', '--verify', tracked], at.main).catch(() => trunk);
    const fetched = await run('git', ['fetch', '-q', 'origin', trunk], {
      cwd: at.main,
      env: await unattended(at.main),
      signal: at.signal,
    });
    if (fetched.code !== 0)
      throw new HostError(`git fetch failed (exit ${fetched.code})\n${fetched.stderr.trimEnd()}`, exits.blocked);
    revision = await git(['rev-parse', '--verify', tracked], at.main);
    const short = shortRevision(revision);
    console.log(`land: installs the trunk copy at ${short}`);
    const engine = await installTrunkCopy({ main: at.main, common: at.common, branch: trunk, revision });
    if (!at.daemon) await moveTrunkCopy(at.common, revision);
    console.log(`land: the trunk copy at ${short} is installed`);
    return engine;
  } catch (error) {
    const tail = at.daemon ? 'the daemon keeps' : 'the trunk copy stays at';
    console.log(
      `land: warning: the trunk copy at ${shortRevision(revision)} did not install: ${described(error).trim().replaceAll('\n', ': ')}; ${tail} ${shortRevision(at.kept)}`,
    );
    return null;
  }
}
