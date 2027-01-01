import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, rmSync } from 'node:fs';
import { realpath, rm } from 'node:fs/promises';
import { constants } from 'node:os';
import { join, resolve } from 'node:path';
import { celetisAdapter } from '../../../board/adapter.ts';
import { type BoardHandle, startBoard } from '../../../board/start.ts';
import { HostError } from '../../command/errors.ts';
import { type CheckoutIdentity, createOperation, locateCheckouts } from '../../command/operation.ts';
import { readAsDaemon } from '../../config/config.ts';
import { type ExitCode, exits, signalExit } from '../../contract/contract.ts';
import { enginePaths } from '../../install/installation.ts';
import { versionFolderGone } from '../../install/version-folder.ts';
import { processStart } from '../../process/identity.ts';
import { holdFolder, makePrivateFolder, privateFolderProblem } from '../../process/windows.ts';
import { engineRevision } from '../../release/release.ts';
import type { Place } from '../../run/engine.ts';
import { installRecorder } from '../../state/events.ts';
import { createLockOwner } from '../../state/locks.ts';
import { daemonSockets, ensureFolder, privateState, writeAtomic } from '../../state/state.ts';
import { readTerminal } from '../../terminal/terminal.ts';
import { type AutoRequest, autoAtStart } from '../autostart.ts';
import { socketFolderRefusal } from '../client.ts';
import { beginHandover, cancelHandover, cancelLine, claimHandover, endHandover } from '../handover.ts';
import { createLifecycle, type Lifecycle, type LifecycleData } from '../lifecycle.ts';
import { createSlots, type Slots } from '../slots.ts';
import { type DaemonIdentity, daemonPaths } from '../types.ts';
import { createAuto, type Loop } from './auto.ts';
import { type Frame, routeOutput } from './output.ts';
import { createPhase } from './phase.ts';
import { createPresses } from './presses.ts';
import { createQueue } from './queue.ts';
import { clip, codeOf, crashed, described, printable } from './reply.ts';
import { createRequests } from './requests.ts';
import { createRuns, type Entry } from './runs.ts';
import { createSessions } from './sessions.ts';
import { createStatus } from './status.ts';
import { type Handover, handoverOf, outlived, type Spawn, startSuccessor } from './successor.ts';
import { takeOverRuns } from './takeover.ts';
import { createTrunk } from './trunk.ts';

export type Scope = Readonly<{
  checkout: CheckoutIdentity;
  place: Place;
  identity: DaemonIdentity;
  frames: AsyncLocalStorage<Frame>;
  lifecycle: Lifecycle;
  daemonSite: { run: null; issue: null };
  entries: Map<string, Entry>;
  autoMode: { loops: Set<Loop>; due: AutoRequest | null };
  slots: Slots;
  runLifecycle: Lifecycle;
}>;

const root = resolve(import.meta.dir, '../../../..');

async function inVersionFolder(revision: string): Promise<boolean> {
  try {
    return (await realpath(root)) === (await realpath(join(enginePaths().versions, revision)));
  } catch {
    return false;
  }
}

