import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { constants } from 'node:os';
import { join } from 'node:path';
import { readAgentOrder, readWiredHosts } from '../agent/order.ts';
import { beginUsageAttempt, readUsage, recordUsage, selectAgent } from '../agent/usage.ts';
import { HostError } from '../command/errors.ts';
import type { Operation } from '../command/operation.ts';
import { sourcePlugin } from '../contract/check.ts';
import { type CommandName, exits, unattendedHeader } from '../contract/contract.ts';
import { requireUpdatePolicy } from '../plugin/policy.ts';
import { childEnv, hostEnv } from '../process/process.ts';
import { requireWired } from '../setup/status.ts';
import { repositoryLayout } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import { withPluginRead } from '../update/lock.ts';
import { hostAvailability } from './host.ts';
import { browserOutputEnv, capableOrder, hostAdapter, type Need, requireCan, startChoice } from './hosts.ts';
import type { Host } from './names.ts';
import { skillPrompt } from './opencode/adapter.ts';
import type { UsageAttempt } from './usage.ts';

const issuePrompts = (skill: string): Record<Host, (input: string, plugin: string) => string> => ({
  claude: (input) => `/celetis:${skill} ${input}`,
  codex: (input, plugin) =>
    `Use the celetis:${skill} skill for ${input}. Complete its Celetis entry before any response, including commentary.\n` +
    `Read the skill from ${JSON.stringify(join(plugin, 'skills', skill, 'SKILL.md'))}.`,
  opencode: (input) => skillPrompt(skill, input),
});

const assistPrompts = issuePrompts('assist');
const acceptEpicPrompts = issuePrompts('accept-epic');

export function acceptEpicPrompt(host: Host, issue: IssueKey, plugin: string): string {
  return acceptEpicPrompts[host](`#${issue}`, plugin);
}

export function acceptEpicText(host: Host, issue: IssueKey, main: string, pluginRoot: string): string {
  return `${unattendedHeader({ issue, host, main, pluginRoot })}

The daemon started this session, and no person is present. It is no step session. Apply \`<plugin>/references/procedures/stop/unattended.md\` to each question, approval, and stop of the skill.`;
}

export function assistPrompt(host: Host, issue: IssueKey, plugin: string, forCoordinator: boolean): string {
  return assistPrompts[host](forCoordinator ? `#${issue} coordinator` : `#${issue}`, plugin);
}

export async function interactiveHost(
  operation: Operation,
  command: CommandName,
  prefix: 'celetis' | 'coordinator' | 'chief',
): Promise<Host> {
  const { common, main } = operation.checkout;
  if (common === null || main === null) throw new HostError('celetis: need a Git checkout', exits.usage);
  const need: Need = { kind: 'interactive', command };
  const { order } = await readAgentOrder(main);
  const wired = await readWiredHosts(main);
  const decision = selectAgent(
    startChoice(operation.choice, order, need, wired),
    capableOrder(order, need, wired),
    await readUsage(common),
    Date.now(),
    new Set(),
    false,
  );
  if (decision.kind === 'wait') {
    const blocked = decision.blocked.map(
      (value) =>
        `${value.host}: ${value.reason} Reset: ${value.resetAt === null ? 'unknown' : new Date(value.resetAt).toISOString()}`,
    );
    throw new HostError(`${prefix}: all default agents are blocked.\n${blocked.join('\n')}`, exits.prerequisite);
  }
  requireCan(decision.host, need, 'celetis');
  await requireWired(main, decision.host, prefix);
  return decision.host;
}

function overlay(env: NodeJS.ProcessEnv, values: Readonly<Record<string, string>>): void {
  for (const key of Object.keys(values))
    if (process.platform === 'win32')
      for (const each of Object.keys(env)) if (each.toUpperCase() === key.toUpperCase()) delete env[each];
  Object.assign(env, values);
}

