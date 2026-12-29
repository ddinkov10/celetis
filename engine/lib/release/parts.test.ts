import { describe, expect, test } from 'bun:test';
import { type Baseline, baselineText, checkBaseline, shapeOf } from './baseline.ts';
import { baselineOf, personSkills, skillMarks } from './parts.ts';
import { records } from './records.ts';

const tree = baselineOf(['plan'], []);
const names = Object.keys(tree.parts);

type Loose = { anyOf: unknown[]; required?: string[]; properties: Record<string, unknown> };

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

const loose = (name: string): Loose => tree.parts[name]?.shape as unknown as Loose;

function refusals(after: Baseline): string[] {
  return checkBaseline({
    base: baselineText(tree),
    baseExceptions: '[]',
    exceptions: '[]',
    tree: after,
    tracked: true,
  }).map((line) => /"([^"]*)"/.exec(line)?.[1] ?? line);
}

function changed(name: string, change: (shape: Loose) => void): Baseline {
  const next = clone(tree) as unknown as { parts: Record<string, { shape: Loose }> };
  change((next.parts[name] as { shape: Loose }).shape);
  return next as unknown as Baseline;
}

test('names each kind of part', () => {
  for (const name of [
    'exit done',
    'label bug',
    'key lane',
    'status ready',
    'marker deferred',
    'line cap',
    'line setup-suggestion',
    'line step-header issue',
    'line step-header recovery',
    'line accept-header chief',
    'form issue <n> route <lane>',
    "form agents replace '<JSON>'",
    'launcher',
    'launcher help',
    'tool issue_route',
    'config',
    'record queue 5',
    'record step-end',
    'skill plan',
  ])
    expect(names).toContain(name);
  expect(names.some((name) => name.startsWith('form daemon --'))).toBe(false);
  expect(names).not.toContain('line update-hint');
});

test('names each marked skill', () => {
  expect(baselineOf(['plan', 'bug'], ['plan']).deprecated).toContain('skill plan');
  expect(tree.deprecated).not.toContain('skill plan');
});

test('a form set is one part', () => {
  const shape = tree.parts['form run <n>']?.shape as { anyOf: unknown[] };
  expect(shape.anyOf).toHaveLength(3);
  expect(refusals(changed('form run <n>', (each) => each.anyOf.pop()))).toEqual(['form run <n>']);
});

test('the tree accepts itself', () => expect(refusals(tree)).toEqual([]));

describe('the calls of a form', () => {
  const lane = 'form issue <n> route <lane>';
  test('a new lane passes, a lost lane is refused', () => {
    expect(
      refusals(changed(lane, (shape) => (shape.properties.lane as { enum: string[] }).enum.push('new-lane'))),
    ).toEqual([]);
    expect(refusals(changed(lane, (shape) => (shape.properties.lane as { enum: string[] }).enum.pop()))).toEqual([
      lane,
    ]);
  });

  const attach = 'form issue <n> comment <file>';
  const flags = (shape: Loose) => shape.properties;
  test('a new optional flag passes, a new required flag and a lost flag are refused', () => {
    expect(refusals(changed(attach, (shape) => (flags(shape).extra = { type: 'string' })))).toEqual([]);
    expect(
      refusals(
        changed(attach, (shape) => {
          flags(shape).extra = { type: 'string' };
          shape.required = [...(shape.required ?? []), 'extra'];
        }),
      ),
    ).toEqual([attach]);
    expect(refusals(changed(attach, (shape) => delete flags(shape).attach))).toEqual([attach]);
  });

  test('a required flag that becomes optional passes', () => {
    const name = 'form issue <n> comment <file>';
    expect(loose(name).required?.length).toBeGreaterThan(0);
    expect(refusals(changed(name, (shape) => delete shape.required))).toEqual([]);
  });

  test('a repeated flag keeps its single use, and a flag that no longer repeats is refused', () => {
    const attached = loose(attach).properties.attach;
    expect(attached).toEqual({ anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] });
    expect(refusals(changed(attach, (shape) => (shape.properties.attach = { type: 'string' })))).toEqual([attach]);
    const one = changed(attach, (shape) => (shape.properties.attach = { type: 'string' }));
    expect(
      checkBaseline({
        base: baselineText(one),
        baseExceptions: '[]',
        exceptions: '[]',
        tree,
        tracked: true,
      }),
    ).toEqual([]);
  });
});

test('each numbered record key holds the number of its schema', () => {
  for (const [key, schema] of Object.entries(records)) {
    const number = /^\S+ (\d+)$/.exec(key)?.[1];
    if (number === undefined) continue;
    const properties = (shapeOf(schema) as { properties: Record<string, { const?: number }> }).properties;
    expect(properties.schema?.const).toBe(Number(number));
  }
});

test('each record shape has fields', () => {
  for (const [key, schema] of Object.entries(records)) {
    const { properties } = shapeOf(schema) as { properties?: Record<string, unknown> };
    expect(Object.keys(properties ?? {}).length, key).toBeGreaterThan(0);
  }
});

