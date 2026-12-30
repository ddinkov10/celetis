import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { z } from 'zod';
import type { Kept } from '../chief/decisions.ts';
import { HostError } from '../command/errors.ts';
import { type CheckoutIdentity, createOperation } from '../command/operation.ts';
import { sessionPlugin, sourcePlugin } from '../contract/check.ts';
import { exits } from '../contract/contract.ts';
import { daemonArgv } from '../daemon/start.ts';
import { type Selection, stopLine } from '../daemon/types.ts';
import { hostAvailability } from '../host/host.ts';
import { hostAdapter, writeSessionEnv } from '../host/hosts.ts';
import { interactiveHost } from '../host/interactive.ts';
import type { Host } from '../host/names.ts';
import { skillPrompt } from '../host/opencode/adapter.ts';
import type { InteractiveStart } from '../host/types.ts';
import type { UsageAttempt } from '../host/usage.ts';
import { requireUpdatePolicy } from '../plugin/policy.ts';
import { processState } from '../process/identity.ts';
import { engineTabEnv, run } from '../process/process.ts';
import { engineRevision } from '../release/release.ts';
import { barrierOf, type Place, requireSetup } from '../run/engine.ts';
import { submitPrompt } from '../run/session.ts';
import { isSessionId } from '../state/fields.ts';
import type { Identity } from '../state/locks.ts';
import { type RepositoryLayout, startFiles, writeAtomic } from '../state/state.ts';
import {
  closeTerminal,
  type Exec,
  exitGraceMs,
  focusTerminal,
  inSequence,
  openTab,
  readTerminal,
  requestExit,
  sendText,
  TerminalError,
  terminalState,
} from '../terminal/terminal.ts';
import { withPluginRead } from '../update/lock.ts';
import {
  coordinatorShape,
  tab as coordinatorTab,
  described,
  paste,
  type Reply,
  refused,
  type Said,
  settled,
  unreadable,
} from './coordinator.ts';

export type SessionKind = Readonly<{
  name: 'coordinator' | 'chief';
  tab: 'Coordinator' | 'Chief';
  variable: 'CELETIS_COORDINATOR' | 'CELETIS_CHIEF';
  skill: 'coordinate' | 'chief';
  path: string;
}>;

export const chiefShape = coordinatorShape.extend({ schema: z.literal(1) });
const shapes = { coordinator: coordinatorShape, chief: chiefShape };
export type SessionRecord = Readonly<z.output<(typeof shapes)[SessionKind['name']]>>;

export const sessionKinds = (layout: RepositoryLayout) =>
  ({
    coordinator: {
      name: 'coordinator',
      tab: coordinatorTab,
      variable: 'CELETIS_COORDINATOR',
      skill: 'coordinate',
      path: layout.coordinator,
    },
    chief: { name: 'chief', tab: 'Chief', variable: 'CELETIS_CHIEF', skill: 'chief', path: layout.chief },
  }) as const satisfies Record<SessionKind['name'], SessionKind>;

export function parseSessionRecord(kind: SessionKind, value: unknown, layout: RepositoryLayout): SessionRecord | null {
  const parsed = shapes[kind.name].safeParse(value);
  if (!parsed.success) return null;
  const { folder, host, session } = parsed.data;
  // The daemon removes this folder, so it must be one start folder of the layout and nothing above it.
  if (!folder.startsWith(layout.startPrefix) || !/^[\w-]+$/.test(folder.slice(layout.startPrefix.length))) return null;
  return session === null || isSessionId(host, session) ? parsed.data : null;
}

export function promptOf({ skill: id }: SessionKind, host: Host, skill: string): string {
  switch (host) {
    case 'claude':
      return `/celetis:${id}`;
    case 'codex':
      return (
        `Use the celetis:${id} skill. Complete its Celetis entry before any response, including commentary.\n` +
        `Read the skill from ${JSON.stringify(skill)}.`
      );
    case 'opencode':
      return skillPrompt(id, null);
  }
}

const retry =
  process.platform === 'win32'
    ? 'run the command again'
    : 'check the login files of $SHELL, then run the command again';