export async function runInteractive(
  operation: Operation,
  host: Host,
  root: string | null,
  textForHost: (host: Host) => Promise<{ title: string; prompt: string; plugin: string | null }>,
): Promise<number> {
  const { main, common, cwd } = operation.checkout;
  if (main === null || common === null) throw new HostError('celetis: need a Git checkout', exits.usage);
  const adapter = hostAdapter(host);
  const availability = hostAvailability(host);
  if (!availability.available) throw new HostError(availability.cause, exits.prerequisite);
  const { executable } = availability;
  const home = await adapter.homeEnv();
  const local = root === null ? null : await sourcePlugin(host, main, root);
  const pin = await withPluginRead(host, async () => {
    if (local === null) {
      await requireUpdatePolicy(host, cwd);
      if (cwd !== main) await requireUpdatePolicy(host, main);
    }
    return adapter.pin(main);
  });
  const { title, prompt, plugin } = await textForHost(host);
  const env = childEnv({ ...process.env, CELETIS_SESSION_AGENT: host, ...home });
  if (plugin !== null) overlay(env, await adapter.sessionEnv({ plugin: async () => plugin, step: null, env }));
  const attempt: UsageAttempt = {
    id: randomUUID(),
    host,
    main,
    startedAt: Date.now(),
    sessionId: adapter.startId(),
  };
  const { args, model } = await adapter.interactiveArguments({
    title,
    prompt,
    attempt: attempt.id,
    cwd: main,
    sessionId: attempt.sessionId,
    env,
    daemon: false,
    pluginDir: local,
    unattended: null,
  });
  attempt.model = model;
  const ticket = await beginUsageAttempt(common, attempt);
  const layout = repositoryLayout(common);
  const capture = layout.usageCapture(attempt.id);
  const extra = await adapter.prepareUsage(attempt, layout, { resumed: false });
  const session =
    attempt.sessionId === null || extra.includes(attempt.sessionId) ? [] : adapter.sessionArguments(attempt.sessionId);
  const output = await mkdtemp(layout.startPrefix);
  overlay(env, browserOutputEnv(output));
  const child = spawn(executable, [...pin, ...extra, ...session, ...args], {
    cwd: main,
    env: hostEnv(env),
    stdio: 'inherit',
  });
  const handlers = new Map<NodeJS.Signals, () => void>();
  for (const signal of ['SIGINT', 'SIGBREAK'] as const) {
    const hold = () => {};
    handlers.set(signal, hold);
    process.on(signal, hold);
  }
  for (const signal of ['SIGTERM', 'SIGHUP'] as const) {
    const handler = () => {
      child.kill(signal);
    };
    handlers.set(signal, handler);
    process.on(signal, handler);
  }
  let finished = false;
  let warning = false;
  let verified = false;
  const observe = async () => {
    try {
      if (!verified) {
        const startedAt = Math.floor(attempt.startedAt / 1000);
        const claim = await adapter.claim(main, args.at(-1) ?? '', ticket.attempt.sessionId ?? '', startedAt);
        if (claim.kind !== 'one') return;
        if (!(await adapter.verifySession(main, claim.id, startedAt))) return;
        ticket.attempt.sessionId = claim.id;
        verified = true;
      }
      const observation = await adapter.readUsage(ticket.attempt, capture.path);
      await recordUsage(common, ticket, observation);
    } catch (error) {
      if (!warning)
        console.error(`celetis: cannot record usage: ${error instanceof Error ? error.message : String(error)}`);
      warning = true;
    }
  };
  const status = new Promise<number>((resolve, reject) => {
    child.once('error', (error) =>
      reject(new HostError(`celetis: cannot start ${host}: ${error.message}`, exits.blocked)),
    );
    child.once('exit', (code, signal) => resolve(code ?? (signal ? 128 + constants.signals[signal] : 1)));
  });
  const monitor = (async () => {
    while (!finished) {
      await observe();
      if (!finished) await Bun.sleep(1000);
    }
  })();
  try {
    return await status;
  } finally {
    finished = true;
    for (const [signal, handler] of handlers) process.off(signal, handler);
    await monitor;
    await observe();
    await rm(output, { recursive: true, force: true });
  }
}
