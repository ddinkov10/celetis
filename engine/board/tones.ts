import type { QueueEntry } from '../lib/queue/types.ts';
import type { Card } from './types.ts';
import { stateLabel } from './view.ts';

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
  ['paused', { tone: 'neutral', icon: 'aside' }],
  ['stopping', { tone: 'neutral', icon: 'stop' }],
  ['quota-wait', { tone: 'neutral', icon: 'clock' }],
  ['slot-wait', { tone: 'neutral', icon: 'clock' }],
]);

const PENDING: Entry = { tone: 'neutral', icon: 'pending' };

export function toneOf(state: string | null, isMuted: boolean): Entry {
  const entry = TABLE.get(state ?? '') ?? PENDING;
  return isMuted ? { tone: 'neutral', icon: entry.icon } : entry;
}

export type Sign = Readonly<{ tone: Tone; icon: string; word: string }>;

const sign = (state: string, word: string): Sign => ({ ...toneOf(state, false), word });

export function entrySign(state: QueueEntry['state'], hasError: boolean): Sign {
  if (state === 'me-gate') return sign('blocked', 'Waiting for approval');
  if (hasError || state === 'error') return sign('failed', 'Stopped');
  if (state === 'quota-wait') return sign('quota-wait', 'Waiting for quota');
  return state === 'starting' ? sign('starts', 'Starting') : sign('works', 'Running');
}

export function queueSign(state: 'empty' | 'running' | 'me-gate' | 'error', isBusy: boolean): Sign {
  if (isBusy) return { ...PENDING, word: 'Saving the queue' };
  if (state === 'empty') return { tone: 'neutral', icon: 'clear', word: 'Ready for work' };
  if (state === 'me-gate') return sign('blocked', 'Your approval is needed');
  return state === 'error' ? sign('failed', 'An issue of the queue stopped') : sign('works', 'The queue runs');
}

export function homeSign(
  row: Readonly<{ kind: 'needs' | 'failed' | 'done'; ended: Readonly<{ step: string }> | null }>,
  card: Card | undefined,
): Sign {
  const upper = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
  if (row.kind === 'done') {
    return { tone: 'neutral', icon: 'check', word: row.ended ? upper(`${row.ended.step} ended`) : 'Landed' };
  }
  const label = card && stateLabel(card);
  return row.kind === 'needs'
    ? { tone: 'needs', icon: 'target', word: upper(label || card?.reason || 'Waits for your step') }
    : { tone: 'danger', icon: 'alert', word: upper(card?.failure?.label || label || 'The run failed') };
}
