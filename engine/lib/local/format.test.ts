import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import {
  checkBug,
  checkIdentity,
  encodePack,
  entryClock,
  FormatError,
  highestClock,
  type Identity,
  type IdentityCommit,
  type RawCommit,
  rawElements,
  snapshot,
} from './format.ts';

const sha = (text: string | Uint8Array) => createHash('sha256').update(text).digest('hex');
const bytes = (text: string) => new TextEncoder().encode(text);

const author = 'a'.repeat(64);
const person: Identity = { id: author, tip: 't', name: 'N', email: 'e@x', keys: false };
const known = new Map([[author, person]]);

const op = (type: number, timestamp: number, fields: Record<string, unknown> = {}) =>
  JSON.stringify({ type, timestamp, nonce: `n${type}-${timestamp}`, ...fields });
const pack = (...ops: string[]) => `{"author":{"id":"${author}"},"ops":[${ops.join(',')}]}`;

type Spec = {
  name: string;
  clock: number;
  parents?: string[];
  ops?: string[];
  blob?: Uint8Array | null;
  entries?: string[];
};

const commit = ({ name, clock, parents = [], ops = [], blob, entries }: Spec): RawCommit => ({
  commit: name,
  parents,
  entries: (entries ?? ['version-4', `edit-clock-${clock}`, ...(parents.length ? [] : ['create-clock-1'])]).map(
    (e) => ({
      name: e,
      type: 'blob',
      hash: 'h',
    }),
  ),
  ops: blob === undefined ? bytes(pack(...ops)) : blob,
});

const created = op(1, 10, { title: 'T', message: 'B', files: null });
const bugId = sha(created);
const comment = op(3, 20, { message: 'C', files: null });
const labels = op(5, 21, { added: ['x', 'a'], removed: null });
const edited = op(6, 30, { target: sha(comment), message: 'C2', files: null });
const unlabel = op(5, 31, { added: null, removed: ['x'] });
const retitle = op(2, 32, { title: 'T2', was: 'T' });
const close = op(4, 33, { status: 2 });

const root = commit({ name: 'r', clock: 1, ops: [created] });
const second = commit({ name: 's', clock: 2, parents: ['r'], ops: [comment, labels] });
const third = commit({ name: 't', clock: 3, parents: ['s'], ops: [edited, unlabel, retitle, close] });
const history = [root, second, third];

test('checkBug orders the packs by clock for commits in reverse order', () => {
  const bug = checkBug(bugId, [...history].reverse(), known);
  expect(bug.packs.map((p) => p.commit)).toEqual(['r', 's', 't']);
  expect(bug).toMatchObject({ id: bugId, tip: 't', createClock: 1, editClock: 3 });
});

test('snapshot replays the operations', () => {
  expect(snapshot(checkBug(bugId, history, known))).toMatchObject({
    title: 'T2',
    body: 'B',
    createOp: bugId,
    author,
    state: 'closed',
    labels: ['a'],
    createdAt: 10,
    updatedAt: 33,
    closedAt: 33,
    closeOp: sha(close),
    comments: [{ id: sha(comment), author, at: 20, body: 'C2' }],
    events: [
      { kind: 'comment', id: sha(comment), author, at: 20, body: 'C2' },
      { kind: 'label', change: 'added', name: 'x', at: 21 },
      { kind: 'label', change: 'added', name: 'a', at: 21 },
      { kind: 'label', change: 'removed', name: 'x', at: 31 },
    ],
  });
});

test('a reopen and an edit of the create operation change state and body', () => {
  const fourth = commit({
    name: 'f',
    clock: 4,
    parents: ['t'],
    ops: [op(4, 40, { status: 1 }), op(6, 41, { target: bugId, message: 'B2', files: null })],
  });
  expect(snapshot(checkBug(bugId, [...history, fourth], known))).toMatchObject({
    state: 'open',
    closedAt: null,
    closeOp: null,
    body: 'B2',
  });
});

