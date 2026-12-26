import { createHash } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { decode, engineReader, readConfig, readSnapshot } from '../config/config.ts';
import {
  type AgentOrder,
  agentOrderLine,
  agentOrderList,
  ConfigError,
  configSchema,
  formatConfigError,
  type Host,
  parseConfigText,
  sourceValue,
} from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { hostChoices } from '../host/names.ts';
import { orderVersion } from '../state/fields.ts';
import { repositoryLayout, withLock, writeAtomic } from '../state/state.ts';

export class AgentOrderConflict extends Error {
  constructor(readonly latest: AgentOrder) {
    super('agents: the order changed; read the current order and try again');
  }
}

export const localOrderFile = '.celetis.local.yaml';

type Checkout = Readonly<{ main: string; common: string }>;

export const localOrder = z.strictObject({
  schema: z.int().min(1).max(configSchema),
  agents: z.strictObject({ order: agentOrderList }).optional(),
});

function localError(issue: z.core.$ZodIssue): ConfigError {
  const path = issue.path.map(String);
  if (issue.code === 'unrecognized_keys') return new ConfigError([...path, issue.keys[0] ?? ''], 'unknown field');
  if (path[0] === 'schema') return new ConfigError(['schema'], `need an integer from 1 to ${configSchema}`);
  if (path[0] === 'agents' && path[1] === 'order') return new ConfigError(['agents', 'order'], agentOrderLine);
  return new ConfigError(path, 'need an object');
}

export function readLocalOrder(main: string): readonly Host[] | null {
  const path = join(main, localOrderFile);
  try {
    let bytes: Uint8Array;
    try {
      bytes = readSnapshot(path);
    } catch (error) {
      if (error instanceof ConfigError && error.ioCode === 'ENOENT') return null;
      throw error;
    }
    const found = localOrder.safeParse(sourceValue(parseConfigText(decode(bytes))));
    if (!found.success) {
      const { issues } = found.error;
      throw localError(issues.find((issue) => issue.code === 'unrecognized_keys') ?? (issues[0] as z.core.$ZodIssue));
    }
    return found.data.agents ? Object.freeze(found.data.agents.order) : null;
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    throw new HostError(
      `agents: ${path}: ${error.field}: ${error.message}`,
      error.ioCode ? exits.blocked : exits.usage,
    );
  }
}

async function readTeamOrder(main: string): Promise<readonly Host[]> {
  try {
    return readConfig(main).agents.order;
  } catch (error) {
    if (error instanceof ConfigError)
      throw new HostError(formatConfigError(main, error, await engineReader(main)), exits.usage);
    throw error;
  }
}

export function validateAgentOrder(value: unknown): readonly Host[] {
  const found = agentOrderList.safeParse(value);
  if (!found.success)
    throw new HostError(`agents: order must be a nonempty, unique list of ${hostChoices}`, exits.usage);
  return Object.freeze(found.data);
}

export function effectiveOrder(order: readonly Host[], preferred: Host | undefined): readonly Host[] {
  if (preferred === undefined || !order.includes(preferred)) return order;
  return [preferred, ...order.filter((host) => host !== preferred)];
}

function versioned(order: readonly Host[]): AgentOrder {
  const version = createHash('sha256')
    .update(`${JSON.stringify({ schema: 1, order })}\n`)
    .digest('hex');
  return Object.freeze({ schema: 1, order, version });
}

export async function readAgentOrder(main: string): Promise<AgentOrder> {
  const team = await readTeamOrder(main);
  return versioned(readLocalOrder(main) ?? team);
}

export async function readWiredHosts(main: string): Promise<readonly Host[]> {
  try {
    return readConfig(main).agents.order;
  } catch {
    return [];
  }
}

export async function replaceAgentOrder(
  checkout: Checkout,
  order: unknown,
  expectedVersion: string,
): Promise<AgentOrder> {
  const validated = validateAgentOrder(order);
  if (typeof expectedVersion !== 'string' || !orderVersion.test(expectedVersion))
    throw new HostError('agents: expectedVersion must be an order version', exits.usage);
  return withLock(repositoryLayout(checkout.common).agentsLock, async () => {
    const previous = await readAgentOrder(checkout.main);
    const next = versioned(validated);
    if (previous.version === next.version) return previous;
    if (previous.version !== expectedVersion) throw new AgentOrderConflict(previous);
    const path = join(checkout.main, localOrderFile);
    await writeAtomic(path, `schema: ${configSchema}\nagents:\n  order: [${validated.join(', ')}]\n`, {
      mode: 0o644,
      check: async () => {
        if ((await readAgentOrder(checkout.main)).version !== previous.version)
          throw new HostError(`agents: ${path}: the content changed during the write`, exits.prerequisite);
      },
    });
    return next;
  });
}

export async function removeLocalOrder(main: string): Promise<boolean> {
  if (readLocalOrder(main) === null) return false;
  await rm(join(main, localOrderFile));
  return true;
}