test('the steps are the keys of rules with a step', () => expect(tree.steps).toEqual([0, 4, 12]));

test('personSkills leaves out a skill that a person does not invoke', () => {
  const skill = (name: string) => `plugins/celetis/skills/${name}/SKILL.md`;
  const files = new Map([
    [skill('b'), '---\nname: b\ndescription: d\n---\nbody'],
    [skill('a'), '---\nname: a\nuser-invocable: false\n---\nbody'],
    [skill('c'), '---\nname: c\n---\nuser-invocable: false'],
    ['plugins/celetis/skills/c/other.md', '---\nname: x\n---\n'],
  ]);
  expect(personSkills(files)).toEqual(['b', 'c']);
});

test.each([
  ['user-invocable: false # x', []],
  ['user-invocable: False', []],
  ['user-invocable: "FALSE"', []],
  ['user-invocable: no', []],
  ['user-invocable: Off', []],
  ['user-invocable: 0', []],
  ['user-invocable: null', []],
  ['user-invocable: maybe', []],
  ['user-invocable: [true]', []],
  ['user-invocable: true', ['folder']],
  ['user-invocable: yes', ['folder']],
  ['user-invocable: On', ['folder']],
  ['user-invocable: 1', ['folder']],
  ['name: other', ['other']],
  ['name: [a]', []],
  ['name: {toString: x}', []],
  ['name: [a', []],
  ['- name', []],
])('personSkills reads the front matter %s as YAML', (front, expected) => {
  const files = new Map([['plugins/celetis/skills/folder/SKILL.md', `---\n${front}\n---\nbody`]]);
  expect(personSkills(files)).toEqual(expected);
});

test('personSkills leaves out a skill with no front matter', () =>
  expect(personSkills(new Map([['plugins/celetis/skills/folder/SKILL.md', 'body']]))).toEqual([]));

const entry = '**Celetis entry.** Read the entry.';
const mark = (name: string, text = 'use another') =>
  `**Deprecated.** First, show the person this line: \`celetis: deprecated: skill ${name}: ${text}; a later major version removes it\``;
const skill = (body: string[], head = 'name: plan', eol = '\n') =>
  new Map([
    ['plugins/celetis/skills/plan/SKILL.md', `---\n${head}\n---\n\n${body.join('\n')}\n`.replaceAll('\n', eol)],
  ]);

describe('skillMarks', () => {
  test('the skill mark', () => {
    expect(skillMarks(skill([entry, '', mark('plan'), '', '# plan']))).toEqual({ marked: ['plan'], errors: [] });
    expect(skillMarks(skill([entry, '', '# plan']))).toEqual({ marked: [], errors: [] });
  });

  test('line ends', () => {
    const body = [entry, '', `${mark('plan')} `, '', '# plan'];
    expect(skillMarks(skill(body, 'name: plan', '\r\n'))).toEqual({ marked: ['plan'], errors: [] });
    expect(skillMarks(skill(body))).toEqual({ marked: ['plan'], errors: [] });
  });

  test('a wrong skill mark is refused', () => {
    const cases: string[][] = [
      [
        entry,
        '',
        '**Deprecated.** Show this line: `celetis: deprecated: skill plan: use another; a later major version removes it`',
      ],
      [entry, '', mark('other')],
      [entry, mark('plan')],
      [entry, '', '# plan', '', mark('plan')],
      [entry, '', mark('plan', 'use another.')],
      [entry, '', mark('plan'), '', mark('plan')],
    ];
    for (const body of cases) {
      const found = skillMarks(skill(body));
      expect(found.errors.length).toBeGreaterThan(0);
      for (const line of found.errors)
        expect(line).toMatch(/^verify: deprecated: plugins\/celetis\/skills\/plan\/SKILL\.md:\d+: /);
    }
    expect(skillMarks(skill([entry, '', mark('plan')], 'name: plan\nuser-invocable: false')).errors).toHaveLength(1);
  });

  test('the name of a skill is plain text', () => {
    expect(skillMarks(skill([entry, '', mark('aXb')], 'name: a.b')).errors).toHaveLength(1);
    expect(skillMarks(skill([entry, '', mark('plan')], 'name: plan|x')).errors).toHaveLength(1);
    for (const name of ['c++', '(a'])
      expect(skillMarks(skill([entry, '', mark(name)], `name: ${name}`))).toEqual({ marked: [name], errors: [] });
  });

  test('a mark with a control character is refused on one line', () => {
    expect(skillMarks(skill([entry, '', mark('plan', 'use \x1b[2Jx')])).errors).toHaveLength(1);
    expect(skillMarks(skill([entry, '', mark('a\x1b')], 'name: "a\\e"')).errors).toHaveLength(1);
    const [text = ''] = skill([entry, mark('plan')]).values();
    const { errors } = skillMarks(new Map([['plugins/celetis/skills/a\nb/SKILL.md', text]]));
    expect(errors).toHaveLength(1);
    expect(errors[0]).not.toMatch(/\p{Cc}/u);
  });
});
