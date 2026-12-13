import { z } from 'zod';
import type { Entry } from '../capability/dispatch-record.ts';

export class StateError extends Error {}

const commit = z.string().min(1);
export const taskState = z.strictObject({
  base: commit,
  start: commit,
  reviewed: commit.nullable(),
  findings: z.string().min(1).nullable(),
});
export type TaskState = z.infer<typeof taskState>;

export const begin = (base: string): TaskState => ({ base, start: base, reviewed: null, findings: null });

export const packaged = (state: TaskState, head: string): TaskState => ({ ...state, reviewed: head });

export function answered(state: TaskState, findings: string): TaskState {
  if (state.reviewed === null) throw new StateError('findings need a review package: the task has none');
  return { ...state, start: state.reviewed, findings };
}

export type Cause =
  | { kind: 'start' }
  | { kind: 'gate'; name: string; log: string }
  | { kind: 'findings'; file: string }
  | { kind: 'lost-findings' }
  | { kind: 'blocked' };

export function causeOf(entries: readonly Entry[], findings: string | null): Cause {
  const adverse = entries.findLast(
    (entry) => (entry.kind === 'gate' && entry.result === 'fail') || entry.kind === 'review',
  );
  if (adverse?.kind === 'gate') return { kind: 'gate', name: adverse.name, log: adverse.report };
  if (adverse?.kind === 'review' && adverse.result === 'blocked') return { kind: 'blocked' };
  if (findings !== null) return { kind: 'findings', file: findings };
  return { kind: adverse ? 'lost-findings' : 'start' };
}
