import { describe, expect, test } from 'bun:test';
import { z } from 'zod';
import {
  type Baseline,
  baselineText,
  checkBaseline,
  exceptionsFile,
  type Part,
  removalRefusal,
  shapeOf,
} from './baseline.ts';

const o = z.strictObject;
const lead = 'verify: major 4: ';
const quoted = (lines: string[]) => lines.map((line) => /"([^"]*)"/.exec(line)?.[1] ?? line);

type More = Partial<{
  exceptions: string;
  baseExceptions: string | null;
  steps: number[];
  baseSchema: number;
  baseSteps: number[];
  baseMajor: number;
  treeMajor: number;
  baseMarks: string[];
  treeMarks: string[];
}>;

const make = (
  major: number,
  parts: Record<string, Part>,
  steps: number[] = [],
  schema = 5,
  deprecated: string[] = [],
): Baseline => ({ major, schema, steps, deprecated, parts });

function gate(before: Record<string, Part>, after: Record<string, Part>, more: More = {}) {
  return checkBaseline({
    base: JSON.stringify(make(more.baseMajor ?? 4, before, more.baseSteps, more.baseSchema, more.baseMarks)),
    baseExceptions: more.baseExceptions ?? null,
    exceptions: more.exceptions ?? '[]',
    tree: make(more.treeMajor ?? 4, after, more.steps, undefined, more.treeMarks),
    tracked: true,
  });
}

const names = (before: Record<string, Part>, after: Record<string, Part>, more?: More) =>
  quoted(gate(before, after, more));

const value = (x: unknown): Part => ({ shape: { const: x } });

function pair(before: z.ZodType, after: z.ZodType): string[] {
  return names({ 'record r 1': { shape: shapeOf(before) } }, { 'record r 1': { shape: shapeOf(after) } });
}

const field = (schema: z.ZodType) => o({ k: z.string(), f: schema });

describe('values', () => {
  test('a part more passes', () =>
    expect(names({ 'label bug': value('bug') }, { 'label bug': value('bug'), 'label x': value('x') })).toEqual([]));
  test('a gone part fails', () => expect(names({ 'exit done': value(0) }, {})).toEqual(['exit done']));
  test('a changed value fails', () =>
    expect(names({ 'exit done': value(0) }, { 'exit done': value(1) })).toEqual(['exit done']));
});

test('an equal part passes', () => {
  const a = { shape: { type: 'string', pattern: 'a', prefixItems: [{ type: 'string' }, { type: 'number' }] } };
  const b = { shape: { prefixItems: [{ type: 'string' }, { type: 'number' }], pattern: 'a', type: 'string' } };
  expect(names({ 'value p': a }, { 'value p': b })).toEqual([]);
});

describe('fields', () => {
  test('an optional field passes, a required one fails', () => {
    expect(pair(o({ a: z.string() }), o({ a: z.string(), b: z.string().optional() }))).toEqual([]);
    expect(pair(o({ a: z.string() }), o({ a: z.string(), b: z.string() }))).toEqual(['record r 1 b']);
  });
  test('a removed field fails', () => {
    expect(pair(o({ a: z.string(), b: z.string() }), o({ a: z.string() }))).toEqual(['record r 1 b']);
    expect(pair(z.looseObject({ a: z.string(), b: z.string() }), z.looseObject({ a: z.string() }))).toEqual([
      'record r 1 b',
    ]);
  });
  test('optional to required fails', () =>
    expect(pair(o({ b: z.string().optional() }), o({ b: z.string() }))).toEqual(['record r 1 b']));
  test('a field in a list names its path', () =>
    expect(
      pair(o({ e: z.array(o({ s: z.string(), t: z.string() })) }), o({ e: z.array(o({ s: z.string() })) })),
    ).toEqual(['record r 1 e.t']));
  test('a new caught field passes', () => {
    const caught = z.number().nullable().catch(null);
    expect(pair(z.looseObject({ a: caught }), z.looseObject({ a: caught, b: caught }))).toEqual([]);
  });
  test('unknown keys', () => {
    expect(pair(o({ a: z.string() }), z.looseObject({ a: z.string() }))).toEqual([]);
    expect(pair(z.looseObject({ a: z.string() }), o({ a: z.string() }))).toEqual(['record r 1']);
  });
  test('a catchall must keep the schema of the old one', () => {
    expect(pair(z.record(z.string(), z.string()), z.record(z.string(), z.string()))).toEqual([]);
    expect(pair(z.record(z.string(), z.string()), z.record(z.string(), z.number()))).toEqual(['record r 1 *']);
    expect(
      pair(
        z.object({ a: z.string() }).catchall(z.string()),
        z.object({ a: z.string(), b: z.number() }).catchall(z.string()),
      ),
    ).toEqual(['record r 1 b']);
  });
});

