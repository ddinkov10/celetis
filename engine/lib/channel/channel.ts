import type { ChannelEntry } from '../config/core.ts';
import type { IssueData } from '../workflow/workflow.ts';
import { azureChannel } from './azure.ts';
import { type Channel, type ChannelTransport, entryOf } from './port.ts';

export { type Channel, type ChannelComment, ChannelError, type ChannelTransport, entryOf } from './port.ts';

export const channelOf = (entry: ChannelEntry, key: string | undefined, transport: ChannelTransport): Channel =>
  azureChannel(entry, key, transport);

export const channelAt = (
  { entry, name }: Readonly<{ entry: string; name: string }>,
  key: string | undefined,
  transport: ChannelTransport,
): Channel => channelOf({ kind: 'azure-boards', url: entry, name }, key, transport);

export function linkIn(history: IssueData['history']): string | null {
  for (const entry of history.toReversed()) {
    if (entry.kind !== 'comment') continue;
    const link = /^Channel: (.+)$/.exec((entry.body.split('\n', 1)[0] ?? '').trimEnd())?.[1];
    if (link) return link === 'none' ? null : link;
  }
  return null;
}

export function placeIn(
  entries: readonly ChannelEntry[] | undefined,
  history: IssueData['history'],
): ReturnType<typeof entryOf> {
  const link = linkIn(history);
  return link === null || !entries ? null : entryOf(entries, link);
}
