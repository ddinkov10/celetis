import { z } from 'zod';
import type { Host } from '../host/names.ts';
import { count, digestText, forbidden } from '../state/schemas.ts';

export const causes = ['provider-fault', 'setup-fault', 'setup-no-start', 'broken-session', 'unknown'] as const;
export type Cause = (typeof causes)[number];

export const stopFailureErrors = [
  'rate_limit',
  'authentication_failed',
  'oauth_org_not_allowed',
  'account_on_hold',
  'billing_error',
  'invalid_request',
  'model_not_found',
  'server_error',
  'max_output_tokens',
  'cloud_credential_error',
  'unknown',
] as const;
export type StopFailureError = (typeof stopFailureErrors)[number];
export type FailureError = Exclude<StopFailureError, 'rate_limit'>;

export const isFailureError = (value: unknown): value is FailureError =>
  value !== 'rate_limit' && stopFailureErrors.some((error) => error === value);

const causeByError: Readonly<Record<FailureError, Cause>> = {
  server_error: 'provider-fault',
  authentication_failed: 'setup-fault',
  oauth_org_not_allowed: 'setup-fault',
  account_on_hold: 'setup-fault',
  billing_error: 'setup-fault',
  model_not_found: 'setup-fault',
  cloud_credential_error: 'setup-fault',
  invalid_request: 'broken-session',
  unknown: 'unknown',
  max_output_tokens: 'unknown',
};
export const causeOfError = (error: FailureError): Cause => causeByError[error];

export const retryDelaysMs = [60_000, 300_000] as const;
export const continueText = 'Continue.';
const detailLimit = 4096;

export function cleanDetail(text: string, limit = detailLimit): string {
  return [...text.replace(forbidden, ' ').trim()].slice(0, limit).join('').trimEnd();
}

export const failureError = z.enum(stopFailureErrors).exclude(['rate_limit']);
export const failureObservation = z.strictObject({
  kind: z.literal('failure'),
  key: digestText,
  error: failureError,
  detail: z.string().refine((detail) => cleanDetail(detail) === detail),
  at: count,
});
export const successObservation = z.strictObject({ kind: z.literal('success'), key: digestText, at: count });
export const observationRecord = z.discriminatedUnion('kind', [failureObservation, successObservation]);
export const retryEntry = z.strictObject({
  answers: digestText,
  kind: z.enum(['auto', 'press']),
  at: count,
  sent: z.enum(['sent', 'skipped', 'unknown']),
});

export type FailureObservation = Readonly<z.infer<typeof failureObservation>>;
export type SuccessObservation = Readonly<z.infer<typeof successObservation>>;
export type Observation = FailureObservation | SuccessObservation;
export type RetryEntry = Readonly<z.infer<typeof retryEntry>>;
export type Failures = Readonly<{ observations: readonly Observation[]; retries: readonly RetryEntry[] | null }>;
export const noFailures: Failures = Object.freeze({ observations: [], retries: [] });
export const unrecorded = async (): Promise<void> => {
  throw new Error('this host records no failures');
};

export function failureDetail(text: string | undefined, error: FailureError): string {
  const suffix = `(${error})`;
  const body = cleanDetail(text ?? '', detailLimit - suffix.length - 1);
  return body === '' ? suffix : `${body} ${suffix}`;
}

export type Series = Readonly<{
  open: FailureObservation | null;
  cause: Cause | null;
  detail: string | null;
  automatic: 0 | 1 | 2;
  nextRetryAt: number | null;
  stopped: boolean;
  confirmed: boolean;
}>;

export function seriesOf(observations: readonly Observation[], recorded: readonly RetryEntry[] | null): Series {
  const retries = recorded ?? [];
  const pressed = new Set(
    retries.filter((retry) => retry.kind === 'press' && retry.sent !== 'skipped').map((retry) => retry.answers),
  );
  const failures = observations
    .slice(observations.findLastIndex((entry) => entry.kind === 'success') + 1)
    .filter((entry): entry is FailureObservation => entry.kind === 'failure');
  const series = failures.slice(failures.findLastIndex((entry) => pressed.has(entry.key)) + 1);
  const open = series.at(-1) ?? null;
  const keys = new Set(series.map((entry) => entry.key));
  const automatics = retries.filter((retry) => retry.kind === 'auto' && keys.has(retry.answers));
  const automatic = Math.min(automatics.length, 2) as 0 | 1 | 2;
  const cause = open ? causeOfError(open.error) : null;
  const answered = open !== null && automatics.some((retry) => retry.answers === open.key);
  const confirmed = open !== null && automatics.some((retry) => retry.answers === open.key && retry.sent === 'sent');
  const exhausted =
    cause === 'provider-fault' && !answered && (automatic === 2 || series.length > retryDelaysMs.length);
  const stopped =
    recorded === null ||
    series.some((entry) => causeOfError(entry.error) !== 'provider-fault') ||
    automatics.some((retry) => retry.sent === 'skipped') ||
    exhausted;
  const waiting = open !== null && cause === 'provider-fault' && !answered && !stopped;
  return {
    open,
    cause,
    detail: open?.detail ?? null,
    automatic,
    nextRetryAt: waiting && automatic !== 2 ? open.at + retryDelaysMs[automatic] : null,
    stopped,
    confirmed,
  };
}