test('sibling packs with one clock are ordered by pack ID', () => {
  const left = commit({ name: 'left', clock: 2, parents: ['r'], ops: [op(7, 50)] });
  const right = commit({ name: 'right', clock: 2, parents: ['r'], ops: [op(7, 51)] });
  const merge = commit({ name: 'm', clock: 3, parents: ['left', 'right'] });
  const expected = [left, right]
    .map((c) => ({ name: c.commit, id: sha(c.ops as Uint8Array) }))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((c) => c.name);
  for (const order of [
    [root, left, right, merge],
    [merge, right, left, root],
  ])
    expect(checkBug(bugId, order, known).packs.map((p) => p.commit)).toEqual(['r', ...expected, 'm']);
});

const refusal = (run: () => unknown, part: string) => {
  expect(run).toThrow(FormatError);
  expect(run).toThrow(part);
};

const child = (over: Partial<Spec> = {}) => commit({ name: 's', clock: 2, parents: ['r'], ops: [op(7, 60)], ...over });
const rootWith = (over: Partial<Spec>) => commit({ name: 'r', clock: 1, ops: [created], ...over });
const badTitle = op(1, 10, { title: 5, message: 'B', files: null });

const badUtf8 = bytes(pack(created));
badUtf8[badUtf8.indexOf('T'.charCodeAt(0))] = 0xff;

const faults: [string, RawCommit[], string, string?, ReadonlyMap<string, Identity>?][] = [
  ['no version entry', [rootWith({ entries: ['edit-clock-1', 'create-clock-1'] })], 'no single version entry'],
  [
    'version 3',
    [rootWith({ entries: ['version-3', 'edit-clock-1', 'create-clock-1'] })],
    'the format version is not 4',
  ],
  ['no operation blob', [rootWith({ blob: null })], 'no ops blob'],
  [
    'two edit clocks',
    [rootWith({ entries: ['version-4', 'edit-clock-1', 'edit-clock-2', 'create-clock-1'] })],
    'no single edit clock',
  ],
  ['a missing parent', [root, child({ parents: ['zz'] })], 'parent commit is missing'],
  ['a repeated commit', [root, root], 'a commit is repeated'],
  ['two roots', [root, rootWith({ name: 'r2' })], 'exactly one root commit'],
  ['two heads', [root, child(), child({ name: 'u' })], 'exactly one head commit'],
  ['a root with no create clock', [rootWith({ entries: ['version-4', 'edit-clock-1'] })], 'no create clock above 0'],
  [
    'a root with create clock 0',
    [rootWith({ entries: ['version-4', 'edit-clock-1', 'create-clock-0'] })],
    'no create clock above 0',
  ],
  [
    'a child with a create clock',
    [root, child({ entries: ['version-4', 'edit-clock-2', 'create-clock-2'] })],
    'a non-root commit has a create clock',
  ],
  ['a child clock equal to its parent', [root, child({ clock: 1 })], 'not above the clock of its parent'],
  ['a clock jump of 1,000,001', [root, child({ clock: 1_000_002 })], 'more than 1000000 above'],
  ['bytes that are not UTF-8', [rootWith({ blob: badUtf8 })], 'not valid UTF-8 JSON'],
  ['a pack with no ops field', [rootWith({ blob: bytes(`{"author":{"id":"${author}"}}`) })], 'not an operation pack'],
  ['a field of a wrong type', [rootWith({ ops: [badTitle] })], 'wrong type: r title', sha(badTitle)],
  [
    'an operation type that is no integer',
    [root, child({ ops: [JSON.stringify({ type: '7', timestamp: 60, nonce: 'n' })] })],
    'wrong type: s',
  ],
  ['a timestamp that is no integer', [root, child({ ops: [op(7, 60.5)] })], 'wrong type: s'],
  ['an unknown author', [root], 'not a known identity', bugId, new Map()],
  ['an author with a public key', [root], 'has a public key', bugId, new Map([[author, { ...person, keys: true }]])],
  [
    'operations in a merge commit',
    [root, child(), child({ name: 'u', ops: [op(7, 61)] }), child({ name: 'm', clock: 3, parents: ['s', 'u'] })],
    'a merge commit has operations',
  ],
  [
    'a second create operation',
    [root, child({ ops: [op(1, 11, { title: 'U', message: '', files: null })] })],
    'outside the root pack',
  ],
  [
    'a repeated operation',
    [root, child(), child({ name: 'u', clock: 3, parents: ['s'] })],
    'two operations share an ID',
  ],
  [
    'a second operation in the root pack',
    [rootWith({ ops: [created, op(7, 11)] })],
    'the root pack is not a single create operation',
  ],
  ['another ref name', [root], 'the ref name is not the ID', 'b'.repeat(64)],
];

