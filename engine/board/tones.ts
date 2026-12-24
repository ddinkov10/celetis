export type Tone = 'needs' | 'working' | 'danger' | 'caution' | 'neutral';

type Entry = Readonly<{ tone: Tone; icon: string }>;

const TABLE: ReadonlyMap<string, Entry> = new Map<string, Entry>([
  ['waits', { tone: 'needs', icon: 'target' }],
  ['blocked', { tone: 'needs', icon: 'person' }],
  ['works', { tone: 'working', icon: 'works' }],
  ['starts', { tone: 'working', icon: 'works' }],
  ['failed', { tone: 'danger', icon: 'alert' }],
  ['no-progress', { tone: 'danger', icon: 'alert' }],
  ['dirty-tree', { tone: 'caution', icon: 'diff' }],
  ['set-aside', { tone: 'neutral', icon: 'aside' }],
  ['stopping', { tone: 'neutral', icon: 'stop' }],
  ['quota-wait', { tone: 'neutral', icon: 'clock' }],
  ['slot-wait', { tone: 'neutral', icon: 'clock' }],
]);

const PENDING: Entry = { tone: 'neutral', icon: 'pending' };

export function toneOf(state: string | null, isMuted: boolean): Entry {
  const entry = TABLE.get(state ?? '') ?? PENDING;
  return isMuted ? { tone: 'neutral', icon: entry.icon } : entry;
}
