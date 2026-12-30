import { compareKeys } from '../lib/tracker/key.ts';
import type { SessionWork } from '../lib/workflow/workflow.ts';
import type { TimelineAttempt, TimelineIssue } from './types.ts';

export type Phase = 'define' | 'plan' | 'build' | 'verify' | 'other';
export type Piece = Readonly<{ from: number; to: number; kind: 'work' | 'wait' }>;
export type Sum = Readonly<{ known: number | null; isPart: boolean; isRunning: boolean }>;

export const HOUR = 3_600_000;
const MINUTE = 60_000;
export const WEEK_HOURS = 7 * 24;

const PHASES: Record<SessionWork, Phase> = {
  triage: 'define',
  specify: 'define',
  bug: 'define',
  plan: 'plan',
  implement: 'build',
  chore: 'build',
  hotfix: 'build',
  quick: 'build',
  verify: 'verify',
  assist: 'other',
  'accept-epic': 'other',
};
export const phaseOf = (work: SessionWork): Phase => PHASES[work];

export const endOf = (attempt: TimelineAttempt, now: number) => {
  if (attempt.state === 'running') return now;
  return Date.parse(attempt.endedAt ?? attempt.startedAt);
};

export const piecesOf = (attempt: TimelineAttempt, now: number): Piece[] => {
  const pieces: Piece[] = [];
  const add = (from: number, to: number, kind: Piece['kind']) => {
    if (to > from) pieces.push({ from, to, kind });
  };
  if (attempt.state === 'unknown') return pieces;
  let at = Date.parse(attempt.startedAt);
  for (const wait of attempt.waits ?? []) {
    const from = Date.parse(wait.from);
    const to = Date.parse(wait.to);
    add(at, from, 'work');
    add(from, to, 'wait');
    at = to;
  }
  add(at, endOf(attempt, now), 'work');
  return pieces;
};

const total = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

export const workOf = (attempt: TimelineAttempt, now: number) =>
  total(
    piecesOf(attempt, now)
      .filter((piece) => piece.kind === 'work')
      .map((piece) => piece.to - piece.from),
  );
export const waitOf = (attempt: TimelineAttempt) =>
  total((attempt.waits ?? []).map((wait) => Date.parse(wait.to) - Date.parse(wait.from)));

export const sumOf = (attempts: readonly TimelineAttempt[]): Sum => {
  const costs = attempts.flatMap((attempt) => (attempt.costUsd === null ? [] : [attempt.costUsd]));
  const known = costs.length > 0 ? total(costs) : null;
  return {
    known,
    isPart: known !== null && attempts.some((attempt) => attempt.costUsd === null && attempt.state !== 'running'),
    isRunning: attempts.some((attempt) => attempt.state === 'running'),
  };
};

export const spanText = (ms: number) => {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 1) return '<1m';
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};
export const moneyText = (usd: number | null) => {
  if (usd === null) return '–';
  return usd > 0 && usd < 0.01 ? '<$0.01' : `$${usd.toFixed(2)}`;
};
export const tokenText = (count: number) => {
  if (count >= 999_500) return `${(count / 1e6).toFixed(1)}M`;
  return count >= 1000 ? `${Math.round(count / 1000)}k` : String(count);
};
export const sumParts = ({ known, isPart, isRunning }: Sum) => {
  if (known === null) return isRunning ? { money: '', note: 'runs now' } : { money: moneyText(null), note: '' };
  return {
    money: moneyText(known),
    note: [isPart && 'in part', isRunning && 'so far'].filter(Boolean).join(', '),
  };
};
export const sumText = (sum: Sum) => {
  const { money, note } = sumParts(sum);
  return [money, note].filter(Boolean).join(' ');
};

export const waitedText = (attempts: readonly TimelineAttempt[]) => {
  const timed = attempts.filter((attempt) => attempt.state !== 'unknown');
  const isRecorded = timed.some((attempt) => attempt.waits !== null);
  if (!isRecorded) return moneyText(null);
  const waited = total(timed.map(waitOf));
  const isPart = timed.some((attempt) => attempt.waits === null && attempt.state === 'ended');
  return `${waited > 0 ? spanText(waited) : 'none'}${isPart ? ' in part' : ''}`;
};

export const costText = (attempt: TimelineAttempt) =>
  attempt.state === 'running' ? 'runs now' : moneyText(attempt.costUsd);

export const factsOf = (attempt: TimelineAttempt, now: number) => {
  const facts = attempt.start === 'resume' ? ['resumed'] : [];
  if (attempt.state === 'unknown') return [...facts, 'end not recorded', costText(attempt)];
  facts.push(`${spanText(workOf(attempt, now))} of work`);
  const waited = waitOf(attempt);
  if (waited > 0) facts.push(`${spanText(waited)} waited for you`);
  facts.push(costText(attempt));
  if (attempt.failure !== null) facts.push(`failed: ${attempt.failure}`);
  return facts;
};