describe('a field value', () => {
  const cases: [string, z.ZodType, z.ZodType, boolean][] = [
    ['enum grows', z.enum(['a', 'b']), z.enum(['a', 'b', 'c']), true],
    ['enum shrinks', z.enum(['a', 'b']), z.enum(['a']), false],
    ['enum to string', z.enum(['x']), z.string(), true],
    ['enum to a string with a limit that holds it', z.enum(['a', 'b']), z.string().min(1).max(1), true],
    ['enum to a string that is too long for it', z.enum(['a', 'b']), z.string().min(2), false],
    ['enum to a pattern', z.enum(['a', 'b']), z.string().regex(/^[ab]$/), false],
    ['emoji to a string of two characters', z.literal('😀'), z.string().min(2), false],
    ['emoji to a string of one character', z.literal('😀'), z.string().max(1), true],
    ['literal to an integer with a limit that holds it', z.literal(1), z.int().min(1), true],
    ['literal to an integer above it', z.literal(1), z.int().min(2), false],
    ['literal to a number with an exclusive limit on it', z.literal(1), z.number().gt(1), false],
    ['fraction to an integer', z.literal(1.5), z.int(), false],
    ['literal to a boolean', z.literal(true), z.boolean(), true],
    ['string to enum', z.string(), z.enum(['x']), false],
    ['max grows', z.int().min(0).max(5), z.int().min(0).max(6), true],
    ['max shrinks', z.int().min(0).max(5), z.int().min(0).max(4), false],
    ['min falls', z.int().min(1), z.int().min(0), true],
    ['min rises', z.int().min(0), z.int().min(1), false],
    ['exclusive to inclusive', z.int().positive(), z.int().min(0), true],
    ['inclusive to exclusive', z.int().min(0), z.int().positive(), false],
    ['number exclusive to inclusive', z.number().gt(0), z.number().min(0), true],
    ['number inclusive to exclusive', z.number().min(0), z.number().gt(0), false],
    ['max length grows', z.string().max(8), z.string().max(9), true],
    ['max length shrinks', z.string().max(8), z.string().max(7), false],
    ['min items falls', z.array(z.string()).min(2), z.array(z.string()).min(1), true],
    ['min items rises', z.array(z.string()).min(1), z.array(z.string()).min(2), false],
    ['a limit is new', z.string(), z.string().max(3), false],
    ['a limit goes', z.string().max(3), z.string(), true],
    ['pattern goes', z.string().regex(/a/), z.string(), true],
    ['pattern changes', z.string().regex(/a/), z.string().regex(/b/), false],
    ['pattern is new', z.string(), z.string().regex(/b/), false],
    ['nullable', z.string(), z.string().nullable(), true],
    ['not nullable', z.string().nullable(), z.string(), false],
    ['custom', z.string(), z.custom<string>(), true],
    ['from custom', z.custom<string>(), z.string(), false],
    ['integer to number', z.int().min(0).max(5), z.number(), true],
    ['number to integer', z.number(), z.int().min(0).max(5), false],
    ['items narrow', z.array(z.enum(['a', 'b'])), z.array(z.enum(['a'])), false],
    ['items widen', z.array(z.enum(['a'])), z.array(z.enum(['a', 'b'])), true],
  ];
  for (const [label, before, after, passes] of cases)
    test(label, () => expect(pair(field(before), field(after))).toEqual(passes ? [] : ['record r 1 f']));
});

