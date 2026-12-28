import { expect, test } from 'bun:test';
import type { Host } from '../host/names.ts';
import {
  type Action,
  actionsOf,
  type Cause,
  causeOfError,
  causeSentences,
  cleanDetail,
  endCause,
  type FailureError,
  type FailureObservation,
  failureDetail,
  failureView,
  fixOf,
  type Observation,
  type RetryEntry,
  seriesOf,
} from './failure.ts';

const fault = (key: string, at: number, error: FailureError = 'server_error'): FailureObservation => ({
  kind: 'failure',
  key,
  error,
  detail: `down (${error})`,
  at,
});
const answer = (answers: string, kind: RetryEntry['kind'] = 'auto', sent: RetryEntry['sent'] = 'sent'): RetryEntry => ({
  answers,
  kind,
  at: 1,
  sent,
});
const two = [fault('a', 1000), fault('b', 100_000)];
const success: Observation = { kind: 'success', key: 's', at: 200_000 };

test('the first provider fault retries after 60 seconds', () => {
  expect(seriesOf([fault('a', 1000)], [])).toMatchObject({ automatic: 0, nextRetryAt: 61_000, stopped: false });
});

test('the second provider fault retries after 300 seconds', () => {
  expect(seriesOf(two, [answer('a')])).toMatchObject({ automatic: 1, nextRetryAt: 400_000, stopped: false });
});

test('a third provider fault of one series stops the retries', () => {
  const series = seriesOf([...two, fault('c', 500_000)], [answer('a'), answer('b')]);
  expect(series).toMatchObject({ nextRetryAt: null, stopped: true });
});

test('a success starts a new series', () => {
  const series = seriesOf([...two, success, fault('c', 1000)], [answer('a')]);
  expect(series).toMatchObject({ automatic: 0, nextRetryAt: 61_000 });
});

test('a press that answers a fault starts a new series', () => {
  const series = seriesOf([...two, fault('c', 1000)], [answer('a'), answer('b', 'press')]);
  expect(series).toMatchObject({ automatic: 0, nextRetryAt: 61_000 });
});

test('a skipped press starts no new series', () => {
  const series = seriesOf([...two, fault('c', 1000)], [answer('a'), answer('b', 'press', 'skipped')]);
  expect(series).toMatchObject({ automatic: 1, stopped: true });
});

test.each<[string, Observation[], RetryEntry[] | null]>([
  ['a skipped retry', [fault('a', 1000)], [answer('a', 'auto', 'skipped')]],
  ['no retry record', [fault('a', 1000)], null],
  ['another cause in the series', [fault('a', 1000, 'billing_error'), fault('b', 2000)], []],
])('%s stops the retries', (_name, observations, retries) => {
  expect(seriesOf(observations, retries)).toMatchObject({ stopped: true, nextRetryAt: null });
});

test('the view is empty with no open failure and after a confirmed retry', () => {
  expect(failureView(seriesOf([], []), 'x', 0)).toBeNull();
  expect(failureView(seriesOf([fault('a', 1000)], [answer('a')]), 'x', 0)).toBeNull();
});

test.each([
  [0, 61_000],
  [90_000, 90_000],
])('a retry with the watch start %d fires at %d', (notBefore, at) => {
  expect(failureView(seriesOf([fault('a', 1000)], []), 'x', notBefore)?.retry).toEqual({ index: 1, at });
});

test.each<[FailureError, Cause]>([
  ['server_error', 'provider-fault'],
  ['authentication_failed', 'setup-fault'],
  ['oauth_org_not_allowed', 'setup-fault'],
  ['account_on_hold', 'setup-fault'],
  ['billing_error', 'setup-fault'],
  ['model_not_found', 'setup-fault'],
  ['cloud_credential_error', 'setup-fault'],
  ['invalid_request', 'broken-session'],
  ['max_output_tokens', 'unknown'],
  ['unknown', 'unknown'],
])('the error %s has the cause %s', (error, cause) => expect(causeOfError(error)).toBe(cause));

const ended = { host: 'claude', saved: false, code: 1, open: null, lastLine: null } as const;

test('a Claude session with no saved turn is a setup fault with no start', () => {
  expect(endCause(ended)?.cause).toBe('setup-no-start');
});

test('a saved session that exits 0 has no cause', () => {
  expect(endCause({ ...ended, saved: true, code: 0 })).toBeNull();
});

test.each([
  [{ host: 'codex', saved: false, code: 1, lastLine: 'bad' }, 'exit 1: bad'],
  [{ host: 'claude', saved: true, code: null, lastLine: 'bye' }, 'exit status unknown: bye'],
] as const)('the end %j is unknown with the detail %s', (facts, detail) => {
  expect(endCause({ ...facts, open: null })).toEqual({ cause: 'unknown', detail, error: null });
});

test('an open failure gives the cause of the end', () => {
  const open = fault('a', 1, 'invalid_request');
  expect(endCause({ ...ended, saved: true, open })).toEqual({
    cause: 'broken-session',
    detail: open.detail,
    error: 'invalid_request',
  });
});

test.each<[Cause, Host, Action[]]>([
  ['provider-fault', 'claude', ['resume']],
  ['setup-fault', 'claude', ['resume']],
  ['setup-no-start', 'claude', ['fresh']],
  ['broken-session', 'claude', ['fresh']],
  ['unknown', 'claude', ['resume', 'fresh']],
  ['provider-fault', 'codex', ['resume']],
  ['setup-fault', 'codex', ['resume']],
  ['setup-no-start', 'codex', []],
  ['broken-session', 'codex', []],
  ['unknown', 'codex', ['resume']],
])('the cause %s on %s has the actions %j', (cause, host, actions) => {
  expect(actionsOf(cause, host)).toEqual(actions);
});

test('the fix of a setup fault names the act, and a provider fault needs none', () => {
  expect(fixOf('setup-fault', 'authentication_failed')).toBe(
    'Log in to Claude: run claude /login in a terminal, then use Resume',
  );
  expect(fixOf('setup-fault', 'oauth_org_not_allowed')).toBe(
    'Log in with an account of the allowed organization: run claude /login in a terminal, then use Resume',
  );
  expect(fixOf('setup-fault', 'model_not_found')).toBe(
    'Select a model that the account can use: run claude /model in a terminal, then use Resume',
  );
  expect(fixOf('provider-fault', 'server_error')).toBeNull();
});

test('a detail holds one space for each run of control and bidi characters', () => {
  expect(cleanDetail('\t\none\x00\r\ntwo\u{202E}three\n')).toBe('one two three');
});

test('a detail holds at most 4096 code points', () => {
  expect([...cleanDetail('\u{1F600}'.repeat(5000))]).toHaveLength(4096);
});

test('a failure with no text names its error', () => {
  expect(failureDetail(undefined, 'unknown')).toBe('(unknown)');
});

test('a long failure detail keeps its error at the end', () => {
  const detail = failureDetail('x'.repeat(5000), 'server_error');
  expect(detail).toHaveLength(4096);
  expect(detail).toEndWith(' (server_error)');
});

test.each<[Cause, string]>([
  ['provider-fault', 'The model provider stopped the session.'],
  ['setup-fault', 'The agent setup stopped the session. Open the details for the fix.'],
  ['setup-no-start', 'The session did not start. Open the details for the error.'],
  ['broken-session', 'This session cannot go on.'],
  ['unknown', 'The session stopped before the step was done.'],
])('the cause %s says its sentence', (cause, sentence) => {
  expect(causeSentences[cause]).toBe(sentence);
});
