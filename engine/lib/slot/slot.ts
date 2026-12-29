import type { TerminalStatus } from '../terminal/types.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type Lane, lanes, type SlotWork, type Step } from '../workflow/workflow.ts';

export const HOLD_MS = 15_000;

export type Holding = 'works' | 'waits-for-you';

export function classify(status: TerminalStatus | null, held: boolean, statusMs: number | null, now: number): Holding {
  if (held || status === null || status === 'working' || statusMs === null) return 'works';
  return now - statusMs < HOLD_MS ? 'works' : 'waits-for-you';
}

export type Why = 'next' | 'run' | 'queue' | 'resume';

export type Waiter = Readonly<{
  id: string;
  issue: IssueKey;
  step: SlotWork | null;
  why: Why;
  at: number;
  next: boolean;
}>;
export type Shown = Waiter & Readonly<{ step: SlotWork }>;

export const reasonOf: Record<Why, string> = {
  next: 'Next step of an issue in progress',
  run: 'You pressed Run',
  queue: 'From the queue',
  resume: 'Resume',
};

export function inLine(waiters: readonly Waiter[]): Waiter[] {
  return [...waiters].sort(
    (a, b) => Number(b.next) - Number(a.next) || a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

export function admit(holders: number, line: readonly Waiter[], max: number): string[] {
  return inLine(line)
    .slice(0, Math.max(max - holders, 0))
    .map((waiter) => waiter.id);
}

export function isNextStep(lane: Lane | null, step: Step): boolean {
  return lane !== null && step !== 'triage' && step !== lanes[lane].steps[0];
}
