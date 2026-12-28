import { grammar } from '../tracker/grammar.ts';
import type { IssueKey } from '../tracker/key.ts';
import { command, type Decision, type Stop } from '../workflow/workflow.ts';
import type { ActKind } from './types.ts';

export type Observed = Readonly<
  | { kind: 'observed'; reason: 'dirty'; path: string }
  | { kind: 'observed'; reason: 'unread-tree'; path: string; cause: string }
  | { kind: 'observed'; reason: 'landing' }
  | { kind: 'observed'; reason: 'unreadable' }
>;
export type TreeStop = Extract<Observed, { reason: 'dirty' | 'unread-tree' }>;
export type Next = Decision | Observed;
type Described = {
  line: string;
  row: {
    state: 'ready' | 'blocked' | 'held' | 'done';
    reason: string | null;
    act: string | null;
    actKind: ActKind | null;
  } | null;
};

function describeObserved(n: IssueKey, next: Observed): Described {
  switch (next.reason) {
    case 'dirty':
      return { line: `stop the working tree is dirty: ${next.path}; commit or stash first`, row: null };
    case 'unread-tree':
      return {
        line: `stop cannot read the working tree: ${next.path}: ${next.cause}; repair or remove it first`,
        row: {
          state: 'blocked',
          reason: 'cannot read the working tree',
          act: `Repair or remove the worktree ${next.path}: ${next.cause}`,
          actKind: 'sentence',
        },
      };
    case 'landing':
      return {
        line: `stop the landing of #${n} runs; wait until celetis --agent <host> land ends`,
        row: null,
      };
    case 'unreadable':
      return { line: `stop cannot read #${n} from ${grammar().tracker}`, row: null };
  }
}

const humanStepActs = {
  evidence:
    'Add ready-for-human, do the act of the latest ## Before landing comment, report it in a ## Human steps done comment, then remove the label.',
  report: 'Post a ## Human steps done comment that reports each act of the latest ## Before landing comment.',
  removal: 'Add ready-for-human, then remove it: the removal confirms the ## Human steps done report.',
} as const;

function describeStop(n: IssueKey, next: Stop): Described {
  const blocked = (head: string, reason: string, act: string, actKind: ActKind = 'sentence'): Described => ({
    line: `stop #${n} ${head}. ${act}`,
    row: { state: 'blocked', reason, act, actKind },
  });
  const kept = (head: string, reason: string, act: string): Described => ({
    line: `stop #${n} ${head}. ${act}`,
    row: { state: 'held', reason, act, actKind: 'sentence' },
  });
  switch (next.reason) {
    case 'wontfix':
      return { line: `stop #${n} is closed as wontfix.`, row: null };
    case 'finished':
      return { line: `stop #${n} is finished.`, row: { state: 'done', reason: null, act: null, actKind: null } };
    case 'deferred':
      return blocked(
        'is deferred',
        'deferred by you',
        `Run celetis --agent <host> issue ${n} undefer to bring it back.`,
        'undefer',
      );
    case 'needs-info':
      return blocked('needs info', 'needs info', 'Answer the questions on the issue, then remove the label.');
    case 'ready-for-human':
      return blocked(
        'is ready-for-human',
        next.variant === 'landing-refused' ? 'landing refused' : 'ready for your step',
        next.variant === 'landing-refused'
          ? 'Do the human step (e.g. the hotfix ship checklist), then remove the label.'
          : 'Read the latest ## Stopped or ## Before landing comment, do its act, then remove the label.',
      );
    case 'human-step':
      return blocked('has an open human step', 'human step open', humanStepActs[next.variant]);
    case 'land-by-hand':
      return blocked(
        'waits for a landing by hand',
        'land by hand',
        `Run celetis --agent <host> land ${n} '<subject>' in your own shell, from the main checkout.`,
        'land',
      );
    case 'held':
      return kept('is held', 'held', 'Land or discard it on the board.');
    case 'released':
      return kept('is released and not landed', 'released', 'Press Land on the board again.');
    case 'epic':
      return { line: `stop #${n} is an epic. Each child runs its own flow.`, row: null };
    case 'epic-waits':
      return {
        line: `stop #${n} waits for its acceptance: ${next.why}; run /celetis:accept-epic #${n}`,
        row: { state: 'blocked', reason: 'waits for its acceptance', act: 'Accept', actKind: 'accept' },
      };
    case 'several-lanes':
      return blocked(
        `has several lane labels (${next.labels.join(' ')})`,
        'several lane labels',
        'Keep one lane label and remove the others.',
      );
  }
}

export function describe(n: IssueKey, next: Next): Described {
  switch (next.kind) {
    case 'run':
      return {
        line: `run /celetis:${command(next.step)} #${n}`,
        row: { state: 'ready', reason: null, act: null, actKind: null },
      };
    case 'observed':
      return describeObserved(n, next);
    case 'stop':
      return describeStop(n, next);
  }
}

export function lineOf(n: IssueKey, next: Next): string {
  return describe(n, next).line;
}
