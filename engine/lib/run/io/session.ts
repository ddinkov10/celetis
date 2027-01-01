import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { constants } from 'node:os';
import { HostError } from '../../command/errors.ts';
import type { Host } from '../../config/core.ts';
import { exits, signalExit } from '../../contract/contract.ts';
import { daemonArgv } from '../../daemon/start.ts';
import { hostAdapter, writeSessionEnv } from '../../host/hosts.ts';
import type { SessionInput } from '../../host/types.ts';
import { daemonScript, processScript, processState, signalable } from '../../process/identity.ts';
import { engineTabEnv } from '../../process/process.ts';
import { engineRevision } from '../../release/release.ts';
import type { Identity } from '../../state/locks.ts';
import { startFiles } from '../../state/state.ts';
import { closeTerminal, openTab, TerminalError, terminalState } from '../../terminal/terminal.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { type SessionWork, tabLabel } from '../../workflow/workflow.ts';
import { barrierOf } from '../barrier.ts';
import { die } from '../fault.ts';
import type { Facts } from '../machine/types.ts';
import type { RunRecord } from '../record.ts';
import type { Scope } from './io.ts';
import type { Status } from './status.ts';
import { keepSession } from './usage.ts';

export function createSession(
  { place, options, tabs, detach, halt, halted, rest, sessions, tab }: Scope,
  status: Status,
) {
  const { main, top, common, state, root } = place;
  const { locks } = options;
  const { mark, stopped, note } = status;
  const forgetTab = async (change: Partial<RunRecord>) =>
    note(change).catch((error: unknown) => console.error((error as Error).message));
  const closeFinished = async () => {
    const id = tabs.finished;
    tabs.finished = '';
    if (!id) return;
    await closeTerminal(id);
    if (status.fact?.loop.finished === id) await forgetTab({ loop: { ...status.fact.loop, finished: null } });
  };
  const closeUnreleased = async () => {
    const id = tab.unreleased;
    tab.unreleased = '';
    if (!id) return;
    await closeTerminal(id);
    if (status.fact?.session?.terminal === id) await forgetTab({ session: { ...status.fact.session, terminal: null } });
  };
  const closeTabs = async () => {
    await closeUnreleased();
    await closeFinished();
  };
  const sessionExit = async (dir: string, barrier: Identity): Promise<number | null> => {
    for (let polls = 0; !halt.signal.aborted; polls++) {
      // A signal probe starts no process, so `ps` runs only at each tenth poll and when the PID is gone.
      const due = process.platform === 'win32' || polls % 10 === 0 || !signalable(barrier.pid);
      if (due && (await processState(barrier.pid, barrier.start)) === 'gone') break;
      await rest(500);
    }
    const status = await readFile(startFiles(dir).status, 'utf8').catch(() => '');
    if (!/^\d+\n$/.test(status)) return null;
    const code = Number(status);
    if (code !== signalExit(constants.signals.SIGTERM)) return code;
    return (await stat(startFiles(dir).terminated).catch(() => null))?.isFile() ? exits.done : code;
  };
  const startSession = async (
    n: IssueKey,
    work: SessionWork,
    host: Host,
    args: string[],
    facts: Omit<Facts, 'folder' | 'terminal' | 'tab' | 'barrier' | 'revision' | 'startedMs'>,
    session: SessionInput,
    attempt = '-',
    recovery = false,
    opened: () => Promise<Partial<Facts>> = async () => ({}),
  ) => {
    keepSession(sessions, facts.owned);
    args = [...(await hostAdapter(host).pin(main)), ...args];
    const revision = await engineRevision(root);
    const dir = await mkdtemp(state.startPrefix);
    tab.watchDir = dir;
    tab.exitBegun = false;
    tab.tab = tabLabel(n, work);
    status.shown = {
      ...status.shown,
      issue: n,
      step: work,
      host,
      tab: tab.tab,
      barrier: null,
      revision,
      terminal: null,
      turn: null,
    };
    const unstarted = async () => {
      if (!detach.signal.aborted) return;
      await note({ session: null });
      stopped();
    };
    stopped();
    const opening: Facts = {
      ...facts,
      folder: dir,
      revision,
      terminal: null,
      tab: tab.tab,
      barrier: null,
      startedMs: null,
    };
    await note({ session: opening });
    await unstarted();
    try {
      await writeSessionEnv(host, dir, session);
    } catch (error) {
      die(
        `#${n} cannot prepare the session environment: ${(error as Error).message}`,
        error instanceof HostError ? error.code : exits.blocked,
      );
    }
    try {
      tab.terminal = await openTab({
        repository: { top, common },
        folder: main,
        name: tab.tab,
        argv: daemonArgv(root, [
          '--session-start',
          dir,
          String(process.pid),
          host,
          attempt,
          recovery ? 'recovery' : work === 'assist' || work === 'accept-epic' ? 'assist' : '-',
          ...args,
        ]),
        env: engineTabEnv(),
        focus: false,
        keepShell: true,
      });
    } catch (error) {
      if (!(error instanceof TerminalError)) throw error;
      die(`#${n} cannot open the session tab: ${error.message}`, error.code);
    }
    tab.unreleased = tab.terminal;
    await unstarted();
    await note({ session: { ...opening, terminal: tab.terminal } });
    const more = await opened();
    if (Object.keys(more).length) await note({ session: { ...opening, terminal: tab.terminal, ...more } });
    await closeFinished();
    const waited = performance.now();
    let checked = waited;
    let warned = false;
    let barrier: Identity;
    for (;;) {
      stopped();
      const source = await readFile(startFiles(dir).pid, 'utf8').catch(() => null);
      const read = source === null ? 'unknown' : await barrierOf(source);
      if (read !== 'unknown') {
        barrier =
          read ??
          die(
            `#${n} ${host} startup: the start barrier record of the tab ${tab.tab} is not valid; start the step again`,
            exits.blocked,
          );
        break;
      }
      const now = performance.now();
      if (now - checked >= 1000) {
        checked = now;
        if ((await terminalState(tab.terminal)) === 'ended')
          die(
            process.platform === 'win32'
              ? `#${n} ${host} startup: the tab ${tab.tab} ended before its start barrier reported; start the step again`
              : `#${n} ${host} startup: the tab ${tab.tab} ended before its start barrier reported; check the login files of $SHELL, then start the step again`,
            exits.blocked,
          );
      }
      if (!warned && now - waited >= 60_000) {
        warned = true;
        console.error(
          process.platform === 'win32'
            ? `daemon: #${n} ${host} startup: the start barrier of the tab ${tab.tab} did not report after 60 seconds; waiting continues. Read that tab.`
            : `daemon: #${n} ${host} startup: the start barrier of the tab ${tab.tab} did not report after 60 seconds; waiting continues. Check the login files of $SHELL in that tab.`,
        );
      }
      await rest(250);
    }
    status.shown = { ...status.shown, barrier };
    await locks.registerSession(barrier.pid);
    stopped();
    return { ended: sessionExit(dir, barrier), barrier };
  };
  const releaseBarrier = async () => {
    stopped();
    await writeFile(startFiles(tab.watchDir).go, '');
    tab.unreleased = '';
    mark('running');
    status.shown = { ...status.shown, terminal: tab.terminal };
  };
  const sessionEnd = async (ended: Promise<number | null>) => {
    const code = await Promise.race([ended, halted]);
    if (!detach.signal.aborted) return code;
    // The released barrier can still be waiting to read go in the start folder.
    tab.watchDir = '';
    throw new HostError('', exits.prerequisite);
  };
  const sessionPhase = async (session: Facts): Promise<'missing' | 'live' | 'ended'> => {
    for (;;) {
      stopped();
      const go = await stat(startFiles(session.folder).go).then(
        () => true,
        (error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? false : null),
      );
      if (go === false) return 'missing';
      if (go) {
        if (!session.barrier) throw new Error('run record: a released session has no start barrier');
        const { pid, start } = session.barrier;
        const state = await processState(pid, start);
        const script = state === 'gone' ? 'gone' : await processScript(pid, daemonScript);
        if (state === 'gone' || script === 'gone') return 'ended';
        if (state === 'runs' && script === 'runs') return 'live';
      }
      await rest(2000);
    }
  };
  return { closeUnreleased, closeTabs, sessionExit, startSession, releaseBarrier, sessionEnd, sessionPhase };
}
