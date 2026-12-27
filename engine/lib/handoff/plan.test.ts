import { describe, expect, test } from 'bun:test';
import { PlanError, parseBrief } from './plan.ts';

const header = ['## Plan', '', 'Lessons read at: abc1234', '', '## Global Constraints', '', '- Keep it small.'].join(
  '\n',
);
const cap = 'CAP: J1 V0 B2 N1 S1 X0 = 5 → sonnet/medium';
const task = (body: string[], heading = '### Task 2: The pure parts') => [heading, '', ...body].join('\n');
const body = [cap, 'CAP reason: J1 covers the words.', '', '**Lesson rules:**', '`.celetis/lessons/one.md` One'];
const brief = (text: string, head = header) => `${head}\n\n---\n\n${text}\n`;

describe('parseBrief', () => {
  test('reads the values of the task', () => {
    expect(parseBrief(brief(task(body)), '2')).toEqual({
      title: 'The pure parts',
      digits: [1, 0, 2, 1, 1, 0],
      bias: 0,
      reason: 'J1 covers the words.',
      lessons: ['one'],
      readAt: 'abc1234',
      unnamed: null,
    });
  });

  test('reads a bias', () => {
    const line = 'CAP: J1 V0 B2 N1 S1 X0 = 6 +b1 → sonnet/high';
    expect(parseBrief(brief(task([line, ...body.slice(1)])), '2').bias).toBe(1);
  });

  test('a negative bias is refused', () => {
    const line = 'CAP: J1 V0 B2 N1 S1 X0 = 5 +b-1 → a/b';
    expect(() => parseBrief(brief(task([line, ...body.slice(1)])), '2')).toThrow(
      'Task 2: the CAP line has the bias -1, below 0',
    );
  });

  test('takes the values from the task, not from a quote in the header or in a fence', () => {
    const quoted = [
      header,
      '',
      '```',
      'Lessons read at: none',
      'CAP: J2 V2 B2 N2 S2 X2 = 12 → fable/max',
      '```',
      '',
      'CAP: J2 V2 B2 N2 S2 X2 = 12 → fable/max',
      'CAP reason: wrong',
      '`.celetis/lessons/wrong.md` Wrong',
    ].join('\n');
    const fenced = [
      '~~~',
      'CAP: J0 V0 B0 N0 S0 X0 = 0 → x/y',
      'CAP reason: fenced',
      '`.celetis/lessons/fenced.md` F',
      '~~~',
    ];
    const parsed = parseBrief(brief(task([...fenced, ...body]), quoted), '2');
    expect(parsed.digits).toEqual([1, 0, 2, 1, 1, 0]);
    expect(parsed.reason).toBe('J1 covers the words.');
    expect(parsed.lessons).toEqual(['one']);
    expect(parsed.readAt).toBe('abc1234');
  });

  test('a longer fence closes only with a fence of its own length', () => {
    const lines = ['````', '```', 'CAP: J0 V0 B0 N0 S0 X0 = 0 → x/y', '```', '````', ...body];
    expect(parseBrief(brief(task(lines)), '2').digits).toEqual([1, 0, 2, 1, 1, 0]);
  });

  test('a line of inline code with three marks opens no fence', () => {
    const lines = [...body.slice(0, 2), '```code```', '`.celetis/lessons/one.md` One'];
    expect(parseBrief(brief(task(lines)), '2').lessons).toEqual(['one']);
  });

  test('accepts trailing spaces and carriage returns', () => {
    const lines = body.map((line) => `${line}   `);
    const text = brief(task(lines, '### Task 2: The pure parts  '), `${header.replace('abc1234', 'abc1234 ')}`)
      .split('\n')
      .join('\r\n');
    expect(parseBrief(text, '2')).toEqual({
      title: 'The pure parts',
      digits: [1, 0, 2, 1, 1, 0],
      bias: 0,
      reason: 'J1 covers the words.',
      lessons: ['one'],
      readAt: 'abc1234',
      unnamed: null,
    });
  });

  test('reads the lesson lines of each form, and skips the copied bodies', () => {
    const lines = [
      ...body.slice(0, 2),
      '`.celetis/lessons/a.md` A (digest 1234)',
      'The copied rule of A.',
      'It mentions `.celetis/lessons/ghost.md` in a sentence.',
      '- `.celetis/lessons/b.md` B   ',
      '  * `.celetis/lessons/c.md` C',
      '1. `.celetis/lessons/d.md` D',
      '`.celetis/lessons/a.md` A again',
    ];
    expect(parseBrief(brief(task(lines)), '2').lessons).toEqual(['a', 'b', 'c', 'd']);
  });

  test('gives no lesson for a task with no lesson line', () => {
    expect(parseBrief(brief(task(body.slice(0, 2))), '2').lessons).toEqual([]);
  });

  test('takes the task of the number and not the task of a longer number', () => {
    const text = brief(task(body, '### Task 10: Other'));
    expect(() => parseBrief(text, '1')).toThrow(PlanError);
    expect(parseBrief(text, '10').title).toBe('Other');
  });

  test('refuses a brief with no heading of the task', () => {
    expect(() => parseBrief(brief(task(body, '### Task 3: x')), '2')).toThrow(/Task 2/);
  });

  test('refuses a task with no CAP line and names the line', () => {
    expect(() => parseBrief(brief(task(body.slice(1))), '2')).toThrow(/CAP:/);
  });

  test('refuses a digit above 2', () => {
    const line = 'CAP: J1 V0 B3 N1 S1 X0 = 6 → sonnet/medium';
    expect(() => parseBrief(brief(task([line, ...body.slice(1)])), '2')).toThrow(/above 2/);
  });

  test('refuses a task with no CAP reason and names the line', () => {
    expect(() => parseBrief(brief(task([body[0] as string, ...body.slice(2)])), '2')).toThrow(/CAP reason:/);
  });

  test.each([
    ['no line', header.replace('Lessons read at: abc1234', '')],
    ['the value none', header.replace('abc1234', 'none')],
    ['the value None with spaces', header.replace('abc1234', ' None  ')],
  ])('refuses a plan with %s and names the cure', (_name, head) => {
    const failure = (() => {
      try {
        parseBrief(brief(task(body), head), '2');
      } catch (error) {
        return error as Error;
      }
    })();
    expect(failure).toBeInstanceOf(PlanError);
    expect(failure?.message).toContain('Lessons read at:');
    expect(failure?.message).toContain('"The finding" of task-lessons.md');
    expect(failure?.message).toContain('local plan');
  });

  test('refuses a revision that looks like a flag', () => {
    expect(() => parseBrief(brief(task(body), header.replace('abc1234', '--all')), '2')).toThrow(PlanError);
  });
});