type Start = Readonly<{ quiet?: boolean; mode?: InteractiveStart['mode']; errand?: boolean }>;
export type Session = Readonly<{
  open(selection: Selection, start?: Start): Promise<Said>;
  // The last turn ended at a usage limit. A session with no capture gives false. A failed read gives the last answer.
  limited(): Promise<boolean>;
  current(): SessionRecord | null;
  // The start of the daemon could not read the record, so nobody knows if its session lives.
  unread(): boolean;
  holder(token: string): Promise<SessionRecord | null>;
  holds(record: SessionRecord): boolean;
  inTurn<T>(record: SessionRecord, work: () => Promise<T>): Promise<T>;
  exiting(record: SessionRecord): void;
  // The other session of the daemon sends the text, so a refusal has the prefix of its command.
  type(text: (host: Host) => string, keep?: (record: SessionRecord) => Promise<Kept>): Promise<Reply>;
  note(text: (host: Host) => string): Promise<boolean>;
  unmark(): Promise<void>;
  // It asks the host to exit at an ended turn, and again only after the grace. `when` is the last check before the request.
  exit(when?: () => boolean): Promise<void>;
  onEnd(listener: () => void): void;
  adopt(): Promise<void>;
  watch(pass: () => Promise<void>): void;
  close(): Promise<void>;
}>;

