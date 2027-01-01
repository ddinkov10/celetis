import { existsSync } from 'node:fs';
import { type ExitCode, exits } from '../../contract/contract.ts';
import type { Engine } from '../../install/installation.ts';
import { processState } from '../../process/identity.ts';
import { childEnv } from '../../process/process.ts';
import { moveTrunkCopy } from '../../source/trunk.ts';
import type { Identity } from '../../state/locks.ts';
import type { RepositoryLayout } from '../../state/state.ts';
import type { Carried, CarriedAuto } from '../autostart.ts';
import { shortRevision } from '../client.ts';
import { cancelLine, endHandover, nameSuccessor } from '../handover.ts';
import { daemonArgv, startDetached } from '../start.ts';
import { parseRequest } from '../types.ts';
import { described } from './reply.ts';

export type Successor = Readonly<{ engine: Engine; auto: CarriedAuto | null; common: string | null }>;

export type Spawn = Successor & Readonly<{ port: number; start: string; main: string; layout: RepositoryLayout }>;

export type Handover = Readonly<{ after: Identity | null; auto: Carried | null }>;

export function handoverOf(argv: readonly string[]): Handover | null {
  if (!argv.length) return { after: null, auto: null };
  const [flag, pid, start, option, value, ...rest] = argv;
  if (
    flag !== '--after' ||
    !/^[1-9][0-9]*$/.test(pid ?? '') ||
    !Number.isSafeInteger(Number(pid)) ||
    !start ||
    rest.length
  )
    return null;
  const after = { pid: Number(pid), start };
  if (option === undefined) return { after, auto: null };
  if (option !== '--auto' || value === undefined) return null;
  return { after, auto: carriedAuto(value) };
}

function carriedAuto(value: string): Carried {
  let carried: unknown = null;
  try {
    carried = JSON.parse(value);
  } catch {}
  if (carried !== null && typeof carried === 'object' && !Array.isArray(carried)) {
    const request = parseRequest('POST', '/auto', { on: true, ...carried });
    if (!('status' in request) && request.kind === 'auto' && request.on) return request;
  }
  return { refused: value };
}

export async function outlived({ pid, start }: Identity): Promise<boolean> {
  const deadline = Date.now() + 60_000;
  while ((await processState(pid, start)) !== 'gone') {
    if (Date.now() >= deadline) {
      console.error(`daemon: the daemon PID ${pid} did not exit within 60 seconds; this successor stops`);
      return false;
    }
    await Bun.sleep(250);
  }
  return true;
}

export async function startSuccessor({ engine, auto, common, port, start, main, layout }: Spawn): Promise<ExitCode> {
  const end = async (line: string, code: ExitCode) => {
    console.error(line);
    await endHandover(layout);
    return code;
  };
  if (existsSync(layout.successorClaim)) return end(cancelLine, exits.done);
  const env = childEnv({ ...process.env, PORT: String(port) });
  delete env.HC_SCOPE;
  const [file, ...args] = daemonArgv(engine.root, [
    '--daemon',
    '--after',
    String(process.pid),
    start,
    ...(auto ? ['--auto', JSON.stringify(auto)] : []),
  ]);
  if (common)
    try {
      await moveTrunkCopy(common, engine.revision);
    } catch (error) {
      return end(
        `daemon: cannot move the trunk copy to ${shortRevision(engine.revision)}: ${described(error)}; run celetis daemon start`,
        exits.blocked,
      );
    }
  let pid: number;
  try {
    ({ pid } = await startDetached(file, args, { cwd: main, env, log: layout.daemonLog }));
  } catch (error) {
    return end(`daemon: cannot start the successor: ${described(error)}; run celetis daemon start`, exits.blocked);
  }
  try {
    await nameSuccessor(layout, pid);
    return exits.done;
  } catch (error) {
    return end(`daemon: cannot record the successor: ${described(error)}`, exits.blocked);
  }
}
