import { expect, test } from 'bun:test';
import { missingAsNull } from './github.ts';

const notFound = {
  type: 'NOT_FOUND',
  path: ['repository', 'n999999'],
  message: 'Could not resolve to an issue or pull request with the number of 999999.',
};
const data = { repository: { n612: { __typename: 'Issue' }, n999999: null, n5: null } };
const partial = JSON.stringify({ data, errors: [notFound] });
const withError = (error: object) => JSON.stringify({ data, errors: [notFound, error] });

test('a batch with only missing numbers gives its data', () => {
  expect(missingAsNull(partial)).toEqual(data);
});

test.each([
  ['another error type', withError({ type: 'FORBIDDEN', path: ['repository', 'n5'] })],
  ['a path with no alias', withError({ type: 'NOT_FOUND', path: ['repository'] })],
  ['an alias that is not null', withError({ type: 'NOT_FOUND', path: ['repository', 'n612'] })],
  ['no repository', '{"data":{"repository":null},"errors":[{"type":"NOT_FOUND","path":["repository"]}]}'],
  ['no error', JSON.stringify({ data, errors: [] })],
  ['no JSON', 'gh: no network'],
])('an answer with %s gives nothing', (_, stdout) => {
  expect(missingAsNull(stdout)).toBeNull();
});