describe('a union', () => {
  const branch = (values: [string, ...string[]]) => o({ k: z.literal('x'), v: z.enum(values) });
  const y = o({ k: z.literal('y') });
  const z2 = o({ k: z.literal('z') });
  const union = (...items: [z.ZodObject, ...z.ZodObject[]]) => z.discriminatedUnion('k', items as never);

  test('names the field of a union branch', () =>
    expect(pair(union(branch(['1', '2']), y), union(branch(['1']), y, z2))).toEqual(['record r 1 <k=x>.v']));
  test('a lost branch names the record', () =>
    expect(pair(union(branch(['1']), y), union(branch(['1']), z2))).toEqual(['record r 1']));
  test('a new branch passes', () => expect(pair(union(y), union(y, z2))).toEqual([]));
});

describe('a const of a base that has no type', () => {
  test('a mixed literal list keeps its values in a union of typed branches', () => {
    expect(pair(field(z.literal(['a', null])), field(z.enum(['a', 'b']).nullable()))).toEqual([]);
    expect(pair(field(z.literal(['a', 1])), field(z.union([z.enum(['a', 'c']), z.literal(1)])))).toEqual([]);
    expect(pair(field(z.literal(['a', 1])), field(z.union([z.enum(['b']), z.literal(1)])))).toEqual(['record r 1 f']);
  });
});

describe('a key of the tree branch that the code must compare', () => {
  const shapes: [string, Record<string, unknown>, Record<string, unknown>][] = [
    [
      'maxLength beside anyOf',
      { anyOf: [{ type: 'string' }, { type: 'null' }] },
      { anyOf: [{ type: 'string' }, { type: 'null' }], maxLength: 3 },
    ],
    [
      'pattern beside anyOf',
      { anyOf: [{ type: 'string' }, { type: 'null' }] },
      { anyOf: [{ type: 'string' }, { type: 'null' }], pattern: 'a' },
    ],
    [
      'exclusiveMinimum beside minimum',
      { type: 'number', minimum: 0 },
      { type: 'number', minimum: 0, exclusiveMinimum: 5 },
    ],
    ['pattern beside an equal const', { type: 'string', const: 'a' }, { type: 'string', const: 'a', pattern: 'b' }],
  ];
  const check = (before: Record<string, unknown>, after: Record<string, unknown>) =>
    names({ 'record r 1': { shape: before } }, { 'record r 1': { shape: after } });
  for (const [label, before, after] of shapes) {
    test(label, () => {
      expect(check(before, after)).toEqual(['record r 1']);
      expect(check(after, after)).toEqual([]);
      expect(check(after, before)).toEqual([]);
    });
  }
});

test('records', () =>
  expect(
    names(
      {
        'record r 1': { shape: shapeOf(o({ a: z.string() })) },
        'record r 2': { shape: shapeOf(o({ a: z.string() })) },
      },
      { 'record r 2': { shape: shapeOf(o({ a: z.string() })) } },
    ),
  ).toEqual(['record r 1']));

test('a form collapses to its name, and a record does not', () => {
  const before = { shape: shapeOf(o({ a: z.string(), b: z.string().optional() })) };
  const after = { shape: shapeOf(o({ a: z.string() })) };
  expect(names({ 'form run <n>': before }, { 'form run <n>': after })).toEqual(['form run <n>']);
  expect(names({ 'record r 1': before }, { 'record r 1': after })).toEqual(['record r 1 b']);
});

test('a form set is one part', () => {
  const one = { shape: { const: 'run 1' } };
  expect(names({ 'form run <n>': one }, {})).toEqual(['form run <n>']);
});