export function createSession(kind: SessionKind, place: Place, checkout: CheckoutIdentity, exec: Exec = run): Session {
  const { name, tab, path } = kind;
  const silent = `${name}: the start barrier of the tab ${tab} did not report; ${retry}`;
  const { main, top, common, state, root } = place;
  let current: SessionRecord | null = null;
  let unread = false;
  let usageSeen: Readonly<{ id: string; limited: boolean }> | null = null;
  let forgetting: Promise<void> = Promise.resolve();
  let writing: Promise<unknown> = Promise.resolve();
  let claiming: Promise<void> | null = null;
  let unclaimable: SessionRecord | null = null;
  let opening: Promise<unknown> = Promise.resolve();
  let watching: Promise<void> = Promise.resolve();
  let turns = 0;
  let failing = false;
  let hold: Readonly<{ token: string; until: number }> | null = null;
  const endings: Array<() => void> = [];
  let pressing: AbortController | null = null;
  const halt = new AbortController();
  const stopped = () => {
    if (halt.signal.aborted) throw new HostError(stopLine, exits.prerequisite);
  };

  const holder = async (token: string): Promise<SessionRecord | null> => {
    const record = current;
    if (!record || token !== record.token) return null;
    return (await processState(record.barrier.pid, record.barrier.start)) === 'gone' ? null : record;
  };

  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const next = writing.then(work);
    writing = next.catch(() => {});
    return next;
  };
  const holds = (record: SessionRecord) => current?.token === record.token;
  const removeCapture = ({ id }: UsageAttempt) => rm(state.usageCapture(id).path, { recursive: true, force: true });
  const remove = (record: SessionRecord) =>
    serial(async () => {
      await rm(path, { force: true });
      await rm(record.folder, { recursive: true, force: true });
      if (record.usage) await removeCapture(record.usage);
    });
  const ended = () => {
    for (const listen of endings) listen();
  };
  const forget = (record: SessionRecord): Promise<void> => {
    if (!holds(record)) return forgetting;
    current = null;
    pressing?.abort();
    ended();
    console.log(`daemon: ${name}: the ${name} session ended`);
    forgetting = remove(record).catch((error: unknown) =>
      console.error(`daemon: ${name}: cannot remove ${path}: ${described(error)}`),
    );
    return forgetting;
  };

  const waitBarrier = async (folder: string, terminal: string): Promise<Identity> => {
    const began = performance.now();
    let checked = began;
    for (;;) {
      stopped();
      const source = await readFile(startFiles(folder).pid, 'utf8').catch(() => null);
      const read = source === null ? 'unknown' : await barrierOf(source);
      if (read !== 'unknown') {
        if (read === null) throw new HostError(silent, exits.blocked);
        return read;
      }
      const now = performance.now();
      if (now - checked >= 1000) {
        checked = now;
        if ((await terminalState(terminal, exec)) === 'ended')
          throw new HostError(
            `${name}: the tab ${tab} ended before its start barrier reported; ${retry}`,
            exits.blocked,
          );
      }
      if (now - began >= 60_000) throw new HostError(silent, exits.blocked);
      await pause(250, undefined, { signal: halt.signal }).catch(() => {});
    }
  };

  const start = async (
    selection: Selection,
    { quiet = false, mode = 'user', errand = false }: Start,
  ): Promise<Said> => {
    const operation = await createOperation(checkout, selection, 'main');
    const host = await interactiveHost(operation, name, name);
    const adapter = hostAdapter(host);
    await adapter.checkHome();
    if ((await sourcePlugin(host, main, root)) === null)
      await withPluginRead(host, () => requireUpdatePolicy(host, main));
    const availability = hostAvailability(host);
    if (!availability.available) throw new HostError(availability.cause, exits.prerequisite);
    const { root: plugin, local } = await sessionPlugin(host, main, root);
    const skill = join(plugin, 'skills', kind.skill, 'SKILL.md');
    if (!(await stat(skill).catch(() => null))?.isFile())
      throw new HostError(`${name}: cannot read the ${name} skill: ${skill}`, exits.prerequisite);
    await requireSetup(false, main);
    stopped();
    const token = randomUUID();
    const folder = await mkdtemp(state.startPrefix);
    const session = adapter.startId();
    const began = Date.now();
    const usage: UsageAttempt = { id: randomUUID(), host, main, startedAt: began, sessionId: session };
    let terminal = '';
    let written = false;
    try {
      try {
        await writeSessionEnv(host, folder, { plugin: async () => plugin, stepText: null });
      } catch (error) {
        throw new HostError(
          `${name}: cannot prepare the session environment: ${described(error)}`,
          error instanceof HostError ? error.code : exits.blocked,
        );
      }
      const startedAt = Math.floor(began / 1000);
      const {
        args: interactive,
        model,
        mode: given = 'user',
      } = await adapter.interactiveArguments({
        title: tab,
        prompt: promptOf(kind, host, skill),
        attempt: usage.id,
        cwd: main,
        sessionId: session,
        env: process.env,
        daemon: true,
        pluginDir: local ? plugin : null,
        mode,
        stepText: null,
      });
      usage.model = model;
      const extra = await adapter.prepareUsage(usage, state, { resumed: false }).catch((error: unknown) => {
        throw new HostError(`${name}: cannot prepare the usage capture: ${described(error)}`, exits.blocked);
      });
      const own = session === null || extra.includes(session) ? [] : adapter.sessionArguments(session);
      const args = [...extra, ...own, ...interactive];
      const prompt = args.at(-1) ?? '';
      const argv = daemonArgv(root, [
        '--session-start',
        folder,
        String(process.pid),
        host,
        '-',
        '-',
        ...(await adapter.pin(main)),
        ...args,
      ]);
      const env = { ...engineTabEnv(), [kind.variable]: token };
      try {
        terminal = await openTab(
          { repository: { top, common }, folder: main, name: tab, argv, env, focus: !quiet, keepShell: false },
          exec,
        );
      } catch (error) {
        if (!(error instanceof TerminalError)) throw error;
        throw new HostError(`${name}: cannot open the tab ${tab}: ${error.message}`, error.code);
      }
      const record: SessionRecord = {
        schema: shapes[name].shape.schema.value,
        host,
        terminal,
        barrier: await waitBarrier(folder, terminal),
        folder,
        token,
        revision: await engineRevision(root),
        session,
        prompt,
        startedAt,
        mode: given,
        ...(errand ? { errand } : {}),
        usage,
      };
      try {
        written = true;
        await serial(() => writeAtomic(path, `${JSON.stringify(record)}\n`));
        await writeFile(startFiles(folder).go, '');
        if (adapter.promptWaits && session !== null) {
          pressing = new AbortController();
          void submitPrompt(
            name,
            host,
            terminal,
            tab,
            prompt,
            main,
            session,
            startedAt,
            AbortSignal.any([halt.signal, pressing.signal]),
          );
        }
      } catch (error) {
        throw new HostError(`${name}: cannot write the ${name} record ${path}: ${described(error)}`, exits.blocked);
      }
      current = record;
      unread = false;
    } catch (error) {
      if (written) await serial(() => rm(path, { force: true }));
      if (terminal) await closeTerminal(terminal, exec);
      await rm(folder, { recursive: true, force: true });
      await removeCapture(usage);
      throw error;
    }
    console.log(`daemon: ${name}: opened a ${host} session in the tab ${tab}`);
    return { status: 200, answer: { accepted: true, opened: true } };
  };

  const unmark = () =>
    serial(async () => {
      const record = current;
      if (!record?.errand) return;
      const { errand: _, ...next } = record;
      await writeAtomic(path, `${JSON.stringify(next)}\n`);
      if (current === record) current = next;
    });

  const openOnce = async (selection: Selection, options: Start): Promise<Said> => {
    if (halt.signal.aborted) return refused(stopLine, exits.prerequisite);
    await forgetting;
    const record = current;
    if (record) {
      let seen = await processState(record.barrier.pid, record.barrier.start);
      while (
        seen === 'runs' &&
        !halt.signal.aborted &&
        hold?.token === record.token &&
        performance.now() < hold.until
      ) {
        await pause(250, undefined, { signal: halt.signal }).catch(() => {});
        seen = await processState(record.barrier.pid, record.barrier.start);
      }
      if (seen === 'unknown') return refused(unreadable(name), exits.blocked);
      if (seen === 'runs') {
        if (!options.quiet)
          try {
            await focusTerminal(record.terminal, exec);
          } catch (error) {
            if (!(error instanceof TerminalError)) throw error;
            return refused(`${name}: cannot bring the tab ${tab} to the front: ${error.message}`, exits.blocked);
          }
        if (!options.errand && record.errand) {
          try {
            await unmark();
          } catch (error) {
            return refused(`${name}: cannot write the ${name} record ${path}: ${described(error)}`, exits.blocked);
          }
          if (hold?.token === record.token) return openOnce(selection, options);
        }
        return { status: 200, answer: { accepted: true, opened: false } };
      }
      await forget(record);
    }
    try {
      return await start(selection, options);
    } catch (error) {
      if (!(error instanceof HostError)) throw error;
      return refused(error.message, error.code);
    }
  };

  const identify = async (record: SessionRecord) => {
    const adapter = hostAdapter(record.host);
    const claim = await adapter.claim(main, record.prompt, '', record.startedAt);
    if (claim.kind === 'many') {
      unclaimable = record;
      console.error(
        `daemon: ${name}: more than one ${record.host} session matches the prompt of the ${name} session; the daemon asks no more for its ID`,
      );
      return;
    }
    if (claim.kind === 'none' || !(await adapter.verifySession(main, claim.id, record.startedAt))) return;
    const next: SessionRecord = { ...record, session: claim.id };
    const named = await serial(async () => {
      if (current !== record) return false;
      await writeAtomic(path, `${JSON.stringify(next)}\n`);
      if (current !== record) return false;
      current = next;
      return true;
    });
    if (named) console.log(`daemon: ${name}: the ${record.host} session has the ID ${claim.id}`);
  };

  const identifyCurrent = () => {
    const unnamed = current;
    if (unnamed?.session === null && claiming === null && unclaimable !== unnamed)
      claiming = identify(unnamed)
        .catch((error: unknown) => console.error(`daemon: ${name}: ${described(error)}`))
        .finally(() => {
          claiming = null;
        });
  };

  const adopt = async () => {
    let text: string | null = null;
    try {
      text = await readFile(path, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        unread = true;
        console.error(`daemon: ${name}: ${path} is no valid ${name} record: ${described(error)}`);
      }
    }
    if (text !== null) {
      let value: unknown;
      let cause = 'its fields are not valid';
      try {
        value = JSON.parse(text);
      } catch {
        cause = 'it is no JSON';
      }
      const record = parseSessionRecord(kind, value, state);
      if (record === null) {
        unread = true;
        console.error(`daemon: ${name}: ${path} is no valid ${name} record: ${cause}`);
      } else {
        const seen = await processState(record.barrier.pid, record.barrier.start);
        if (seen === 'gone') await remove(record);
        else {
          current = record;
          if (seen === 'runs') console.log(`daemon: ${name}: took over the ${record.host} session in the tab ${tab}`);
        }
      }
    }
  };

  const inTurn = async <T>(record: SessionRecord, work: () => Promise<T>): Promise<T> => {
    turns += 1;
    try {
      return await inSequence(record.terminal, work);
    } finally {
      turns -= 1;
    }
  };

  const type: Session['type'] = async (text, keep) => {
    const sender = name === 'chief' ? 'coordinator' : 'chief';
    const none = refused(`${sender}: no ${name} session runs; nothing was sent`, exits.prerequisite);
    const dialog = (kind: string | null) =>
      refused(
        `${sender}: the ${name} session shows a dialog (${kind ?? 'no kind'}); answer it in the tab ${tab}`,
        exits.prerequisite,
      );
    const record = current;
    if (record === null) return none;
    const { terminal, host } = record;
    return inTurn(record, async () => {
      if (!holds(record) || (await processState(record.barrier.pid, record.barrier.start)) === 'gone') return none;
      if (hold?.token === record.token)
        return refused(
          `${sender}: the daemon ends the ${name} session with its exit request; nothing was sent`,
          exits.prerequisite,
        );
      const seen = await readTerminal(terminal, { exec }).catch(() => null);
      if (!seen || seen.status === null)
        return refused(`${sender}: cannot read the hc status of the tab ${tab}; nothing was sent`, exits.blocked);
      if (seen.status === 'blocked') return dialog(seen.kind);
      if (seen.host === null)
        return refused(
          `${sender}: the ${name} session has no live host in the tab ${tab}; nothing was sent`,
          exits.prerequisite,
        );
      const kept = (await keep?.(record)) ?? null;
      const sent = await paste(terminal, text(host), exec, kept);
      if (sent === 'sent') {
        console.log(`daemon: ${sender}: sent a text to the ${name} session`);
        return { status: 200, answer: { accepted: true, run: null } };
      }
      if (sent === 'blocked') return dialog((await readTerminal(terminal, { exec }).catch(() => null))?.kind ?? null);
      if (sent === 'gone') return none;
      console.log(`daemon: ${sender}: the outcome of a send to the ${name} session is unknown`);
      return refused(
        `${sender}: the outcome of the send to the ${name} session is unknown;${kept === null ? '' : ` ${kept.stays};`} read the tab ${tab} before you send again: hc read ${terminal} --lines 200`,
        exits.blocked,
      );
    });
  };

  const note: Session['note'] = async (text) => {
    const record = current;
    // A note never waits behind a send in flight, so a stop of the daemon does not wait for that send.
    if (record === null || turns > 0) return false;
    return inSequence(record.terminal, async () => {
      if (hold?.token === record.token) return false;
      const seen = await readTerminal(record.terminal, { exec }).catch(() => null);
      if (!seen?.status || !settled.has(seen.status)) return false;
      const sent = await sendText(record.terminal, text(record.host), { exec }).catch(() => 'unknown' as const);
      if (sent !== 'sent' && !failing)
        console.error(`daemon: ${name}: cannot type a note into the tab ${tab}; its items stay for the next note`);
      failing = sent !== 'sent';
      return !failing;
    });
  };

  const exiting = ({ token }: SessionRecord) => {
    hold = { token, until: performance.now() + exitGraceMs };
  };

  const exit: Session['exit'] = async (when = () => true) => {
    const record = current;
    if (record === null || turns > 0) return;
    await inSequence(record.terminal, async () => {
      if (!holds(record) || hold?.token === record.token) return;
      const seen = await readTerminal(record.terminal, { exec }).catch(() => null);
      if (!seen?.status || !settled.has(seen.status) || !when()) return;
      exiting(record);
      const asked = await requestExit(record.terminal, record.host, undefined, exec).catch(() => false);
      exiting(record);
      console.log(
        `daemon: ${name}: ${asked ? 'exit request to' : 'the outcome of an exit request is unknown for'} the ${name} session`,
      );
    });
  };

  const watch = async (pass: () => Promise<void>) => {
    while (!halt.signal.aborted) {
      try {
        const record = current;
        if (record && (await processState(record.barrier.pid, record.barrier.start)) === 'gone') await forget(record);
        if (hold && performance.now() >= hold.until) {
          if (current?.token === hold.token)
            console.error(
              `daemon: ${name}: the ${current.host} session did not exit within ${exitGraceMs / 1000} seconds of its exit request; the notes go on`,
            );
          hold = null;
        }
        await pass();
        identifyCurrent();
      } catch (error) {
        console.error(`daemon: ${name}: ${described(error)}`);
      }
      await pause(2000, undefined, { signal: halt.signal }).catch(() => {});
    }
  };

  return {
    open: (selection, options = {}) => {
      const next = inSequence(`open ${common}`, () => openOnce(selection, options));
      opening = next.catch(() => {});
      return next;
    },
    limited: async () => {
      const record = current;
      if (!record?.usage) return false;
      // The ID of the record is the current one: `identify` can write it after the start.
      const attempt = { ...record.usage, sessionId: record.session };
      const read = await hostAdapter(record.host)
        .readUsage(attempt, state.usageCapture(attempt.id).path)
        .catch(() => null);
      // A read that failed has the sequence 0.
      if (read !== null && read.sequence > 0)
        usageSeen = { id: attempt.id, limited: read.observation.kind === 'blocked' };
      return usageSeen?.id === attempt.id && usageSeen.limited;
    },
    current: () => current,
    unread: () => unread,
    holder,
    holds,
    inTurn,
    exiting,
    type,
    note,
    unmark,
    exit,
    onEnd: (listener) => {
      endings.push(listener);
    },
    adopt,
    watch: (pass) => {
      watching = watch(pass);
    },
    close: async () => {
      halt.abort();
      await watching;
      await opening;
      await claiming;
    },
  };
}