const review = 'Run <plugin>/references/procedures/design/review.md, "The design review".';
const motion = 'Run <plugin>/references/procedures/design/motion-pass.md.';
const gapOf = (lines: string[], head = header) => parseBrief(brief(task([...body, ...lines]), head), '2').unnamed;
const line = (value: string) => `**Child agents:** ${value}`;

describe('the child agents of a task', () => {
  const both = ['Assessment A', 'Assessment B'];
  const file = '<plugin>/references/procedures/design/review.md';

  test('a design-review task with no line, as in #640', () => {
    expect(gapOf(['**Read first:**', `- \`<plugin>/references/procedures/design/build.md\``, review])).toEqual({
      procedures: [file],
      missing: both,
      required: both,
    });
  });

  test('no refusal', () => {
    for (const lines of [
      [review, line('Assessment A, Assessment B')],
      [review, 'Child agents: `Assessment A` and `Assessment B`, then more words.'],
      [review, `- ${line('Assessment B, Assessment A')}   `],
      [review, line('none, because the screen is native')],
      ['~~~', review, '~~~'],
      ['Edit plugins/celetis/references/procedures/design/review.md.'],
      ['Build the list.'],
    ])
      expect(gapOf(lines)).toBeNull();
    expect(gapOf([], `${header}\n${review}`)).toBeNull();
  });

  test('refuses a value that misses a name', () => {
    for (const [value, missing] of [
      ['Assessment A', ['Assessment B']],
      ['Assessments A and B', both],
      ['Assessment Ab, Assessment B', ['Assessment A']],
      ['none', both],
      ['none, because   ', both],
      ['', both],
    ] as const)
      expect(gapOf([review, line(value)])?.missing).toEqual([...missing]);
    expect(gapOf([review, '~~~', line('Assessment A, Assessment B'), '~~~'])?.missing).toEqual(both);
    expect(gapOf([review, line('Assessment A'), line('Assessment A, Assessment B')])?.missing).toEqual([
      'Assessment B',
    ]);
  });

  test('takes the motion pass, and both procedures', () => {
    expect(gapOf([motion])?.missing).toEqual(['impeccable-motion-reviewer']);
    expect(gapOf([review, motion, line('impeccable-motion-reviewer')])).toEqual({
      procedures: [file],
      missing: both,
      required: [...both, 'impeccable-motion-reviewer'],
    });
  });
});
