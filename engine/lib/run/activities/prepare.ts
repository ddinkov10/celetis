import { randomUUID } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { attemptModel, readFailedAttempt } from '../../attempt/attempt.ts';
import { HostError } from '../../command/errors.ts';
import { createOperation } from '../../command/operation.ts';
import type { Config } from '../../config/core.ts';
import { requireContract, sessionPlugin, sourcePlugin } from '../../contract/check.ts';
import { acceptHeader, exits } from '../../contract/contract.ts';
import { brokenLine } from '../../failure/failure.ts';
import { hostAdapter } from '../../host/hosts.ts';
import { acceptEpicPrompt, assistPrompt, interactiveHost } from '../../host/interactive.ts';
import type { UsageAttempt } from '../../host/usage.ts';
import { versionFolderGone } from '../../install/version-folder.ts';
import { startPair } from '../../workflow/effort.ts';
import { type EpicWait, sessionChief, tabLabel } from '../../workflow/workflow.ts';
import { die } from '../fault.ts';
import type { Io } from '../io/io.ts';
import type { EventOf, Own, StateOf } from '../machine/types.ts';
import { type SessionRecord, selectSavedSession, startLine, stepText } from '../session.ts';
import { waitsStill } from './outcome.ts';

let preflights: Promise<unknown> = Promise.resolve();

function preflight<T>(work: () => Promise<T>): Promise<T> {
  const next = preflights.then(work);
  preflights = next.catch(() => {});
  return next;
}

async function prepareResume(
  at: Extract<StateOf<'preparing'>, { scope: 'unwatched' }>,
  io: Io,
): Promise<EventOf<'prepared'>> {
  const { selection, checkout, locks, stopped, requireStart, hooks, admit } = io;
  const { main, common } = io.place;
  const n = at.number;
  const saved = await selectSavedSession(main, n, selection.explicit, common, locks);
  const failed = await readFailedAttempt(common, n);
  if (failed?.cause === 'broken-session' && failed.attempt.work === saved.step)
    throw new HostError(brokenLine(n, saved.step), exits.prerequisite);
  io.operation = await createOperation(checkout, { ...selection, saved: saved.host }, 'main');
  const host = io.operation.host;
  const { landing } = io.operation.mainConfig as Config;
  await preflight(async () => {
    stopped();
    await requireStart(n, host, io.operation.checkout.cwd, { kind: 'step', step: saved.step });
  });
  stopped();
  const adapter = hostAdapter(host);
  const attempt: UsageAttempt = { id: randomUUID(), host, main, startedAt: Date.now(), sessionId: saved.session_id };
  const local = await sourcePlugin(host, main, io.place.root);
  let contract: Promise<string> | undefined;
  const plugin = () => {
    contract ??= local === null ? requireContract(host, main) : Promise.resolve(local);
    return contract;
  };
  const { chief } = saved;
  const text = async () =>
    stepText({ issue: n, step: saved.step, host, main, pluginRoot: await plugin(), landing, chief });
  const args = [
    ...adapter.resumeArguments(saved, local, chief ? await text() : null),
    ...(await adapter.prepareUsage(attempt, io.place.state, { resumed: true })),
  ];
  if (at.ready) await hooks.ready?.();
  admit({ ok: true });
  return {
    kind: 'prepared',
    start: {
      scope: 'unwatched',
      work: saved.step,
      host,
      args,
      record: saved,
      sessionId: saved.session_id,
      attempt: attempt.id,
      entry: {
        id: attempt.id,
        issue: n,
        work: saved.step,
        start: 'resume',
        host,
        model: null,
        effort: saved.effort,
        startedAt: attempt.startedAt,
      },
      session: { plugin, stepText: text },
      usage: { attempt, capture: io.place.state.usageCapture(attempt.id).path },
      press: null,
    },
  };
}

