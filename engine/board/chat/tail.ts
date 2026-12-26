import type { ChatEntry } from '../types.ts';

export type Starts = ReadonlyMap<string, number>;
type Held = Readonly<{ entries: readonly ChatEntry[]; revision: string | null }>;

const REVISIONS = 32;

export function nextStarts(starts: Starts, revision: string, from: number): Starts {
  return new Map(
    [...starts, [revision, from] as const].slice(-REVISIONS).map(([each, start]) => [each, Math.min(start, from)]),
  );
}

export function mergeTail(
  held: Held,
  asked: string | null,
  chat: { revision: string; from?: number; entries: ChatEntry[] | null } | null,
): Held {
  if (!chat?.entries) return held;
  if (chat.from === undefined) return { entries: chat.entries, revision: chat.revision };
  if (held.revision !== asked) return held;
  return { entries: [...held.entries.slice(0, chat.from), ...chat.entries], revision: chat.revision };
}