test.each(faults)('checkBug refuses %s', (_name, commits, part, ref = bugId, identities = known) => {
  refusal(() => checkBug(ref, commits, identities), part);
});

test('checkBug accepts a clock jump of 1,000,000', () => {
  expect(checkBug(bugId, [root, child({ clock: 1_000_001 })], known).editClock).toBe(1_000_001);
});

test.todo('checkBug refuses a commit that is no merge and has no operations', () => {
  expect(() => checkBug(bugId, [root, child({ ops: [] })], known)).toThrow(FormatError);
});

test('checkBug takes the create clock from the root entry', () => {
  const seven = rootWith({ entries: ['version-4', 'edit-clock-1', 'create-clock-7'] });
  expect(checkBug(bugId, [seven], known).createClock).toBe(7);
});

test('the operation ID is the hash of the raw text', () => {
  const spaced = '{ "type": 1, "timestamp": 10, "nonce": "n", "title": "T", "message": "B", "files": null }';
  const bug = checkBug(sha(spaced), [rootWith({ ops: [spaced] })], known);
  expect(bug.packs[0]?.ops[0]?.id).toBe(sha(spaced));
});

test('rawElements gives the raw text of each element', () => {
  const first = '{ "a": "}],[{", "b": [1, 2] }';
  const next = '{"c":"\\"x\\""}';
  expect(rawElements(`{"author":{"id":"i"},"ops":[ ${first} ,\n${next}]}`)).toEqual([first, next]);
  expect(rawElements('{"ops":[]}')).toEqual([]);
  refusal(() => rawElements('{"author":{}}'), 'not an operation pack');
  expect(rawElements(encodePack(author, [created, comment]))).toEqual([created, comment]);
});

const version = (name: string, extra: Record<string, unknown> = {}) =>
  bytes(JSON.stringify({ version: 2, name, email: `${name}@x`, ...extra }));
const step = (name: string, data: Uint8Array, parents: string[] = []): IdentityCommit => ({
  commit: name,
  parents,
  entries: [{ name: 'version', type: 'blob', hash: 'h' }],
  version: data,
});
const one = step('one', version('old'));
const two = step('two', version('new'), ['one']);
const idOf = (c: IdentityCommit) => sha(c.version as Uint8Array);

test('checkIdentity gives the newest version of a linear history', () => {
  expect(checkIdentity(idOf(one), [two, one])).toEqual({
    id: idOf(one),
    tip: 'two',
    name: 'new',
    email: 'new@x',
    keys: false,
  });
});

const notUtf8 = version('n');
notUtf8[notUtf8.indexOf('@'.charCodeAt(0))] = 0xff;
const single = (data: Uint8Array) => [step('one', data)];
const identityFaults: [string, IdentityCommit[], string, string?][] = [
  [
    'a second tree entry',
    [{ ...one, entries: [...one.entries, { name: 'x', type: 'blob', hash: 'h' }] }],
    'not one version entry',
  ],
  ['a history that is not linear', [one, two, step('three', version('c'), ['one'])], 'not linear'],
  [
    'an entry with another name',
    [{ ...one, entries: [{ name: 'x', type: 'blob', hash: 'h' }] }],
    'not one version entry',
  ],
  ['a version tree', [{ ...one, entries: [{ name: 'version', type: 'tree', hash: 'h' }] }], 'not one version entry'],
  ['a merge commit', [one, two, step('m', version('c'), ['two', 'one'])], 'not linear'],
  ['a missing parent', [one, step('two', version('new'), ['zz'])], 'not linear'],
  ['two roots', [one, step('other', version('c'))], 'not linear'],
  ['bytes that are not UTF-8', single(notUtf8), 'not valid UTF-8 JSON', sha(notUtf8)],
  ['bytes that are not JSON', single(bytes('{')), 'not valid UTF-8 JSON'],
  ['version 3', single(version('n', { version: 3 })), 'the identity version is not 2'],
  ['a public key', single(version('n', { pub_keys: ['k'] })), 'has a public key'],
  ['a name of a wrong type', single(version('n', { name: 5 })), 'identity field has the wrong type'],
  ['another ref name', [one], 'not the ID of the first identity version', 'b'.repeat(64)],
];

