import { azureSetup } from '../channel/azure.ts';
import type { ChannelTransport } from '../channel/channel.ts';
import { type ChannelEntry, printable } from '../config/core.ts';
import type { Finding } from './finding.ts';

export async function readChannels(
  entries: readonly ChannelEntry[],
  key: string | undefined,
  transport: ChannelTransport,
): Promise<{ lines: string[]; findings: Finding[] }> {
  const lines: string[] = [];
  const findings: Finding[] = [];
  const optional = (subject: string, cause: string) => findings.push({ kind: 'optional', subject, cause });
  const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

  const [first] = entries;
  if (first === undefined) return { lines, findings };
  try {
    const { id, name } = await azureSetup(first, key, transport).account();
    lines.push(`setup: channel: account of the key: ${printable(id)}`);
    if (name === '') optional('channels', 'the account of the key has no name');
    for (const entry of entries) {
      try {
        await azureSetup(entry, key, transport).project();
      } catch (error) {
        optional(`channel ${printable(entry.name)}`, `cannot read its project: ${reason(error)}`);
      }
    }
  } catch (error) {
    optional('channels', reason(error));
  }
  for (const { name, account } of entries)
    lines.push(
      `setup: channel: ${printable(name)}: account ${account === undefined ? 'of the key' : printable(account)}`,
    );
  return { lines, findings };
}
