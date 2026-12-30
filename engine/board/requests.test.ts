import { describe, expect, test } from 'bun:test';
import { coordinatorKeys } from '../lib/coordinator/types.ts';
import { hostChoices } from '../lib/host/names.ts';
import type { IssueKey } from '../lib/tracker/key.ts';
import { levels } from '../lib/workflow/effort.ts';
import { cleanCause, POSTS, parseIssueQuery, parseRequest, parseTimelinesQuery, Refusal } from './requests.ts';

const bodies: Readonly<Record<string, unknown>> = {
  '/api/intake': {},
  '/api/assist': { number: '490' },
  '/api/accept-epic': { number: '490' },
  '/api/visual': { number: '490' },
  '/api/run': { number: '490' },
  '/api/resume': { number: '490' },
  '/api/queue': { action: { expected: { id: null }, kind: 'remove', number: '490' } },
  '/api/shell': { number: '490' },
  '/api/go': { sessionId: 's' },
  '/api/aside': { number: '490' },
  '/api/stop': { number: '490', sessionId: 't-1' },
  '/api/continue': { number: '490', sessionId: null },
  '/api/fresh': { number: '490', sessionId: null },
  '/api/held/land': { number: '490', head: 'a'.repeat(40), patch: 'b'.repeat(40) },
  '/api/held/discard': { number: '490' },
  '/api/hold': { number: '490' },
  '/api/undefer': { number: '490' },
  '/api/refresh': {},
  '/api/agent': { order: ['claude'], expectedVersion: 'a'.repeat(64) },
  '/api/update/check': {},
  '/api/update/start': { offerId: 'o' },
  '/api/update/restart': {},
  '/api/coordinator/open': {},
  '/api/coordinator/say': { text: 'hi' },
  '/api/coordinator/key': { key: coordinatorKeys[0] },
  '/api/coordinator/interrupt': {},
  '/api/coordinator/end': {},
};

const sessionIds: Readonly<Record<string, string | null>> = {
  '/api/go': 's',
  '/api/stop': 't-1',
  '/api/continue': null,
  '/api/fresh': null,
};

const refused = (run: () => unknown): Refusal => {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(Refusal);
    return error as Refusal;
  }
  throw new Error('the request was accepted');
};