test.each(identityFaults)('checkIdentity refuses %s', (_name, chain, part, ref = idOf(one)) => {
  refusal(() => checkIdentity(ref, chain), part);
});

test('an entry clock is the one safe number of its kind', () => {
  const clock = (...names: string[]) =>
    entryClock(
      names.map((name) => ({ name, type: 'blob', hash: '' })),
      'edit',
    );
  expect(clock('version-4', 'edit-clock-7', 'create-clock-9')).toBe(7);
  expect(clock('create-clock-9')).toBeNull();
  expect(clock('edit-clock-7', 'edit-clock-8')).toBeNull();
  expect(clock('edit-clock-x')).toBeNull();
  expect(clock('edit-clock-99999999999999999999')).toBeNull();
});

test('the first valid claim is the highest clock of all valid issues', async () => {
  let seed = 7;
  const below = (n: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % n;
  };
  const limit = 2 ** 52;
  const seen = { valid: 0, invalid: 0, merges: 0, followed: 0, capped: 0, skipped: 0 };
  let time = 100;

  const issue = (n: number) => {
    const first = op(1, time++, { title: 'T', message: 'B', files: null });
    const start = below(12) === 0 ? limit + below(9) : 1 + below(500);
    const createClock = below(12) === 0 ? limit + below(9) : below(500);
    const name = (i: number) => `${n}-${i}`;
    const clocks = [start];
    const commits = [
      commit({
        name: name(0),
        clock: start,
        ops: [first],
        entries: ['version-4', `edit-clock-${start}`, `create-clock-${createClock}`],
      }),
    ];
    const add = (parents: number[], ops: string[]) => {
      const step = [-3, 0, 1_000_001, 1_000_000][below(40)] ?? 1 + below(30);
      const clock = Math.max(...parents.map((p) => clocks[p] ?? 0)) + step;
      clocks.push(clock);
      const over = below(40) === 0 ? { entries: ['version-3', `edit-clock-${clock}`] } : {};
      return commits.push(commit({ name: name(commits.length), clock, parents: parents.map(name), ops, ...over })) - 1;
    };
    let tip = 0;
    for (let i = below(5); i > 0; i--) {
      if (below(3) > 0) tip = add([tip], [op(7, time++)]);
      else tip = add([add([tip], [op(7, time++)]), add([tip], [op(7, time++)])], []);
    }
    const id = below(8) === 0 ? 'b'.repeat(64) : sha(first);
    return { id, commits, tip };
  };

  for (let round = 0; round < 400; round++) {
    const issues = Array.from({ length: below(9) }, (_, i) => issue(i));
    const bugs = issues.map(({ id, commits }) => {
      try {
        return checkBug(id, commits, known);
      } catch (error) {
        if (!(error instanceof FormatError)) throw error;
        return null;
      }
    });
    for (const [i, bug] of bugs.entries()) {
      if (bug === null) seen.invalid++;
      else seen.valid++;
      if (bug && issues[i]?.commits.some((c) => c.parents.length > 1)) seen.merges++;
    }
    for (const kind of ['edit', 'create'] as const) {
      const claims = issues.flatMap(({ id, commits, tip }) => {
        const clock = entryClock(commits[kind === 'edit' ? tip : 0]?.entries ?? [], kind);
        return clock === null ? [] : [{ id, commits, clock }];
      });
      const actual = await highestClock(
        claims,
        async () =>
          ({ id, commits }) =>
            checkBug(id, commits, known),
      );
      const all = bugs.flatMap((b) => (b === null ? [] : [kind === 'edit' ? b.editClock : b.createClock]));
      expect(actual).toBe(all.reduce((most, clock) => Math.max(most, Math.min(clock, limit)), 0));
      if (actual > 0) seen.followed++;
      if (all.some((clock) => clock > limit)) seen.capped++;
      if (claims.some((c) => Math.min(c.clock, limit) > actual)) seen.skipped++;
    }
  }
  for (const count of Object.values(seen)) expect(count).toBeGreaterThan(50);
});

test('highestClock stops at an error that is no refusal', async () => {
  const failed = new Error('git failed');
  await expect(
    highestClock([{ clock: 1 }], async () => () => {
      throw failed;
    }),
  ).rejects.toBe(failed);
});
