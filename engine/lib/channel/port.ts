import { type ChannelEntry, channelPlace } from '../config/core.ts';

export type ChannelComment = Readonly<{ id: number; at: string; author: string; editor: string; text: string }>;

export class ChannelError extends Error {
  constructor(
    readonly end: 'refused' | 'unclear',
    message: string,
    // The milliseconds that the server still asks for. The client then sent nothing.
    readonly wait = 0,
  ) {
    super(message);
  }
}

export type Channel = Readonly<{
  account(): Promise<string>;
  list(item: string, since: string | null): Promise<ChannelComment[]>;
  post(item: string, mention: string | null, text: string): Promise<ChannelComment>;
}>;

export type ChannelTransport = Readonly<{
  fetch(url: string, init: RequestInit): Promise<Response>;
  now(): number;
}>;

export function entryOf(entries: readonly ChannelEntry[], link: string): { entry: ChannelEntry; item: string } | null {
  const parts = /^(.*[^/])\/_workitems\/edit\/([1-9]\d*)\/?$/.exec(link);
  const place = parts && channelPlace(parts[1] as string);
  if (parts === null || place === null) return null;
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const entry = entries.find(({ url }) => {
    const own = channelPlace(url);
    return own !== null && same(own.organization, place.organization) && same(own.project, place.project);
  });
  return entry ? { entry, item: `${entry.url.replace(/\/$/, '')}/_workitems/edit/${parts[2]}` } : null;
}