export const inView = (issue: TimelineIssue, from: number, to: number, now: number) =>
  issue.attempts.filter((attempt) => {
    const start = Date.parse(attempt.startedAt);
    return start < to && (start >= from || endOf(attempt, now) > from);
  });

export const rowsOf = (issues: readonly TimelineIssue[], from: number, to: number, now: number) =>
  issues
    .flatMap((issue) => {
      const starts = inView(issue, from, to, now).map((attempt) => Date.parse(attempt.startedAt));
      return starts.length > 0 ? [{ issue, first: Math.min(...starts) }] : [];
    })
    .sort((a, b) => a.first - b.first || compareKeys(a.issue.number, b.issue.number))
    .map(({ issue }) => issue);

export const rangeOf = (end: number | null, hours: 3 | 6 | 12, now: number) => {
  const size = hours * HOUR;
  // The free part at the right keeps the now line and the running bars off the edge.
  const last = now + size * 0.04;
  const isFollowing = end === null || end >= last;
  const to = Math.max(Math.min(end ?? last, last), now - WEEK_HOURS * HOUR + size);
  return { from: to - size, to, isFollowing };
};

export const hoursOf = (issues: readonly TimelineIssue[], now: number) => {
  const start = now - WEEK_HOURS * HOUR;
  const slots = Array.from({ length: WEEK_HOURS }, () => ({ define: 0, plan: 0, build: 0, verify: 0, other: 0 }));
  for (const attempt of issues.flatMap((issue) => issue.attempts)) {
    const phase = phaseOf(attempt.work);
    for (const piece of piecesOf(attempt, now)) {
      if (piece.kind === 'wait') continue;
      for (let i = Math.max(0, Math.floor((piece.from - start) / HOUR)); i < WEEK_HOURS; i++) {
        const from = start + i * HOUR;
        if (from >= piece.to) break;
        const parts = slots[i] as Record<Phase, number>;
        parts[phase] += Math.min(from + HOUR, piece.to) - Math.max(from, piece.from);
      }
    }
  }
  return slots;
};

const STEPS = [5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440].map((minutes) => minutes * MINUTE);
export const ticksOf = (from: number, to: number, count: number) => {
  const step = STEPS.find((each) => (to - from) / each <= count) ?? 24 * HOUR;
  const zone = new Date(from).getTimezoneOffset() * MINUTE;
  const ticks: number[] = [];
  for (let at = Math.ceil((from - zone) / step) * step + zone; at < to; at += step) ticks.push(at);
  return ticks;
};

const FOLD = 10 * MINUTE;
export const foldedAxis = (attempts: readonly TimelineAttempt[], now: number) => {
  const parts: { from: number; to: number }[] = [];
  const work = attempts.flatMap((attempt) => piecesOf(attempt, now)).filter((piece) => piece.kind === 'work');
  // Points of no length: each unknown start, and the two edges, so that a wait there is a pause or has a width.
  const starts = attempts.map((attempt) => Date.parse(attempt.startedAt));
  const points = attempts
    .filter((attempt) => attempt.state === 'unknown')
    .map((attempt) => Date.parse(attempt.startedAt));
  if (attempts.length > 0)
    points.push(Math.min(...starts), Math.max(...attempts.map((attempt) => endOf(attempt, now))));
  const spans = [...work, ...points.map((at) => ({ from: at, to: at }))];
  for (const piece of spans.sort((a, b) => a.from - b.from)) {
    const last = parts.at(-1);
    if (last && piece.from - last.to < FOLD) last.to = Math.max(last.to, piece.to);
    else parts.push({ from: piece.from, to: piece.to });
  }
  const gap = parts.length > 1 ? Math.min(6, 30 / (parts.length - 1)) : 0;
  const length = total(parts.map((part) => part.to - part.from)) || 1;
  const room = 100 - gap * (parts.length - 1);
  let left = 0;
  const placed = parts.map((part) => {
    const start = left;
    left += ((part.to - part.from) / length) * room + gap;
    return { ...part, left: start };
  });
  const x = (at: number) => {
    for (const [i, part] of placed.entries()) {
      if (at < part.from) return i === 0 ? 0 : part.left - gap * 0.15;
      if (at <= part.to) return part.left + ((at - part.from) / length) * room;
    }
    return 100;
  };
  const pauses = placed.slice(1).map((part, i) => ({
    left: part.left - gap / 2,
    ms: part.from - (placed[i] as { to: number }).to,
  }));
  return { x, pauses };
};

export const longestOf = (attempts: readonly TimelineAttempt[], now: number) =>
  attempts
    .filter((attempt) => attempt.state !== 'unknown')
    .sort((a, b) => workOf(b, now) - workOf(a, now) || Date.parse(a.startedAt) - Date.parse(b.startedAt))[0];
