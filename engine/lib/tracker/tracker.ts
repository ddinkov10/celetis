import type { Label } from '../contract/contract.ts';
import type { EpicChild, EpicForms } from '../epic/schemas.ts';
import type { Entry, EpicSnapshot, IssueData } from '../workflow/workflow.ts';
import type { IssueKey } from './key.ts';
import type { Priority } from './priority.ts';

export type Issue = Readonly<{
  key: IssueKey;
  title: string;
  url: string;
  parent: IssueKey | null;
  state: 'open' | 'closed';
  labels: readonly string[];
  body: string | null;
  comments: number | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  pull: boolean;
  blockerCount: number | null;
  openBlockerCount: number | null;
  priority: Priority | null;
}>;

export type Edit = Readonly<{
  body?: string;
  state?: 'closed';
  state_reason?: 'completed' | 'not_planned';
}>;

type Comment = Extract<Entry, { kind: 'comment' }>;
export type Authored = Exclude<Entry, Comment> | Readonly<Omit<Comment, 'own'> & { author: string | null }>;
export type Parent = Readonly<{ key: IssueKey; url: string }>;
export type Child = Readonly<{ key: IssueKey; title: string; url: string; state: 'open' | 'closed' }>;
export type Blocker = Readonly<{
  key: IssueKey | null;
  ref: string;
  title: string;
  url: string;
  state: 'open' | 'closed';
}>;
export type NewLabel = Readonly<{ name: string; description: string; color: string }>;
export type NewIssue = Readonly<{ title: string; body: string; labels: readonly Label[] }>;
export type IssueFile = Readonly<{ hash: string; bytes: Uint8Array | null }>;

export type LeftSteps = Readonly<{ add: readonly string[]; remove: readonly string[]; close: boolean }>;

export type KeptTimelines = Map<string, Readonly<{ version: string; readAt: number; entries: readonly Entry[] }>>;

export type Tracker = Readonly<{
  name: string;
  forms: EpicForms;
  project(): Promise<string>;
  read(n: IssueKey): Promise<Readonly<{ issue: Issue; data: IssueData }>>;
  issue(n: IssueKey): Promise<Issue>;
  issues(state: Issue['state'] | 'all', label?: string): Promise<readonly Issue[]>;
  history(n: IssueKey): Promise<readonly Authored[]>;
  files(n: IssueKey, limit: number, total: number): Promise<readonly IssueFile[]>;
  children(n: IssueKey): Promise<readonly Child[]>;
  link(epic: IssueKey, child: IssueKey): Promise<void>;
  blockers(n: IssueKey): Promise<readonly Blocker[]>;
  addBlocker(n: IssueKey, blocker: IssueKey): Promise<void>;
  removeBlocker(n: IssueKey, blocker: IssueKey): Promise<void>;
  setPriority(n: IssueKey, level: Priority | null): Promise<'field' | 'option' | null>;
  priorityOptions?(): Promise<readonly string[] | null>;
  createPriorityField?(): Promise<void>;
  timelines(issues: readonly Issue[], kept?: KeptTimelines): Promise<ReadonlyMap<IssueKey, readonly Entry[]>>;
  epicChildren(n: IssueKey): Promise<readonly EpicChild[]>;
  epic(n: IssueKey, children?: readonly EpicChild[]): Promise<EpicSnapshot>;
  parent(n: IssueKey): Promise<Parent>;
  labels(): Promise<readonly string[]>;
  createLabel(fields: NewLabel): Promise<boolean>;
  createIssue(fields: NewIssue): Promise<Issue>;
  comment(n: IssueKey, text: string): Promise<void>;
  commentIssue(n: IssueKey, file: string, attachments: readonly string[]): Promise<string>;
  addLabels(n: IssueKey, names: readonly string[]): Promise<void>;
  removeLabel(n: IssueKey, name: string): Promise<void>;
  edit(n: IssueKey, fields: Edit): Promise<void>;
  start(n: IssueKey): Promise<void>;
  byHand?(left: LeftSteps): Promise<string>;
  pull(command: string): Promise<void>;
  synced<T>(command: string, work: () => Promise<T>): Promise<T>;
  sync(): Promise<boolean>;
  stderr(): string;
}>;

type TrackerFailure = Readonly<{
  text: string;
  stderr: string | null;
  notFound: boolean;
  refused: boolean;
  uncertain: boolean;
  missing: IssueKey | null;
  untrusted?: boolean;
}>;

export class TrackerError extends Error {
  readonly text: string;
  readonly stderr: string | null;
  readonly notFound: boolean;
  readonly refused: boolean;
  readonly uncertain: boolean;
  readonly missing: IssueKey | null;
  readonly untrusted: boolean;

  constructor(message: string, failure: TrackerFailure) {
    super(message);
    this.text = failure.text;
    this.stderr = failure.stderr;
    this.notFound = failure.notFound;
    this.refused = failure.refused;
    this.uncertain = failure.uncertain;
    this.missing = failure.missing;
    this.untrusted = failure.untrusted ?? false;
  }
}

export function noParent(n: IssueKey): TrackerError {
  const text = `#${n} has no parent`;
  return new TrackerError(text, {
    text,
    stderr: null,
    notFound: true,
    refused: true,
    uncertain: false,
    missing: null,
  });
}

export function owned(history: readonly Authored[], self: string | null): Entry[] {
  return history.map((entry) =>
    entry.kind === 'comment'
      ? { kind: entry.kind, id: entry.id, at: entry.at, body: entry.body, own: self !== null && entry.author === self }
      : entry,
  );
}

export function issueData(issue: Issue, history: readonly Entry[]): IssueData {
  return { state: issue.state, labels: issue.labels, body: issue.body, history };
}