// The expected refusal lines below are hand copies of parseRequest in engine/board/requests.ts.
describe('board requests', () => {
  test('accepts each POST path', () => {
    expect(Object.keys(bodies).sort()).toEqual([...POSTS].sort());
    for (const path of POSTS) {
      const request = parseRequest(path, bodies[path]);
      expect(String(request.path)).toBe(path);
      if ('number' in request) expect(String(request.number)).toBe('490');
      expect('sessionId' in request ? request.sessionId : undefined).toBe(sessionIds[path]);
    }
  });

  test('refuses a body that is not an object', () => {
    const error = refused(() => parseRequest('/api/intake', null));
    expect(error.status).toBe(400);
    expect(error.message).toBe('the body is not an object');
  });

  test('refuses a key that is no issue', () => {
    expect(refused(() => parseRequest('/api/assist', { number: 'x' })).message).toBe(
      'the number of the issue is not an issue key',
    );
    expect(refused(() => parseRequest('/api/accept-epic', { number: 'x' })).message).toBe(
      'the number of the issue is not an issue key',
    );
    expect(refused(() => parseRequest('/api/accept-epic', { number: '490', extra: 1 })).message).toBe(
      'accepting an epic takes only the issue number',
    );
    expect(refused(() => parseRequest('/api/shell', { number: 'x' })).message).toBe(
      'the number of the issue is not an issue key',
    );
  });

  test('refuses an unknown field on a numbered act', () => {
    expect(refused(() => parseRequest('/api/hold', { number: '490', x: 1 })).message).toBe(
      'Hold landing takes only the issue number',
    );
  });

  test('refuses a bad head', () => {
    expect(
      refused(() => parseRequest('/api/held/land', { number: '490', head: 'x', patch: 'b'.repeat(40) })).message,
    ).toBe('the head and the patch are not 40 lowercase hex digits');
  });

  test('refuses a bad patch', () => {
    expect(
      refused(() => parseRequest('/api/held/land', { number: '490', head: 'a'.repeat(40), patch: 'x' })).message,
    ).toBe('the head and the patch are not 40 lowercase hex digits');
  });

  test('refuses a bad session ID', () => {
    expect(refused(() => parseRequest('/api/stop', { number: '490', sessionId: 'no good' })).message).toBe(
      'the session ID is not a terminal ID',
    );
  });

  test('refuses an effort that is no level', () => {
    expect(refused(() => parseRequest('/api/run', { number: '490', effort: 'huge' })).message).toBe(
      `the effort is not one of ${levels.join(', ')}`,
    );
  });

  test('refuses a bad wait ID', () => {
    expect(refused(() => parseRequest('/api/run', { number: '490', waitId: 'x' })).message).toBe(
      'a quota Retry takes only the issue number and its wait ID',
    );
  });

  test('takes only the issue number for Bring back', () => {
    expect(parseRequest('/api/undefer', { number: '490' })).toEqual({
      path: '/api/undefer',
      number: '490' as IssueKey,
    });
    expect(refused(() => parseRequest('/api/undefer', { number: '490', x: 1 })).message).toBe(
      'Bring back takes only the issue number',
    );
    expect(refused(() => parseRequest('/api/undefer', { number: 'x' })).message).toBe(
      'the number of the issue is not an issue key',
    );
  });

  test('refuses a queue action that is no action', () => {
    expect(refused(() => parseRequest('/api/queue', { action: 'x' })).message).toBe('queue: invalid action');
  });

  test('refuses a nested key of the queue action', () => {
    expect(
      refused(() => parseRequest('/api/queue', { action: { expected: { id: null }, kind: 'remove', number: 'x' } }))
        .message,
    ).toBe('queue: invalid action');
    expect(
      refused(() =>
        parseRequest('/api/queue', { action: { expected: { id: null }, kind: 'remove', number: '490' }, number: 'x' }),
      ).message,
    ).toBe('queue: invalid request fields or host');
    expect(
      refused(() =>
        parseRequest('/api/queue', {
          action: { expected: { id: null }, kind: 'remove', number: '490' },
          kind: 'remove',
        }),
      ).message,
    ).toBe('queue: invalid request fields or host');
  });

  test('reads the agent of a queue add', () => {
    const add = { expected: { id: null }, kind: 'add', number: '490', step: 'triage' };
    const request = parseRequest('/api/queue', { action: add, agent: 'claude' });
    expect(request.path === '/api/queue' ? request.choice : null).toEqual({ kind: 'explicit', host: 'claude' });
    expect(refused(() => parseRequest('/api/queue', { action: add, agent: 'nope' })).message).toBe(
      'queue: invalid request fields or host',
    );
  });

  test('refuses an unknown path', () => {
    const error = refused(() => parseRequest('/api/nope', {}));
    expect(error.status).toBe(404);
    expect(error.message).toBe('no such path');
  });

  test('reads the issue key of the query', () => {
    expect(String(parseIssueQuery('key=490'))).toBe('490');
    expect(refused(() => parseIssueQuery('key=x')).message).toBe('the key is not an issue of this tracker');
  });

  test('refuses an order that is not a host list', () => {
    expect(refused(() => parseRequest('/api/agent', { order: ['nope'], expectedVersion: 'v' })).message).toBe(
      `the order takes exactly a nonempty, unique list of ${hostChoices} and expectedVersion`,
    );
  });
});

test('a refusal keeps a command and its explanation past 200 characters', () => {
  const line = `press: ${'a'.repeat(300)} in a terminal`;
  expect(cleanCause(`${line}\nmore`)).toBe(line);
});

describe('the query of the timelines', () => {
  test('takes no issue or one issue', () => {
    expect(parseTimelinesQuery('')).toBeNull();
    expect(parseTimelinesQuery('?issue=373')).toBe('373' as IssueKey);
  });
  test('refuses a bad key', () => {
    for (const search of ['?issue=', '?issue=../x', '?issue=1&issue=2']) {
      const refusal = refused(() => parseTimelinesQuery(search));
      expect([refusal.status, refusal.message]).toEqual([400, 'the key is not an issue of this tracker']);
    }
  });
});
