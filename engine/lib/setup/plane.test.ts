import { expect, test } from 'bun:test';
import type { PlaneProject } from '../config/core.ts';
import { labels } from '../contract/contract.ts';
import { planeClient } from '../plane/client.ts';
import type { Choice } from '../services/services.ts';
import { type PlaneReads, planeFindings, planePlace, readPlane } from './plane.ts';

const place: PlaneProject = { url: 'http://h', workspace: 'ops', project: 'ABC' };
const good: PlaneReads = {
  key: true,
  server: 'ok',
  project: true,
  role: 20,
  version: 'v1.5.1',
  groups: ['backlog', 'unstarted', 'started', 'completed', 'cancelled'],
  labels,
};
const without = (...names: string[]) => labels.filter((label) => !names.includes(label));

test.each<[string, Partial<PlaneReads>, string]>([
  ['no key', { key: false }, 'PLANE_API_KEY'],
  ['no answer', { server: 'no-answer' }, 'the "Plane:" line above'],
  ['a refused key', { server: 'refused' }, 'PLANE_API_KEY'],
  ['a missing project', { project: false }, 'ABC'],
  ['an account with no role', { role: null }, 'member or admin'],
  ['a guest account', { role: 5 }, 'member or admin'],
])('%s is the one finding', (_name, change, part) => {
  const found = planeFindings(place, { ...good, ...change });
  expect(found).toHaveLength(1);
  expect(found[0]?.cause).toContain(part);
});

test('a group with no state', () => {
  const found = planeFindings(place, { ...good, groups: good.groups.filter((group) => group !== 'cancelled') });
  expect(found).toHaveLength(1);
  expect(found[0]?.cause).toContain('cancelled');
});

test('each missing label is a finding', () => {
  const found = planeFindings(place, { ...good, labels: without('bug', 'epic') });
  expect(found.map(({ subject }) => subject)).toEqual(['label bug', 'label epic']);
  expect(found[0]?.cause).toContain('setup makes it');
});

test('a label that differs only in case is missing', () => {
  const found = planeFindings(place, { ...good, labels: [...without('bug'), 'Bug'] });
  expect(found).toEqual([expect.objectContaining({ kind: 'missing', subject: 'label bug' })]);
});

test('a member and a missing label', () => {
  const found = planeFindings(place, { ...good, role: 15, labels: without('bug') });
  expect(found).toHaveLength(1);
  expect(found[0]?.cause).toContain('a project admin makes it');
  expect(found[0]?.cause).toContain('the key of a project admin');
});

test('a good project has no finding', () => {
  expect(planeFindings(place, good)).toEqual([]);
});

test.each(['1.4.0', 'v1.4.0', '0.28.0', 'v1.4.9-rc1'])('the server version %s is a stop', (version) => {
  const found = planeFindings(place, { ...good, version });
  expect(found).toEqual([expect.objectContaining({ kind: 'invalid', subject: 'Plane', target: { kind: 'fixed' } })]);
  expect(found[0]?.cause).toContain(version);
  expect(found[0]?.cause).toContain('a guest');
  expect(found[0]?.cause).toContain('update Plane to v1.5.0 or later');
});

test.each(['1.5.0', 'v1.5.1', '1.10.0', 'v2.0.0'])('the server version %s has no finding', (version) => {
  expect(planeFindings(place, { ...good, version })).toEqual([]);
});

test.each([null, 'stable', ''])('a version that cannot be read is a suggestion: %j', (version) => {
  expect(planeFindings(place, { ...good, version })).toEqual([
    { kind: 'different', subject: 'Plane', cause: expect.stringContaining('v1.5.0 or later') },
  ]);
});

test.each<[string, Partial<PlaneReads>, string]>([
  ['a missing project', { project: false }, 'has no project ABC'],
  ['a guest account', { role: 5 }, 'member or admin'],
  ['a group with no state', { groups: ['started', 'completed'] }, 'cancelled'],
  ['a missing label', { labels: without('bug') }, 'setup makes it'],
])('an old server shows together with %s', (_name, change, part) => {
  const causes = planeFindings(place, { ...good, version: '1.4.0', ...change }).map(({ cause }) => cause);
  expect(causes).toEqual([expect.stringContaining('1.4.0'), expect.stringContaining(part)]);
});

test('the line of an old version holds no control character and has a limit', () => {
  const [found] = planeFindings(place, { ...good, version: `1.4.0\n\x1b[31m${'x'.repeat(5000)}` });
  expect(found?.cause).toContain('[31mxxx');
  expect(found?.cause).not.toMatch(/\p{Cc}/u);
  expect(found?.cause.length).toBeLessThan(800);
});