async function prepareAssist(
  at: Extract<StateOf<'preparing'>, { scope: 'unwatched' }>,
  io: Io,
): Promise<EventOf<'prepared'>> {
  const { selection, checkout, stopped, requireStart, hooks, admit } = io;
  const { main } = io.place;
  const n = at.number;
  io.operation = await createOperation(checkout, selection, 'main');
  if (at.ready) await hooks.ready?.();
  const { readDecision } = await import('../../resolver/resolver.ts');
  const { lineOf } = await import('../../resolver/lines.ts');
  const { next, stderr } = await readDecision(n, io.operation);
  process.stderr.write(stderr);
  if (next.kind === 'observed') die(lineOf(n, next), exits.blocked);
  if (next.kind === 'stop' && (next.reason === 'finished' || next.reason === 'wontfix'))
    die(`#${n} is closed; no assist session starts`, exits.prerequisite);
  if (next.kind !== 'stop' || !['needs-info', 'ready-for-human', 'deferred'].includes(next.reason))
    die(`#${n} has no hold (needs-info, ready-for-human, or deferred); no assist session starts`, exits.prerequisite);
  const host = await interactiveHost(io.operation, 'assist', 'celetis');
  await preflight(async () => {
    stopped();
    await requireStart(n, host, io.operation.checkout.cwd, { kind: 'interactive', command: 'assist' });
  });
  stopped();
  const { root: plugin, local } = await sessionPlugin(host, main, io.place.root);
  const skill = join(plugin, 'skills/assist/SKILL.md');
  if (!(await stat(skill).catch(() => null))?.isFile())
    die(`cannot read the assistance skill: ${skill}`, exits.prerequisite);
  admit({ ok: true });
  const adapter = hostAdapter(host);
  const attempt = randomUUID();
  const sessionId = adapter.startId();
  const { args: interactive } = await adapter.interactiveArguments({
    title: tabLabel(n, 'assist'),
    prompt: assistPrompt(host, n, plugin, true),
    attempt,
    cwd: main,
    sessionId,
    env: process.env,
    daemon: true,
    pluginDir: local ? plugin : null,
    mode: 'user',
    stepText: null,
  });
  const args = [...(sessionId === null ? [] : adapter.sessionArguments(sessionId)), ...interactive];
  return {
    kind: 'prepared',
    start: {
      scope: 'unwatched',
      work: 'assist',
      host,
      args,
      record: null,
      sessionId,
      attempt,
      entry: {
        id: attempt,
        issue: n,
        work: 'assist',
        start: 'new',
        host,
        model: null,
        effort: null,
        startedAt: Date.now(),
      },
      session: { plugin: async () => plugin, stepText: null },
      usage: null,
      press: adapter.promptWaits ? (interactive.at(-1) ?? null) : null,
    },
  };
}

async function prepareAccept(
  at: Extract<StateOf<'preparing'>, { scope: 'unwatched' }>,
  wait: EpicWait,
  io: Io,
): Promise<EventOf<'prepared'>> {
  const { selection, checkout, stopped, requireStart, hooks, admit } = io;
  const { main } = io.place;
  const n = at.number;
  io.operation = await createOperation(checkout, selection, 'main');
  if (at.ready) await hooks.ready?.();
  const { readDecision } = await import('../../resolver/resolver.ts');
  const { lineOf } = await import('../../resolver/lines.ts');
  const { next, stderr } = await readDecision(n, io.operation);
  process.stderr.write(stderr);
  if (next.kind === 'observed') die(lineOf(n, next), exits.blocked);
  if (!waitsStill(next, wait))
    throw new HostError(`#${n} does not wait for this acceptance any more; nothing started`, exits.prerequisite);
  const host = await interactiveHost(io.operation, 'accept-epic', 'celetis');
  await preflight(async () => {
    stopped();
    await requireStart(n, host, io.operation.checkout.cwd, { kind: 'interactive', command: 'accept-epic' });
  });
  stopped();
  const { root: plugin, local } = await sessionPlugin(host, main, io.place.root);
  const skill = join(plugin, 'skills/accept-epic/SKILL.md');
  if (!(await stat(skill).catch(() => null))?.isFile())
    die(`cannot read the acceptance skill: ${skill}`, exits.prerequisite);
  admit({ ok: true });
  const stepText = hooks.chief() ? acceptHeader({ issue: n, host, main, pluginRoot: plugin }) : null;
  const adapter = hostAdapter(host);
  const attempt = randomUUID();
  const sessionId = adapter.startId();
  const { args: interactive } = await adapter.interactiveArguments({
    title: tabLabel(n, 'accept-epic'),
    prompt: acceptEpicPrompt(host, n, plugin),
    attempt,
    cwd: main,
    sessionId,
    env: process.env,
    daemon: true,
    pluginDir: local ? plugin : null,
    mode: stepText === null ? 'user' : 'auto',
    stepText,
  });
  return {
    kind: 'prepared',
    start: {
      scope: 'unwatched',
      work: 'accept-epic',
      host,
      args: [...(sessionId === null ? [] : adapter.sessionArguments(sessionId)), ...interactive],
      record: null,
      sessionId,
      attempt,
      entry: {
        id: attempt,
        issue: n,
        work: 'accept-epic',
        start: 'new',
        host,
        model: null,
        effort: null,
        startedAt: Date.now(),
      },
      session: { plugin: async () => plugin, stepText: stepText === null ? null : async () => stepText },
      usage: null,
      press: adapter.promptWaits ? (interactive.at(-1) ?? null) : null,
    },
  };
}

