import type { Config } from '../config/core.ts';
import type { ConfigEdit, ConfigPath } from '../config/edit.ts';
import type { Finding } from './finding.ts';
import { configFile } from './wiring.ts';

export const domainsFinding = (domains: Config['domains']): Finding | null =>
  domains === undefined
    ? { kind: 'optional', subject: configFile, cause: 'no domains field; setup proposes the product areas' }
    : null;

export function domainsUpdate(
  current: unknown,
  requested: Readonly<Record<string, string>>,
): { update: readonly [ConfigPath, ConfigEdit] } | { warning: string } {
  if (current !== undefined) return { warning: `${configFile}: domains is there; setup leaves it` };
  return { update: [['domains'], requested] };
}