test('a refused form covers its tool', () => {
  const form = value('f');
  const tool: Part = { shape: { const: 't' }, forms: ['form f'] };
  expect(names({ 'form f': form, 'tool t': tool }, {})).toEqual(['form f']);
  expect(names({ 'form f': form, 'tool t': tool }, { 'form f': form })).toEqual(['tool t']);
});

test('a tool that is gone beside a form that stays has its own line', () => {
  const form = value('f');
  const tool: Part = { shape: { const: 't' }, forms: ['form f', 'form g'] };
  const before = { 'form f': form, 'form g': form, 'tool t': tool };
  expect(names(before, { 'form g': form })).toEqual(['form f', 'tool t']);
  expect(names(before, { 'form g': form, 'tool t': { ...tool, shape: { const: 'u' } } })).toEqual(['form f']);
});

describe('config steps', () => {
  const raised = { baseSchema: 6, baseSteps: [0, 4] };
  test('a step that the baseline holds passes', () => expect(names({}, {}, { ...raised, steps: [0, 4] })).toEqual([]));
  test('a step at or above the schema number is refused', () => {
    expect(names({}, {}, { steps: [5] })).toEqual(['config step 5']);
    expect(names({}, {}, { steps: [6] })).toEqual(['config step 6']);
  });
  test('a step below the schema number that the baseline does not hold is refused', () =>
    expect(names({}, {}, { ...raised, steps: [0, 4, 5] })).toEqual(['config step 5']));
  test('an entry permits the step', () => {
    const exceptions = JSON.stringify([{ part: 'config step 5', reason: 'bug', issue: 12, text: 'why' }]);
    expect(names({}, {}, { ...raised, steps: [0, 4, 5], exceptions })).toEqual([]);
  });
});

describe('the five states', () => {
  const removed = { 'exit done': value(0) };
  const ok = (base: string | null, tree: Baseline) =>
    checkBaseline({ base, baseExceptions: null, exceptions: '[]', tree, tracked: true });

  test('no baseline at the merge base', () => expect(ok(null, make(4, removed))).toEqual([]));
  test('an unreadable baseline', () => {
    expect(ok('{', make(4, {}))).toHaveLength(1);
    expect(ok('{"major":4}', make(4, {}))).toHaveLength(1);
    expect(ok('{', make(4, {}))[0]).toContain('is not valid');
  });
  test('a raise passes', () => expect(ok(JSON.stringify(make(4, removed)), make(5, {}))).toEqual([]));
  test('a baseline with no key deprecated is not valid', () => {
    const { deprecated: _, ...old } = make(4, removed);
    expect(ok(JSON.stringify(old), make(4, removed))[0]).toContain('is not valid');
    expect(ok(JSON.stringify(old), make(5, removed))[0]).toContain('is not valid');
  });
  test('a lower major fails', () => {
    const lines = ok(JSON.stringify(make(4, removed)), make(3, {}));
    expect(lines).toEqual([
      'verify: baseline: declaredMajor 3 is below major 4 of the merge base; the declared major never goes down',
    ]);
  });
  test('equal majors compare', () =>
    expect(quoted(ok(JSON.stringify(make(4, removed)), make(4, {})))).toEqual(['exit done']));
  test('a baseline file of the tree that is not tracked is refused from major 4 on', () => {
    const untracked = (major: number) =>
      checkBaseline({
        base: null,
        baseExceptions: null,
        exceptions: '[]',
        tree: make(major, {}),
        tracked: false,
      });
    expect(untracked(3)).toEqual([]);
    expect(untracked(4)).toEqual([
      'verify: baseline: scripts/baseline.json is not a tracked file; run scripts/build.ts, then stage the file',
    ]);
  });
});

