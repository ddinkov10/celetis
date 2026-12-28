import type { Cause, FailureError } from '../failure/failure.ts';
import type { Host } from '../host/names.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { RowSource, StartPair } from '../workflow/effort.ts';
import type { Lane, SessionWork, Step } from '../workflow/workflow.ts';

export type Pull = {
  number: number;
  url: string;
  draft: boolean;
  checks: string | null;
  review: string | null;
};
export type ParentEpic = { number: IssueKey; title: string };
export type HoldBlocker = Readonly<{ ref: string; title: string }>;
export type RowHold = Readonly<{
  text: string;
  reason: string | null;
  open: readonly HoldBlocker[];
  closed: readonly HoldBlocker[];
}> &
  Readonly<{ place: 'act'; group: null } | { place: 'waiting'; group: string }>;
export type HeldView = Readonly<{
  state: 'held' | 'released';
  head: string;
  patch: string;
  subject: string;
  tip: string | null;
}>;
export type RowFailure = Readonly<{
  cause: Cause;
  detail: string;
  host: Host;
  work: SessionWork;
  error: FailureError | null;
}>;
export type ActKind = 'sentence' | 'accept' | 'land' | 'undefer' | 'resume';
export type IssueRow = {
  number: IssueKey;
  title: string;
  url: string;
  domains: readonly string[];
  type: Lane | null;
  state: 'ready' | 'starting' | 'aside' | 'stuck' | 'dirty' | 'blocked' | 'held';
  step: Step | null;
  started: boolean;
  urgent: boolean;
  createdAt: string;
  comments: number | null;
  updatedAt: string;
  path?: string;
  reason: string | null;
  act: string | null;
  actKind: ActKind | null;
  effort: StartPair<RowSource> | null;
  epic: ParentEpic | null;
  epicWait: Readonly<{ why: string; closed: number; total: number }> | null;
  pr: Pull | null;
  held: HeldView | null;
  holdable: boolean;
  rowHold: RowHold | null;
  failure: RowFailure | null;
};