const page = (results: unknown[]) => ({ results, next_cursor: '', next_page_results: false });
const account = '00000000-0000-4000-8000-0000000000a1';
const answers: Record<string, [status: number, body: unknown]> = {
  'http://h/api/instances/': [200, { config: {}, instance: { current_version: 'v1.5.1', is_setup_done: true } }],
  'users/me/': [200, { id: account }],
  'workspaces/ops/projects-lite/': [200, page([{ id: 'p1', identifier: 'ABC' }])],
  'workspaces/ops/projects/p1/project-members-lite/': [
    200,
    page([{ id: account, role: 15, is_active: true, display_name: 'Lee' }]),
  ],
  'workspaces/ops/projects/p1/states/': [200, page([{ id: 's1', name: 'Done', group: 'completed', sequence: 1 }])],
  'workspaces/ops/projects/p1/labels/': [200, page([{ id: 'l1', name: 'bug' }])],
};
const reads = (changed: typeof answers = {}, key: string | undefined = 'k') =>
  readPlane(
    place,
    key,
    planeClient(place, key, {
      fetch: async (url) => {
        const path = url.replace('http://h/api/v1/', '').split('?', 1)[0] ?? '';
        const answer = { ...answers, ...changed }[path];
        if (answer === undefined) throw new Error(`no answer for ${path}`);
        return new Response(JSON.stringify(answer[1]), { status: answer[0] });
      },
      sleep: async () => {},
    }),
  );
const unread = { project: false, role: null, groups: [], labels: [] };

test('a readable project gives each field', async () => {
  expect(await reads()).toEqual({
    key: true,
    server: 'ok',
    project: true,
    role: 15,
    version: 'v1.5.1',
    groups: ['completed'],
    labels: ['bug'],
  });
});

test.each<[string, typeof answers, Partial<PlaneReads>]>([
  ['HTTP 401', { 'users/me/': [401, {}] }, { server: 'refused', ...unread }],
  ['HTTP 403', { 'users/me/': [403, {}] }, { server: 'refused', ...unread }],
  ['a page that is no Plane', { 'users/me/': [404, {}] }, { server: 'no-answer', ...unread }],
  ['a refused workspace', { 'workspaces/ops/projects-lite/': [403, {}] }, { server: 'ok', ...unread }],
  [
    'another project',
    { 'workspaces/ops/projects-lite/': [200, page([{ id: 'p2', identifier: 'XYZ' }])] },
    { server: 'ok', ...unread },
  ],
  [
    'refused members',
    { 'workspaces/ops/projects/p1/project-members-lite/': [403, {}] },
    { server: 'ok', ...unread, project: true },
  ],
  [
    'an inactive member',
    {
      'workspaces/ops/projects/p1/project-members-lite/': [
        200,
        page([{ id: account, role: 20, is_active: false, display_name: 'Lee' }]),
      ],
    },
    { server: 'ok', ...unread, project: true },
  ],
  ['a server error later', { 'workspaces/ops/projects/p1/labels/': [500, {}] }, { server: 'no-answer' }],
])('the reads of %s', async (_name, changed, expected) => {
  expect(await reads(changed)).toMatchObject(expected);
});

test.each<[string, [status: number, body: unknown], string | null]>([
  ['an old server', [200, { config: {}, instance: { current_version: '1.4.0' } }], '1.4.0'],
  ['a server with no registered instance', [200, { is_activated: false, is_setup_done: false }], null],
  ['a server with no such address', [404, {}], null],
])('the version of %s', async (_name, answer, version) => {
  expect(await reads({ 'http://h/api/instances/': answer })).toMatchObject({
    server: 'ok',
    role: 15,
    version,
    labels: ['bug'],
  });
});

test('the version is read also when the project is not visible', async () => {
  expect(await reads({ 'workspaces/ops/projects-lite/': [403, {}] })).toMatchObject({
    project: false,
    version: 'v1.5.1',
  });
});

test('a key of spaces is no key, and a key that no header takes is refused', async () => {
  expect(await reads({}, ' ')).toMatchObject({ key: false });
  expect(await reads({}, 'a b')).toMatchObject({ key: true, server: 'refused' });
});

const plane = (url: string): Choice => ({ tracker: 'plane', landing: 'merge', plane: { ...place, url } });
const github: Choice = { tracker: 'github', landing: 'merge' };

test('the main checkout decides where the key goes', () => {
  expect(planePlace(plane('http://lane'), plane('http://main'))?.url).toBe('http://main');
  expect(planePlace(plane('http://lane'), github)).toBeNull();
  expect(planePlace(plane('http://lane'), null)).toBeNull();
  expect(planePlace(github, plane('http://main'))).toBeNull();
});