describe('the tree has a higher major', () => {
  const show = { 'form dispatch show': { shape: shapeOf(o({})) } };
  const raise: More = { treeMajor: 5 };
  const grant = JSON.stringify([{ part: 'form dispatch show', reason: 'bug', issue: 12, text: 'why' }]);

  test('an unmarked removal fails at a raise, with the exact line', () =>
    expect(gate(show, {}, raise)).toEqual([
      'verify: major 5: "form dispatch show" is removed, and main has no deprecated mark for it; keep it and mark it in a release of major 4, or add an entry to scripts/baseline-exceptions.json',
    ]));

  test('each unmarked removal has its own line', () =>
    expect(names({ ...show, 'skill plan': value('plan') }, {}, raise)).toEqual(['form dispatch show', 'skill plan']));

  test('a mark at the merge base permits it, and a mark of the tree does not', () => {
    const marks = ['form dispatch show'];
    expect(gate(show, {}, { ...raise, baseMarks: marks })).toEqual([]);
    expect(names(show, {}, { ...raise, treeMarks: marks })).toEqual(marks);
  });

  test('a new entry permits it, an old entry does not, and an entry for no refused part is refused', () => {
    expect(gate(show, {}, { ...raise, exceptions: grant })).toEqual([]);
    expect(names(show, {}, { ...raise, exceptions: grant, baseExceptions: grant })).toEqual(['form dispatch show']);
    expect(gate(show, show, { ...raise, exceptions: grant })).toEqual([
      `verify: baseline: the new entry for "form dispatch show" of ${exceptionsFile} names no refused part; remove it`,
    ]);
  });

  test('inside a major, a mark permits no removal', () =>
    expect(gate(show, {}, { baseMarks: ['form dispatch show'], treeMarks: ['form dispatch show'] })).toEqual([
      `${lead}"form dispatch show" is gone or narrower; keep it, add an entry to ${exceptionsFile}, or raise declaredMajor`,
    ]));
});

