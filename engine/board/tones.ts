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

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function cardSign(card: Card, isMuted = false): Sign {
  const word = card.state ? capital(stateLabel(card) || 'Blocked') : card.step ? `Next: ${card.step}` : 'No step';
  return { ...toneOf(card.state, isMuted), word };
}

export function entrySign(state: QueueEntry['state'], hasError: boolean): Sign {
  if (state === 'me-gate') return sign('blocked', 'Waits for your approval');
  if (hasError || state === 'error') return sign('failed', 'Stopped');
  if (state === 'quota-wait') return sign('quota-wait', 'Waits for a usage limit');
  return state === 'starting' ? sign('starts', 'Starting') : sign('works', 'Works');
}

export const startedSign = (
  card: Card | undefined,
  state: QueueEntry['state'],
  hasError: boolean,
  isWaiting = false,
): Sign => (card?.state ? cardSign(card, isWaiting) : entrySign(state, hasError));

export function queueSign(state: 'empty' | 'running' | 'me-gate' | 'error', isBusy: boolean): Sign {
  if (isBusy) return { ...PENDING, word: 'Saving the queue' };
  if (state === 'empty') return { tone: 'neutral', icon: 'clear', word: 'Ready for work' };
  if (state === 'me-gate') return sign('blocked', 'Your approval is needed');
  return state === 'error' ? sign('failed', 'An issue of the queue stopped') : sign('works', 'The queue runs');
}

export const LANDED: Sign = { tone: 'neutral', icon: 'check', word: 'Landed' };

export function homeSign(
  row: Readonly<{ kind: 'needs' | 'failed' | 'done'; ended: Readonly<{ step: string }> | null }>,
  card: Card | undefined,
): Sign {
  if (row.kind === 'done') {
    return row.ended ? { ...LANDED, word: capital(`${row.ended.step} ended`) } : LANDED;
  }
  if (card) return cardSign(card);
  return row.kind === 'needs'
    ? { tone: 'needs', icon: 'target', word: 'Waits for your step' }
    : { tone: 'danger', icon: 'alert', word: 'Failed' };
}