export type FailureView = Readonly<{
  cause: Cause;
  detail: string;
  error: FailureError | null;
  retry: Readonly<{ index: 1 | 2; at: number }> | null;
  attempt: string;
}>;

export function failureView(series: Series, attempt: string, notBefore: number): FailureView | null {
  const { open, cause, nextRetryAt } = series;
  if (open === null || cause === null || (series.confirmed && !series.stopped)) return null;
  const retry =
    nextRetryAt === null
      ? null
      : ({ index: series.automatic === 0 ? 1 : 2, at: Math.max(nextRetryAt, notBefore) } as const);
  return { cause, detail: open.detail, error: open.error, retry, attempt };
}

export type EndFacts = Readonly<{
  host: Host;
  saved: boolean;
  code: number | null;
  open: FailureObservation | null;
  lastLine: string | null;
}>;
export const endCauseRecord = z.strictObject({
  cause: z.enum(causes),
  detail: z.string().refine((detail) => detail !== '' && cleanDetail(detail) === detail),
  error: failureError.nullable(),
});
export type EndCause = Readonly<z.output<typeof endCauseRecord>>;

export function endCause(facts: EndFacts & Readonly<{ saved: false }>): EndCause;
export function endCause(facts: EndFacts): EndCause | null;
export function endCause(facts: EndFacts): EndCause | null {
  if (facts.open) return { cause: causeOfError(facts.open.error), detail: facts.open.detail, error: facts.open.error };
  const line = facts.lastLine === null ? null : cleanDetail(facts.lastLine);
  if (!facts.saved && facts.host === 'claude')
    return { cause: 'setup-no-start', detail: line || 'The session ended before a saved turn.', error: null };
  if (facts.saved && facts.code === 0) return null;
  const code = facts.code === null ? 'exit status unknown' : `exit ${facts.code}`;
  const detail = cleanDetail([facts.code === 0 ? null : code, line].filter(Boolean).join(': '));
  return { cause: 'unknown', detail: detail || 'The session ended before a saved turn.', error: null };
}

export type Action = 'resume' | 'fresh';
const actionsByCause: Readonly<Record<Cause, readonly Action[]>> = {
  'provider-fault': ['resume'],
  'setup-fault': ['resume'],
  'setup-no-start': ['fresh'],
  'broken-session': ['fresh'],
  unknown: ['resume', 'fresh'],
};
export const actionsOf = (cause: Cause, host: Host): readonly Action[] =>
  host === 'codex' ? actionsByCause[cause].filter((action) => action !== 'fresh') : actionsByCause[cause];
export const actionLabels: Readonly<Record<Action, string>> = { resume: 'Resume', fresh: 'Start fresh' };

export const brokenLine = (n: string, step: string): string =>
  `#${n}: the saved session of ${step} is broken: Resume replays its error; use Start fresh`;

export const causeSentences: Readonly<Record<Cause, string>> = {
  'provider-fault': 'The model provider stopped the session.',
  'setup-fault': 'The agent setup stopped the session. Open the details for the fix.',
  'setup-no-start': 'The session did not start. Open the details for the error.',
  'broken-session': 'This session cannot go on.',
  unknown: 'The session stopped before the step was done.',
};

export const causeLabels: Readonly<Record<Cause, string>> = {
  'provider-fault': 'Provider fault',
  'setup-fault': 'Setup fault',
  'setup-no-start': 'Setup fault (no start)',
  'broken-session': 'Broken session',
  unknown: 'Unknown',
};

const setupFixes: Readonly<Partial<Record<FailureError, string>>> = {
  authentication_failed: 'Log in to Claude: run claude /login in a terminal, then use Resume',
  oauth_org_not_allowed:
    'Log in with an account of the allowed organization: run claude /login in a terminal, then use Resume',
  account_on_hold: 'Resolve the hold on the Claude account, then use Resume',
  billing_error: 'Fix the billing of the Claude account, then use Resume',
  model_not_found: 'Select a model that the account can use: run claude /model in a terminal, then use Resume',
  cloud_credential_error: 'Renew the cloud credentials of the Claude host, then use Resume',
};

export function fixOf(cause: Cause, error: FailureError | null): string | null {
  if (cause === 'setup-no-start') return 'Fix the startup error in the details, then use Start fresh';
  if (cause === 'broken-session') return 'Use Start fresh: Resume would replay the error';
  if (cause !== 'setup-fault' || error === null) return null;
  return setupFixes[error] ?? null;
}
