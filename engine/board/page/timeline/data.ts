import { useQuery } from '@tanstack/react-query';
import { clock } from '../../view.ts';

export type Child = { name: string; model: string | null; start: number; end: number; tokens: number };
export type Attempt = {
  id: string;
  step: string;
  start: 'new' | 'resume';
  host: string;
  model: string | null;
  effort: string | null;
  from: number;
  to: number | null;
  outcome: string | null;
  cause: string | null;
  cost: number | null;
  tokens: number | null;
  waits: [number, number][];
  children: Child[];
};
export type IssueRuns = { number: string; title: string; closed: boolean; attempts: Attempt[] };
export type Runs = { now: number; issues: IssueRuns[] };

export const HOUR = 3600e3;
export const RANGES = [
  { value: '24', text: '24 hours' },
  { value: '72', text: '3 days' },
  { value: '168', text: '7 days' },
] as const;
export type Range = (typeof RANGES)[number]['value'];

export const useRuns = () =>
  useQuery({
    queryKey: ['timelines'],
    queryFn: async (): Promise<Runs> => (await fetch('/api/timelines')).json() as Promise<Runs>,
  }).data;

export const span = (ms: number) => {
  const minutes = Math.round(ms / 60e3);
  if (minutes < 1) return '<1m';
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};
export const money = (cost: number | null) => (cost === null ? '–' : `$${cost.toFixed(2)}`);
export const tokens = (count: number) =>
  count >= 1e6 ? `${(count / 1e6).toFixed(1)}M` : count >= 1e3 ? `${Math.round(count / 1e3)}k` : String(count);
export const when = (at: number, withDate = false) => clock(new Date(at).toISOString(), withDate);

export const endOf = (attempt: Attempt, now: number) => attempt.to ?? now;
export const waitOf = (attempt: Attempt) => attempt.waits.reduce((sum, [a, b]) => sum + b - a, 0);
export const workOf = (attempt: Attempt, now: number) => endOf(attempt, now) - attempt.from - waitOf(attempt);
export const costOf = (attempts: Attempt[]) =>
  attempts.some((each) => each.cost !== null) ? attempts.reduce((sum, each) => sum + (each.cost ?? 0), 0) : null;
export const sumWork = (attempts: Attempt[], now: number) => attempts.reduce((sum, each) => sum + workOf(each, now), 0);

export type Kind = 'work' | 'wait' | 'now' | 'failed';
export type Piece = { from: number; to: number; kind: Kind; attempt: Attempt };
export const piecesOf = (attempt: Attempt, now: number): Piece[] => {
  const kind: Kind = attempt.to === null ? 'now' : attempt.outcome === 'failed' ? 'failed' : 'work';
  const pieces: Piece[] = [];
  let at = attempt.from;
  for (const [from, to] of attempt.waits) {
    if (from > at) pieces.push({ from: at, to: from, kind, attempt });
    pieces.push({ from, to, kind: 'wait', attempt });
    at = to;
  }
  if (endOf(attempt, now) > at) pieces.push({ from: at, to: endOf(attempt, now), kind, attempt });
  return pieces;
};
export const FILL: Record<Kind, string> = {
  work: 'bg-muted-foreground',
  now: 'bg-working',
  failed: 'bg-destructive',
  wait: 'border border-border-strong bg-transparent',
};

const NICE = [5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440].map((minutes) => minutes * 60e3);
export const ticksOf = (from: number, to: number, count: number) => {
  const step = NICE.find((each) => (to - from) / each <= count) ?? NICE.at(-1) ?? HOUR;
  const zone = new Date(from).getTimezoneOffset() * 60e3;
  const ticks: number[] = [];
  for (let at = Math.ceil((from - zone) / step) * step + zone; at < to; at += step) ticks.push(at);
  return ticks;
};
export const tickText = (at: number) => (when(at) === '00:00' ? when(at, true).slice(0, -6) : when(at));

export const inRange = (runs: Runs, hours: number) => {
  const from = runs.now - hours * HOUR;
  return runs.issues
    .filter((issue) => issue.attempts.some((each) => endOf(each, runs.now) > from))
    .sort((a, b) => (b.attempts[0]?.from ?? 0) - (a.attempts[0]?.from ?? 0));
};
export const attemptsSince = (issue: IssueRuns, from: number, now: number) =>
  issue.attempts.filter((each) => endOf(each, now) > from);
export const plain = (title: string) => title.replace(/^Intent: /, '');
export const factLine = (attempt: Attempt, now: number) =>
  [
    attempt.start === 'resume' ? `${attempt.step} (resumed)` : attempt.step,
    `${span(workOf(attempt, now))} of work`,
    waitOf(attempt) > 0 && `${span(waitOf(attempt))} waited for you`,
    attempt.to === null ? 'runs now' : money(attempt.cost),
  ]
    .filter(Boolean)
    .join(', ');

export type Phase = 'define' | 'plan' | 'build' | 'verify' | 'other';
const PHASES: Record<string, Phase> = {
  triage: 'define', specify: 'define', bug: 'define', plan: 'plan', implement: 'build', chore: 'build', hotfix: 'build', verify: 'verify',
};
export const phaseOf = (step: string): Phase => PHASES[step] ?? 'other';
export const PHASE_FILL: Record<Phase, string> = {
  define: 'bg-(--step-define) text-(--step-define-on)',
  plan: 'bg-(--step-plan) text-(--step-plan-on)',
  build: 'bg-(--step-build) text-(--step-build-on)',
  verify: 'bg-(--step-verify) text-(--step-verify-on)',
  other: 'bg-muted-foreground text-background',
};
export const between = (issue: IssueRuns, from: number, to: number, now: number) =>
  issue.attempts.filter((each) => each.from < to && endOf(each, now) > from);
