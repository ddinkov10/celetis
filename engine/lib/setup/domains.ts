import type { ConfigEdit, ConfigPath } from '../config/edit.ts';
import { configFile } from './wiring.ts';

export function domainsUpdate(
  current: unknown,
  requested: Readonly<Record<string, string>>,
): { update: readonly [ConfigPath, ConfigEdit] } | { warning: string } {
  if (current !== undefined) return { warning: `${configFile}: domains is there; setup leaves it` };
  return { update: [['domains'], requested] };
}
