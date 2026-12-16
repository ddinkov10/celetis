import { expect, test } from 'bun:test';
import { parseSetupLock, type SetupRecord, setupLockText } from './record.ts';

test('the lock records and reads back the owned trunk key of .celetis.yaml', () => {
  const record: SetupRecord = { files: [], entries: { '.celetis.yaml': [{ path: ['trunk'] }] } };
  expect(parseSetupLock(setupLockText(record), '.celetis-lock.yaml')).toEqual(record);
});
