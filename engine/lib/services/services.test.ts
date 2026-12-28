import { expect, test } from 'bun:test';
import { type Choice, missingKey, pullHost } from './services.ts';

const planeChoice: Choice = {
  tracker: 'plane',
  landing: 'merge',
  plane: { url: 'http://h', workspace: 'w', project: 'ABC' },
};

test.each([[undefined], [''], ['  ']])('no key: %j', (key) =>
  expect(missingKey(planeChoice, { PLANE_API_KEY: key })).toBe(
    'PLANE_API_KEY is not set; set it for your login, then start a new terminal and the daemon again',
  ),
);

test('a key, and the other trackers', () => {
  expect(missingKey(planeChoice, { PLANE_API_KEY: 'secret-key' })).toBeNull();
  expect(missingKey({ tracker: 'github', landing: 'pr' }, {})).toBeNull();
  expect(missingKey({ tracker: 'local', landing: 'merge' }, {})).toBeNull();
});

test.each([
  [{ tracker: 'github', landing: 'merge' }, 'GitHub'],
  [{ tracker: 'github', landing: 'pr' }, 'GitHub'],
  [{ tracker: 'local', landing: 'merge' }, 'git'],
  [{ tracker: 'local', landing: 'pr' }, 'GitHub'],
] as const)('the pull requests of %j are on %s', (choice, name) =>
  expect(pullHost(choice, '/project', undefined, {}).name).toBe(name),
);