export async function preparing(at: StateOf<'preparing'>, io: Io): Promise<EventOf<Own['preparing']>> {
  if (at.scope === 'unwatched') {
    if (io.input.kind === 'accept') return prepareAccept(at, io.input.wait, io);
    return io.input.kind === 'assist' ? prepareAssist(at, io) : prepareResume(at, io);
  }
  const { stopped, requireStart, removal, say, hooks } = io;
  const { main, root, state } = io.place;
  const { operation: current, config, next, authority, decided, prompt, linked } = at.resolution;
  const { step } = next;
  const issue = at.issue.number;
  const { override } = at.issue;
  const { retrying } = at.issue.loop;
  const stepHost = at.host;
  const adapter = hostAdapter(stepHost);
  const sessionId = adapter.startId();
  const chief = sessionChief(hooks.chief() || linked, next.lane);
  const prepared = await preflight(async () => {
    stopped();
    await requireStart(issue, stepHost, current.checkout.cwd, { kind: 'step', step });
    const { root: pluginRoot, local } = await sessionPlugin(stepHost, main, root);
    if (await versionFolderGone(root)) return null;
    const pair = startPair(decided, config.sessions?.[step], override);
    const text = () =>
      stepText({
        issue,
        step,
        host: stepHost,
        main,
        pluginRoot,
        landing: config.landing,
        chief,
        recovery: retrying,
      });
    const { args, applied, model } = await adapter.stepArguments({
      issue,
      step,
      cwd: main,
      start: pair,
      sessionId,
      stepText: text,
      noDialog: chief,
      pluginDir: local ? pluginRoot : null,
    });
    return { args, applied, model, pair, session: { plugin: async () => pluginRoot, stepText: text } };
  });
  stopped();
  if (prepared === null) return removal();
  const { args, applied, model, pair, session } = prepared;
  say(startLine(prompt, pair, stepHost, applied, model));
  const attempt: UsageAttempt = {
    id: randomUUID(),
    host: stepHost,
    main,
    startedAt: Date.now(),
    sessionId,
    model,
  };
  const capture = state.usageCapture(attempt.id).path;
  const sessionArgs = [...(await adapter.prepareUsage(attempt, state, { resumed: false })), ...args];
  const owned = {
    id: attempt.id,
    host: stepHost,
    startedAt: attempt.startedAt,
    sessionId: attempt.sessionId,
  };
  const record: SessionRecord = {
    schema: 3,
    host: stepHost,
    issue,
    step,
    checkout: main,
    session_id: null,
    effort: applied,
    ...(chief ? { chief } : {}),
  };
  const facts = {
    step,
    host: stepHost,
    next,
    authority,
    choice: current.choice,
    record,
    announced: attempt.sessionId ?? '',
    ticket: null,
    capture,
    owned,
  };
  const entry = {
    id: attempt.id,
    issue,
    work: step,
    start: 'new',
    host: stepHost,
    model: attemptModel(stepHost, pair.model, model),
    effort: applied,
    startedAt: attempt.startedAt,
  } as const;
  return { kind: 'prepared', start: { scope: 'issue', args: sessionArgs, facts, attempt, entry, session } };
}