export async function runDaemon(argv: readonly string[]): Promise<ExitCode> {
  installRecorder('daemon');
  readAsDaemon();
  const frames = new AsyncLocalStorage<Frame>();
  routeOutput(frames);
  const handover = handoverOf(argv);
  if (handover === null) {
    console.error('daemon: invalid internal request');
    return exits.usage;
  }
  try {
    if (handover.after && !(await outlived(handover.after))) return exits.prerequisite;
    const { code, successor } = await serve(frames, handover);
    return successor ? await startSuccessor(successor) : code;
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

async function serve(
  frames: AsyncLocalStorage<Frame>,
  handover: Handover,
): Promise<{ code: ExitCode; successor: Spawn | null }> {
  const checkout = await locateCheckouts(process.cwd());
  if (checkout.main === null || checkout.common === null)
    throw new HostError('celetis: need a Git checkout', exits.usage);
  const { main, common } = checkout;
  const top = checkout.mainTop as string;
  const paths = await daemonPaths(common);
  const { layout } = paths;
  const place: Place = { main, top, common, state: layout, root };
  ensureFolder(layout.root);
  for (const folder of [layout.daemon, layout.runs, privateState, daemonSockets]) ensureFolder(folder);
  if (process.platform === 'win32') {
    // Held until the process exits: a handle without FILE_SHARE_DELETE stops a rename of the folder.
    const refusal = socketFolderRefusal(
      holdFolder(daemonSockets.path) ??
        makePrivateFolder(daemonSockets.path) ??
        privateFolderProblem(daemonSockets.path),
    );
    if (refusal) throw refusal;
  }
  const start = await processStart(process.pid);
  if (!start)
    throw new HostError(
      'daemon: cannot read the process start of the daemon; allow process access and start the daemon again',
      exits.blocked,
    );
  const identity: DaemonIdentity = {
    schema: 1,
    pid: process.pid,
    start,
    revision: await engineRevision(root),
    main,
    common,
    socket: paths.socket,
  };
  if (handover.after && existsSync(layout.daemonSuccessor) && !(await claimHandover(layout))) {
    await cancelHandover(layout, common);
    console.error(cancelLine);
    return { code: exits.done, successor: null };
  }
  const owner = createLockOwner(main, start);
  const holder = await owner.take('daemon');
  if (holder !== null) {
    console.error(`daemon: another daemon of this repository has PID ${holder}; this one stops`);
    return { code: exits.prerequisite, successor: null };
  }
  const lifecycle = createLifecycle(layout.lifecycleLog, { pid: process.pid, revision: identity.revision }, (line) =>
    frames.exit(() => console.error(line)),
  );
  const daemonSite = { run: null, issue: null };
  lifecycle.record(daemonSite, () => [{ type: 'daemon.started', data: { successor: handover.after !== null } }]);

  const entries = new Map<string, Entry>();
  const loops = new Set<Loop>();
  const autoMode: Scope['autoMode'] = { loops, due: null };
  const phase = createPhase(frames, autoMode);
  const { claim, asked, stop, restart, removed } = phase;
  const slots = createSlots({
    main,
    runs: () =>
      [...entries.values()].map(({ handle }) => {
        const view = handle.view();
        return { id: handle.id, hold: view.hold, state: view.state };
      }),
    read: (terminal, signal) => readTerminal(terminal, { signal }),
    now: Date.now,
    closed: () => phase.taking,
  });
  const runLifecycle: Lifecycle = {
    record(at, notes) {
      lifecycle.record(at, notes);
      slots.nudge();
      queue.moved();
    },
  };
  const opened = Promise.withResolvers<BoardHandle>();
  const scope: Scope = {
    checkout,
    place,
    identity,
    frames,
    lifecycle,
    daemonSite,
    entries,
    autoMode,
    slots,
    runLifecycle,
  };
  const sessions = createSessions(
    scope,
    () => autoPart.autoNow(),
    (request) => autoPart.auto(request),
  );
  const { desk, coordinator, chief, messageRouter } = sessions;
  const trunk = await createTrunk(scope, phase);
  const { landings, trunkMove } = trunk;
  const runs = createRuns(scope, phase, sessions);
  const autoPart = createAuto(scope, phase, sessions, runs);
  const { noteAuto, takenOver, failedTakenOver, auto } = autoPart;
  const { status } = createStatus(scope, sessions, trunk, autoPart, opened);
  const queuePart = createQueue(scope, phase, runs);
  const { queue } = queuePart;
  const presses = createPresses(scope, phase, trunk, runs);
  const { respond, answering, dispatcher } = createRequests(scope, phase, {
    sessions,
    trunk,
    runs,
    auto: autoPart,
    queue: queuePart,
    presses,
    status,
  });

  let board: BoardHandle | undefined;
  const handlers = new Map<NodeJS.Signals, () => void>();
  let closing: LifecycleData['daemon.ended'] = { code: exits.internal, restart: false };
  try {
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
      const handler = () => stop(signalExit(constants.signals[signal]));
      handlers.set(signal, handler);
      process.on(signal, handler);
    }
    const { mainConfig } = await createOperation(checkout, {}, 'main');
    const port = mainConfig?.board?.port ?? 4403;
    autoMode.due = autoAtStart(handover.auto);
    const env = { ...process.env };
    // PORT is the port of the board only, so runs and landings never get it.
    delete process.env.PORT;
    // The record is read before the board opens, so no read of the board sees a live session with no record.
    await chief.adopt(handover.after === null);
    await coordinator.adopt();
    await desk.adopt();
    board = await startBoard(main, top, port, await celetisAdapter(main, dispatcher), {
      env,
      revision: identity.revision,
      handover: handover.after !== null,
      versioned: await inVersionFolder(identity.revision),
      trunk: trunkMove,
      successor: () => claim.successor?.engine.revision ?? null,
      restarting: () => phase.stopping,
      restart: (engine) => restart(engine, null),
    });
    opened.resolve(board);
    await takeOverRuns(scope, runs, autoPart, queuePart);
    await queue.work(true);
    coordinator.watch();
    chief.watch();
    desk.watch();
    messageRouter.watch();
    phase.taking = false;
    slots.nudge();
    rmSync(paths.socket, { force: true });
    const server = Bun.serve({ unix: paths.socket, fetch: respond, error: crashed });
    await writeAtomic(paths.identity, `${JSON.stringify(identity)}\n`);
    console.log(`daemon: PID ${process.pid} serves ${paths.socket}`);
    if (handover.after) await endHandover(layout);
    const poll = setInterval(() => {
      void versionFolderGone(root).then((missing) => {
        if (missing) removed();
      });
    }, 5000);
    if (handover.auto && 'refused' in handover.auto)
      console.error(
        `daemon: this engine refuses the carried auto mode ${clip(printable(handover.auto.refused))}; auto mode stays off`,
      );
    if (autoMode.due) {
      const endCode = Promise.all([...takenOver].map(({ settled }) => settled)).then(
        () => failedTakenOver() ?? exits.done,
      );
      const said = await auto(autoMode.due, endCode);
      autoMode.due = null;
      // The loop prints the line of its own refusal; only the stop refusal is not in the log yet.
      if (said.status === 503 && !said.answer.accepted) console.error(said.answer.line);
    }
    await asked;
    if (claim.successor)
      await beginHandover(layout, start, claim.successor.common).catch((error) =>
        console.error(`daemon: cannot record the restart: ${described(error)}`),
      );
    await Promise.all([coordinator.close(), chief.close(), desk.close()]);
    await messageRouter.close();
    clearInterval(poll);
    for (const { handle } of entries.values()) handle.detach();
    for (const loop of loops) {
      loop.control.active = false;
      loop.abort.abort();
    }
    noteAuto(null);
    const landed = landings.stop();
    const settle = async () => {
      let waited = -1;
      while (waited < entries.size || loops.size) {
        waited = entries.size;
        await Promise.all([
          ...[...entries.values()].map((each) => each.settled),
          ...[...loops].map((each) => each.done),
        ]);
      }
    };
    await settle();
    await Promise.race([Promise.all(answering), Bun.sleep(5000)]);
    await settle();
    await landed;
    await board.close();
    const closed = await Promise.race([server.stop().then(() => true), Bun.sleep(5000).then(() => false)]);
    if (!closed) await server.stop(true);
    await rm(paths.identity, { force: true });
    const { successor } = claim;
    if (!successor) await endHandover(layout);
    closing = { code: phase.code, restart: successor !== null };
    return { code: phase.code, successor: successor && { ...successor, port: board.port, start, main, layout } };
  } catch (error) {
    closing = { code: codeOf(error), restart: false };
    throw error;
  } finally {
    for (const [signal, handler] of handlers) process.off(signal, handler);
    await board?.close();
    lifecycle.record(daemonSite, () => [{ type: 'daemon.ended', data: closing }]);
    await owner.releaseAll();
  }
}
