import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import type { AgentChoice } from '../config/core.ts';
import { type CommandName, exits } from '../contract/contract.ts';
import { startFiles, writeAtomic } from '../state/state.ts';
import type { Step } from '../workflow/workflow.ts';
import { claude } from './claude/adapter.ts';
import { codex } from './codex/adapter.ts';
import { type Host, hosts, registry } from './names.ts';
import { opencode } from './opencode/adapter.ts';
import type { HostAdapter, SessionInput } from './types.ts';

const adapters = { claude, codex, opencode } satisfies Record<Host, HostAdapter>;

export type Need =
  | Readonly<{ kind: 'step'; step: Step }>
  | Readonly<{ kind: 'interactive' | 'dispatch' | 'landing' | 'setup'; command: CommandName }>;

export function hostAdapter(host: Host): HostAdapter {
  return adapters[host];
}

export function inAgentSession(env: NodeJS.ProcessEnv): boolean {
  return hosts.some((host) => Boolean(env[adapters[host].sessionVariable]));
}

export function browserOutputEnv(folder: string): Readonly<Record<'PLAYWRIGHT_MCP_OUTPUT_DIR', string>> {
  return { PLAYWRIGHT_MCP_OUTPUT_DIR: join(folder, 'playwright-mcp') };
}

export async function writeSessionEnv(host: Host, folder: string, { plugin, stepText }: SessionInput): Promise<void> {
  const adapter = adapters[host];
  const env = await adapter.sessionEnv({
    plugin,
    step: stepText === null ? null : { folder, text: stepText },
    env: adapter.stepEnv(process.env),
  });
  await writeAtomic(startFiles(folder).env, `${JSON.stringify({ ...env, ...browserOutputEnv(folder) })}\n`, {
    mode: 0o600,
  });
}

export function canRun(host: Host, need: Need): boolean {
  const { capability } = adapters[host];
  if (need.kind !== 'step') return capability[need.kind];
  return capability.steps === 'all' || capability.steps.includes(need.step);
}

export function requireCan(host: Host, need: Need, prefix: 'celetis' | 'daemon'): void {
  if (canRun(host, need)) return;
  const able = hosts.filter((each) => canRun(each, need));
  const steps = adapters[host].capability.steps;
  const runs = steps === 'all' ? 'every step' : `only the step${steps.length === 1 ? '' : 's'} ${steps.join(', ')}`;
  const others = able.map((each) => `--agent ${each}`).join(' or ');
  throw new HostError(
    need.kind === 'step'
      ? `${prefix}: ${host} cannot run the step ${need.step}; in this version ${registry[host].short} runs ${runs}. Start the step with ${others}.`
      : `${prefix}: ${host} cannot run ${need.command}; in this version ${registry[host].short} runs ${runs}. Use ${others}.`,
    exits.prerequisite,
  );
}

export function capableOrder(
  order: readonly Host[],
  need: Need,
  wired: readonly Host[],
  preferred?: Host,
): readonly Host[] {
  const capable = order.filter((host) => host === preferred || (canRun(host, need) && wired.includes(host)));
  return capable.length ? capable : order;
}

export function startChoice(
  choice: AgentChoice,
  order: readonly Host[],
  need: Need,
  wired: readonly Host[],
  preferred?: Host,
): AgentChoice {
  if (choice.kind === 'explicit') return choice;
  const refused =
    preferred !== undefined && order.includes(preferred) && !wired.includes(preferred)
      ? preferred
      : order.some((host) => canRun(host, need) && wired.includes(host))
        ? undefined
        : order[0];
  return refused === undefined ? choice : { kind: 'explicit', host: refused };
}
