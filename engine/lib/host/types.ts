import type { AttemptUse } from '../attempt/attempt.ts';
import type { Failures, RetryEntry } from '../failure/failure.ts';
import type { RepositoryLayout } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { Level, StartPair } from '../workflow/effort.ts';
import type { Step } from '../workflow/workflow.ts';
import type { ObservedUsage, UsageAttempt } from './usage.ts';

export type Claim = { kind: 'none' } | { kind: 'one'; id: string } | { kind: 'many' };
export type StepStart = Readonly<{
  issue: IssueKey;
  step: Step;
  cwd: string;
  start: StartPair;
  stepText: () => Promise<string>;
  noDialog: boolean;
  sessionId: string | null;
  pluginDir: string | null;
}>;
export type StepArguments = { args: string[]; applied: Level; model: string | null };
export type InteractiveStart = Readonly<{
  title: string;
  prompt: string;
  attempt: string;
  cwd: string;
  sessionId: string | null;
  env: NodeJS.ProcessEnv;
  daemon: boolean;
  pluginDir: string | null;
  mode: 'user' | 'auto';
  stepText: string | null;
}>;
// `mode` is the permission mode that the host got. A host with no such option leaves it out.
export type InteractiveArguments = { args: string[]; model: string | null; mode?: 'user' | 'auto' };
export type Capability = Readonly<{
  steps: 'all' | readonly Step[];
  interactive: boolean;
  dispatch: boolean;
  landing: boolean;
  setup: boolean;
}>;
export type SessionInput = Readonly<{ plugin: () => Promise<string>; stepText: (() => Promise<string>) | null }>;
export type SessionStart = Readonly<{
  plugin: () => Promise<string>;
  step: Readonly<{ folder: string; text: () => Promise<string> }> | null;
  env: Readonly<NodeJS.ProcessEnv>;
}>;
export type UseWindow = Readonly<{ main: string; sessionId: string; startedMs: number; endedMs: number }>;
export type HostAdapter = Readonly<{
  app: string;
  capability: Capability;
  exitKeys: (terminal: string) => string[];
  cloudSession: (env: NodeJS.ProcessEnv) => boolean;
  checkHome: () => Promise<void>;
  homeEnv: () => Promise<Readonly<Record<string, string>>>;
  stepEnv: (source: NodeJS.ProcessEnv) => NodeJS.ProcessEnv;
  pin: (main: string) => Promise<string[]>;
  sessionEnv: (session: SessionStart) => Promise<Readonly<Record<string, string>>>;
  stepPrompt: (step: Step, issue: IssueKey) => string;
  stepArguments: (start: StepStart) => Promise<StepArguments>;
  resumeArguments: (
    session: Readonly<{ session_id: string; effort: Level; chief?: true }>,
    pluginDir: string | null,
    stepText: string | null,
  ) => string[];
  sessionArguments: (sessionId: string) => string[];
  interactiveArguments: (start: InteractiveStart) => Promise<InteractiveArguments>;
  startId: () => string | null;
  claim: (checkout: string, prompt: string, announced: string, startedAt: number) => Promise<Claim>;
  verifySession: (checkout: string, sessionId: string | null, startedAt: number) => Promise<boolean>;
  recovery: string;
  prepareUsage: (
    attempt: UsageAttempt,
    layout: RepositoryLayout,
    start: Readonly<{ resumed: boolean }>,
  ) => Promise<string[]>;
  readUsage: (attempt: UsageAttempt, capture: string) => Promise<ObservedUsage>;
  // null means that the host has no reader. A failed read rejects.
  readSessionUse: (window: UseWindow, signal: AbortSignal) => Promise<AttemptUse | null>;
  readFailures: (attempt: UsageAttempt, capture: string) => Promise<Failures>;
  recordRetry: (attempt: UsageAttempt, capture: string, entry: RetryEntry) => Promise<void>;
  sessionVariable: string;
  terminatesAfterGrace: boolean;
  promptWaits: boolean;
}>;
