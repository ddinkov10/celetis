import { describe, expect, test } from 'bun:test';
import { configShape } from '../config/core.ts';
import { commands, type Form, launcherForms } from '../contract/contract.ts';
import { markedForms } from '../contract/deprecated.ts';
import { type Baseline, type Part, shapeOf } from './baseline.ts';
import { baselineOf } from './parts.ts';
import { configPaths, removedParts, unmarkedRemovals } from './removed.ts';

type Parts = Record<string, Part>;

const make = (parts: Parts, deprecated: string[] = []): Baseline => ({
  major: 4,
  schema: 5,
  steps: [],
  deprecated,
  parts,
});
const object = (...names: string[]) => ({
  type: 'object',
  properties: Object.fromEntries(names.map((name) => [name, { type: 'string' }])),
});
const form = (...names: string[]): Part => ({ shape: object(...names) });
const forms = (...lists: string[][]): Part => ({ shape: { anyOf: lists.map((names) => object(...names)) } });
const value = (text: string | number): Part => ({ shape: { const: text } });
const config = (board: object | null): Part => ({
  shape: { type: 'object', properties: { agents: { type: 'string' }, ...(board === null ? {} : { board }) } },
});

test('configPaths', () => {
  const paths = configPaths(shapeOf(configShape));
  for (const path of ['board', 'board.port', 'gates.feature.plan', 'custom']) expect(paths).toContain(path);
  expect(new Set(paths).size).toBe(paths.length);
});

describe('removedParts', () => {
  const cases: [string, Parts, Parts, string[]][] = [
    [
      'a gone form covers its flag and its tool',
      { 'form a': form('x'), 'tool a': { ...form('x'), forms: ['form a'] } },
      {},
      ['form a'],
    ],
    [
      'a gone launcher form and a gone skill',
      { 'skill plan': value('plan'), 'launcher help': form() },
      {},
      ['launcher help', 'skill plan'],
    ],
    ['a gone flag', { 'form a': form('x', 'y') }, { 'form a': form('y') }, ['flag a --x']],
    [
      'a gone flag of a launcher form',
      { launcher: form('x'), 'launcher help': form('y') },
      { launcher: form(), 'launcher help': form() },
      ['flag launcher --x', 'flag launcher help --y'],
    ],
    [
      'a flag that one form of the name keeps',
      { 'form run <n>': forms(['n', 'x'], ['n', 'x', 'y']) },
      { 'form run <n>': forms(['n'], ['n', 'x', 'y']) },
      [],
    ],
    [
      'a flag that no form of the name keeps',
      { 'form run <n>': forms(['n', 'x'], ['n', 'x', 'y']) },
      { 'form run <n>': forms(['n'], ['n', 'y']) },
      ['flag run <n> --x'],
    ],
    [
      'a flag with the name of a literal word',
      { 'form issue <n> state': form('n', 'state') },
      { 'form issue <n> state': form('n') },
      ['flag issue <n> state --state'],
    ],
    [
      'a word of the form is no flag',
      { "form a <n> --all b|c '<JSON>'": form('n', 'all', 'b|c', "'<JSON>'", '--') },
      { "form a <n> --all b|c '<JSON>'": form() },
      [],
    ],
    [
      'a gone field',
      { config: config(object('port', 'host')) },
      { config: config(object('host')) },
      ['config board.port'],
    ],
    ['a gone mapping', { config: config(object('port')) }, { config: config(null) }, ['config board']],
    [
      'a mapping that becomes a string',
      { config: config(object('port')) },
      { config: config({ type: 'string' }) },
      ['config board.port'],
    ],
    [
      'a part of a kind with no mark',
      {
        'exit done': value(0),
        'label bug': value('bug'),
        'record queue 5': form('a'),
        'tool t': { ...form(), forms: [] },
        'contract 4': value(4),
      },
      {},
      [],
    ],
    [
      'a lost enum value and a new required flag',
      { 'form a': { shape: { type: 'object', properties: { x: { enum: ['b', 'c'] } } } } },
      { 'form a': { shape: { type: 'object', properties: { x: { enum: ['b'] }, y: {} }, required: ['y'] } } },
      [],
    ],
  ];
  test.each(cases)('%s', (_, before, after, expected) =>
    expect(removedParts(make(before), make(after))).toEqual(expected),
  );

  test('the flags of each real form', () => {
    const base = baselineOf([], []);
    const bare = Object.fromEntries(Object.keys(base.parts).map((name) => [name, form()]));
    const marked = (each: Form): Form => ({
      ...each,
      deprecated: undefined,
      flags: each.flags.map((flag) => ({ ...flag, deprecated: 'use another' })),
    });
    const flags = markedForms(
      commands.filter(({ internal }) => !internal).flatMap((entry) => entry.forms.map(marked)),
      launcherForms.map(marked),
    );
    expect(flags.length).toBeGreaterThan(0);
    expect(removedParts(base, make({ ...bare, config: base.parts.config as Part }))).toEqual(flags);
  });
});

test('unmarkedRemovals leaves out only a part that the base marks', () => {
  const parts = { 'form a': form('x'), 'form b': form('y') };
  const tree = make({ 'form b': form() }, ['flag b --y']);
  expect(unmarkedRemovals(make(parts, ['form a']), tree)).toEqual(['flag b --y']);
  expect(unmarkedRemovals(make(parts, ['form a', 'flag b --y']), tree)).toEqual([]);
  expect(unmarkedRemovals(make(parts, ['form b']), tree)).toEqual(['flag b --y', 'form a']);
});