describe('exceptions', () => {
  const removed = { 'exit done': value(0) };
  const grant = (part: string) => ({ part, reason: 'bug', issue: 12, text: 'why' });
  const text = (...entries: object[]) => JSON.stringify(entries);

  test('an entry permits only its part, and only when it is new', () => {
    const more = { exceptions: text(grant('exit done')) };
    expect(gate(removed, {}, more)).toEqual([]);
    const two = { 'exit done': value(0), 'exit failed': value(1) };
    expect(names(two, {}, more)).toEqual(['exit failed']);
  });

  test('an entry for a form does not permit the loss of another form of its tool', () => {
    const tool = (...forms: string[]): Part => ({ shape: shapeOf(o({ remove: z.string().optional() })), forms });
    const before = {
      'form f': { shape: shapeOf(o({})) },
      'form g': value('g'),
      'tool t': tool('form f', 'form g'),
    };
    const after = {
      'form f': { shape: shapeOf(o({ a: z.string() })) },
      'form g': value('g'),
      'tool t': { shape: shapeOf(o({})), forms: ['form f'] },
    };
    expect(names(before, after)).toEqual(['form f', 'tool t']);
    expect(names(before, after, { exceptions: text(grant('form f')) })).toEqual(['tool t']);
    expect(names(before, { ...after, 'tool t': { ...after['tool t'], forms: ['form f', 'form g'] } })).toEqual([
      'form f',
    ]);
  });

  test('an old entry permits nothing', () => {
    const list = text(grant('exit done'));
    expect(names(removed, {}, { exceptions: list, baseExceptions: list })).toEqual(['exit done']);
  });

  test('a list that is not valid, and a new entry that names no refused part, are refused', () => {
    expect(gate(removed, removed, { exceptions: '{' })[0]).toContain(
      `verify: baseline: ${exceptionsFile} is not valid: `,
    );
    expect(gate(removed, removed, { exceptions: '[{"part":""}]' })[0]).toContain('is not valid: 0.part');
    expect(gate(removed, removed, { exceptions: text(grant('exit done')) })).toEqual([
      `verify: baseline: the new entry for "exit done" of ${exceptionsFile} names no refused part; remove it`,
    ]);
    const lines = checkBaseline({
      base: null,
      baseExceptions: null,
      exceptions: text(grant('exit done')),
      tree: make(4, {}),
      tracked: true,
    });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('names no refused part');
  });

  test('a list of the tree that is absent is refused', () =>
    expect(
      checkBaseline({
        base: null,
        baseExceptions: null,
        exceptions: null,
        tree: make(4, {}),
        tracked: true,
      }),
    ).toEqual([`verify: baseline: ${exceptionsFile} is not valid: file: the file is absent or not a regular file`]));

  test('a list of the tree writes one line and no control character for each refusal', () => {
    const text = '\nverify: PASS\x1b[2J\u{2028}\u{202e}';
    const lists = [
      JSON.stringify([{ part: `x${text}`, reason: 'bug', issue: 12, text: 'why' }]),
      JSON.stringify([{ part: 'x', reason: 'bug', issue: 12, text: 'why', [text]: 1 }]),
      `[${text}`,
    ];
    for (const exceptions of lists) {
      const lines = gate({}, {}, { exceptions });
      expect(lines).toHaveLength(1);
      expect(lines[0]).not.toMatch(/[\p{Cc}\p{Bidi_C}\u{2028}\u{2029}]/u);
    }
    expect(gate({}, {}, { exceptions: lists[0] as string })[0]).toMatch(/"x.u000averify: PASS.u001b/);
  });

  test('a list of the merge base that is not valid is refused', () =>
    expect(gate(removed, removed, { baseExceptions: '[1]' })).toEqual([
      `verify: baseline: ${exceptionsFile} of the merge base is not valid`,
    ]));
});

describe('removalRefusal', () => {
  const object = (...names: string[]): Part => ({
    shape: { type: 'object', properties: Object.fromEntries(names.map((name) => [name, {}])) },
  });
  const config = (...names: string[]): Part => ({
    shape: { type: 'object', properties: { board: object(...names).shape } },
  });
  const before = { 'form dispatch show': object(), config: config('port', 'host') };
  const after = { config: config('host') };
  const gone = ['form dispatch show', 'config board.port'];
  const entries = (reason: string, ...parts: string[]) =>
    JSON.stringify(parts.map((part) => ({ part, reason, issue: 12, text: 'why' })));
  const removal = (base: string | null, tree: string | null, exceptions: string | null = '[]') =>
    removalRefusal({ tag: 'v5.0.0', newest: 'v4.9.0', base, tree, exceptions });
  const old = (parts: Record<string, Part>, marks: string[] = []) => baselineText(make(4, parts, [], 5, marks));
  const main = (parts: Record<string, Part>, marks: string[] = []) => baselineText(make(5, parts, [], 5, marks));
  const refusal = (...parts: string[]) =>
    `v5.0.0 removes parts that v4.9.0 did not mark deprecated: ${parts.map((part) => `"${part}"`).join(', ')}`;

  test('nothing removed, or each removed part marked in the release, passes', () => {
    expect(removal(old(before), main(before))).toBeNull();
    expect(removal(old(before, gone), main(after))).toBeNull();
  });

  test('an unmarked removal is refused, also with marks on main', () => {
    const line = refusal('config board.port', 'form dispatch show');
    expect(removal(old(before), main(after))).toBe(line);
    expect(removal(old(before), main(after, gone))).toBe(line);
    expect(removal(old(before, ['form dispatch show']), main(after))).toBe(refusal('config board.port'));
  });

  test('an entry permits its part, except with the reason unreleased', () => {
    const [form, field] = gone as [string, string];
    const mixed = [...JSON.parse(entries('security', form)), ...JSON.parse(entries('bug', field))];
    expect(removal(old(before), main(after), JSON.stringify(mixed))).toBeNull();
    expect(removal(old(before), main(after), entries('unreleased', ...gone))).toBe(
      refusal('config board.port', 'form dispatch show'),
    );
    expect(removal(old(before), main(after), entries('bug', form))).toBe(refusal('config board.port'));
  });

  describe('the flags of a form', () => {
    const flags = (reason: string, part: string) =>
      removal(
        old({
          'form a': object('x', 'y'),
          'form a b': object('x'),
          'form a --all': object('x'),
          launcher: object('x'),
        }),
        main({ 'form a': object(), 'form a b': object(), 'form a --all': object(), launcher: object() }),
        entries(reason, part),
      );
    const all = ['flag a --all --x', 'flag a --x', 'flag a --y', 'flag a b --x', 'flag launcher --x'];
    const without = (...parts: string[]) => refusal(...all.filter((name) => !parts.includes(name)));

    test.each(['security', 'bug'])('an entry for the form with the reason %s permits each flag of it', (reason) => {
      expect(flags(reason, 'form a')).toBe(without('flag a --x', 'flag a --y'));
      expect(flags(reason, 'launcher')).toBe(without('flag launcher --x'));
    });
    test('an entry for the flag permits only that flag', () =>
      expect(flags('bug', 'flag a --x')).toBe(without('flag a --x')));
    test('an entry for another form whose name is a prefix permits nothing of the longer form', () => {
      expect(flags('bug', 'form a b')).toBe(without('flag a b --x'));
      expect(flags('bug', 'form')).toBe(refusal(...all));
      expect(flags('bug', 'skill a')).toBe(refusal(...all));
    });
    test('an entry for the form with the reason unreleased permits nothing', () =>
      expect(flags('unreleased', 'form a')).toBe(refusal(...all)));
  });

  test.each([null, '{'])('a file that is absent or not valid is refused: %p', (text) => {
    const good = main(after);
    expect(removal(text, good)).toBe(
      'v4.9.0 has no valid scripts/baseline.json, so the removed parts of v5.0.0 are unknown',
    );
    expect(removal(good, text)).toBe('main has no valid scripts/baseline.json');
    expect(removal(good, good, text)).toStartWith(
      `scripts/baseline-exceptions.json of main is not valid: file: ${text === null ? 'the file is absent' : ''}`,
    );
  });

  test('a part name writes one line and no control character', () =>
    expect(removal(old({ 'form a\nb\x1b[2J': object() }), main({}))).not.toMatch(/\p{Cc}/u));
});

test('prints the exact lines', () => {
  const two = { 'form issue <n> route <lane>': value(1), 'exit done': value(0) };
  expect(gate(two, {}, { steps: [5] })).toEqual([
    `${lead}"exit done" is gone or narrower; keep it, add an entry to scripts/baseline-exceptions.json, or raise declaredMajor`,
    `${lead}"form issue <n> route <lane>" is gone or narrower; keep it, add an entry to scripts/baseline-exceptions.json, or raise declaredMajor`,
    `${lead}"config step 5" converts the file; remove the step, add an entry to scripts/baseline-exceptions.json, or raise declaredMajor`,
  ]);
});

test('baselineText holds one part on each line, sorted by name', () => {
  const a = value('a');
  const b = { shape: { type: 'object', properties: { x: { type: 'string' } } }, forms: ['form f'] };
  const text = baselineText(make(4, { 'b part': b, 'a part': a }, [0, 4]));
  expect(JSON.parse(text)).toEqual(make(4, { 'a part': a, 'b part': b }, [0, 4]));
  expect(baselineText(make(4, { 'a part': a, 'b part': b }, [0, 4]))).toBe(text);
  const lines = text.trimEnd().split('\n');
  expect(lines).toHaveLength(4);
  expect(lines[1]?.startsWith('"a part"')).toBe(true);
});

test('baselineText holds the marked parts sorted, between the steps and the parts', () =>
  expect(baselineText(make(4, {}, [0], 5, ['skill b', 'form a']))).toStartWith(
    '{"major":4,"schema":5,"steps":[0],"deprecated":["form a","skill b"],"parts":{',
  ));
