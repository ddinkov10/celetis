import { describe, expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { issueLock, landLock } from './locks.ts';
import { ownerRecordOf } from './owner.ts';

describe('owner record', () => {
  test('parses a valid record', () => {
    expect(ownerRecordOf('{"daemon":{"pid":7,"start":"s"},"session":null}')).toEqual({
      daemon: { pid: 7, start: 's' },
      session: null,
    });
  });

  test('gives no record for text that is not JSON', () => {
    expect(ownerRecordOf('not json')).toBeNull();
  });

  test('blanks an invalid daemon and keeps the session', () => {
    expect(ownerRecordOf('{"daemon":{"pid":"7","start":"s"},"session":{"pid":8,"start":"t"}}')).toEqual({
      daemon: null,
      session: { pid: 8, start: 't' },
    });
  });

  test('blanks an invalid session and keeps the daemon', () => {
    expect(ownerRecordOf('{"daemon":{"pid":7,"start":"s"},"session":{"pid":"8","start":"t"}}')).toEqual({
      daemon: { pid: 7, start: 's' },
      session: null,
    });
  });

  test('keeps another field of a record', () => {
    expect(ownerRecordOf('{"daemon":null,"session":null,"extra":1}')).toMatchObject({ extra: 1 });
  });

  test('names each lock ref', () => {
    expect(issueLock('490' as IssueKey)).toBe('issue-490');
    expect(landLock('490' as IssueKey)).toBe('land-490');
  });
});
