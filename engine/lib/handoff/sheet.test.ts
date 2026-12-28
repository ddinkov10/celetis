import { describe, expect, test } from 'bun:test';
import { closesByOutput, lineForms } from './findings.ts';
import {
  decisionsOf,
  lessonPathsOf,
  missingPlaceholder,
  promptText,
  type SheetInput,
  sheetText,
  templates,
} from './sheet.ts';

const lesson = (name: string) => ({
  path: `.celetis/lessons/${name}.md`,
  digest: `digest-${name}`,
  title: `Title of ${name}`,
  rule: `Rule body of ${name}.`,
});
const common = {
  task: '2',
  title: 'The pure parts',
  plugin: '/p/plugins/celetis',
  host: 'claude',
  sdd: '/s/sdd',
  checkout: '/c/lane',
  brief: '/c/lane/.celetis/scratch/build/497/task-2-brief.md',
  report: '/c/lane/.celetis/scratch/build/497/task-2-report.md',
  custom: null,
  lessons: [lesson('one')],
  changed: [],
  decisions: ['For Task 2: use the sum.'],
};
const implementer: SheetInput = { ...common, kind: 'implementer' };
const reviewer: SheetInput = {
  ...common,
  kind: 'reviewer',
  base: 'BASE1',
  head: 'HEAD1',
  diff: '/c/lane/.celetis/scratch/build/497/review-BASE1..HEAD1.diff',
};
const reReview: SheetInput = {
  ...common,
  kind: 're-review',
  findings: '/c/lane/.celetis/scratch/build/497/findings-2-1.md',
  fixBase: 'FIX1',
  head: 'HEAD2',
  diff: '/c/lane/.celetis/scratch/build/497/review-FIX1..HEAD2.diff',
};

describe('sheetText', () => {
  test.each([implementer, reviewer, reReview])('gives a value for each placeholder of $kind', (input) => {
    const text = sheetText(input);
    const fills = text.split('\n').filter((line) => line.startsWith('- `['));
    expect(fills).toHaveLength(templates[input.kind].placeholders.length);
    templates[input.kind].placeholders.forEach((name, i) => {
      expect(fills[i]).toStartWith(`- \`${name}`);
      expect(fills[i]).toMatch(/`: \S/);
      expect(fills[i]).not.toContain('undefined');
    });
    expect(text).toContain(`${input.sdd}/${templates[input.kind].file}`);
  });

  test('holds the six parts in order', () => {
    const text = sheetText(implementer);
    const at = [
      '## The template',
      '## The checkout',
      '## The build rules',
      '## The project text',
      '## The lesson rules',
      '## The decisions',
    ].map((heading) => text.indexOf(heading));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  test('fills the values of each role', () => {
    const text = sheetText(implementer);
    expect(text).toContain('The pure parts');
    expect(text).toContain(implementer.brief);
    expect(text).toContain('/c/lane');
    expect(text).toContain(implementer.report);
    const second = sheetText(reviewer);
    for (const value of ['BASE1', 'HEAD1', reviewer.diff, reviewer.brief, reviewer.report])
      expect(second).toContain(value);
    const third = sheetText(reReview);
    for (const value of ['FIX1', 'HEAD2', reReview.diff, reReview.findings]) expect(third).toContain(value);
  });

  test('points the global constraints to the plan header of the brief', () => {
    const text = sheetText(reviewer);
    expect(text).toMatch(/\[GLOBAL_CONSTRAINTS\][^\n]*Global Constraints[^\n]*plan header[^\n]*task-2-brief\.md/);
  });

  test('tells the child to report NEEDS_CONTEXT for a placeholder with no value', () => {
    for (const input of [implementer, reviewer, reReview]) {
      const text = sheetText(input);
      expect(text).toContain('Report NEEDS_CONTEXT for an input placeholder of the template that has no value here.');
      expect(text).toContain('A bracket that you fill with your own words is not an input placeholder.');
    }
  });

  test('names the section of the role in the build rules', () => {
    expect(sheetText(implementer)).toContain('/p/plugins/celetis/references/procedures/build-briefs.md');
    expect(sheetText(implementer)).toContain('## The implementer of a plan task');
    expect(sheetText(reviewer)).toContain('## The reviewer of a plan task');
    expect(sheetText(reReview)).toContain('## The reviewer of a plan task');
  });

  test('writes the plugin and the host', () => {
    const text = sheetText(implementer);
    expect(text).toContain('`<plugin>` is /p/plugins/celetis');
    expect(text).toContain('`<host>` is claude');
  });

  test('permits each path that the brief names outside the checkout', () => {
    expect(sheetText(implementer)).toContain(
      'Work in /c/lane. Work only there, except for a path outside it that the brief names.',
    );
  });

  test('writes the project text, or None', () => {
    expect(sheetText({ ...implementer, custom: 'Use the house style.' })).toContain('Use the house style.');
    const part = sheetText(implementer).split('## The project text')[1]?.split('## ')[0] ?? '';
    expect(part).toContain('None.');
  });

  test('writes each rule whole with its path and digest', () => {
    const text = sheetText(implementer);
    expect(text).toContain('.celetis/lessons/one.md (digest digest-one)');
    expect(text).toContain('Title of one');
    expect(text).toContain('Rule body of one.');
  });

  test('puts the changed lessons under a second heading that gives the test of the rule', () => {
    const text = sheetText({ ...implementer, changed: [lesson('late')] });
    const [first, second] = text.split('## The changed lessons');
    expect(first).not.toContain('Rule body of late.');
    expect(second).toContain('Rule body of late.');
    expect(second).toContain('Applies when');
    expect(second?.indexOf('Applies when')).toBeLessThan(second?.indexOf('Rule body of late.') ?? 0);
  });

  test('says None for an empty part of the lessons', () => {
    const text = sheetText({ ...implementer, lessons: [], changed: [] });
    const rules = text.split('## The lesson rules')[1]?.split('## The decisions')[0] ?? '';
    expect(rules.match(/None\./g)?.length).toBe(2);
  });

  test('writes the decisions of the task, or None', () => {
    expect(sheetText(implementer)).toContain('For Task 2: use the sum.');
    expect(sheetText({ ...implementer, decisions: [] }).split('## The decisions')[1]).toContain('None.');
  });
});

describe('lessonPathsOf', () => {
  test('gives the lesson paths of both parts of a sheet', () => {
    const text = sheetText({ ...implementer, changed: [lesson('late')] });
    expect(lessonPathsOf(text)).toEqual(['.celetis/lessons/one.md', '.celetis/lessons/late.md']);
    expect(lessonPathsOf(sheetText({ ...implementer, lessons: [] }))).toEqual([]);
  });
});

describe('decisionsOf', () => {
  const ledger = [
    '# Progress',
    'For Task 1: x',
    'For Task 10: y   ',
    '- For Task 1: with a mark',
    'Notes For Task 1: not at the start',
    'For Task 1:no space',
    'For Task 1: trailing   ',
    '',
  ].join('\r\n');

  test('takes the lines of the task and leaves the lines of a longer number', () => {
    expect(decisionsOf(ledger, '1')).toEqual(['For Task 1: x', '- For Task 1: with a mark', 'For Task 1: trailing']);
    expect(decisionsOf(ledger, '10')).toEqual(['For Task 10: y']);
  });

  test('gives no line for a ledger with none', () => {
    expect(decisionsOf('', '1')).toEqual([]);
  });
});

describe('missingPlaceholder', () => {
  const full = templates.reviewer.placeholders.join(' ');

  test('gives null when each name is present', () => {
    expect(missingPlaceholder('reviewer', full)).toBeNull();
  });

  test('gives the first absent name', () => {
    expect(missingPlaceholder('reviewer', full.replace('[BASE_SHA]', '').replace('[DIFF_FILE]', ''))).toBe(
      '[BASE_SHA]',
    );
  });

  test('matches the open placeholder of the implementer', () => {
    const text = '[task name] [BRIEF_FILE] [directory] [REPORT_FILE]';
    expect(missingPlaceholder('implementer', text)).toBe('[Scene-setting');
    expect(missingPlaceholder('implementer', `${text} [Scene-setting: where]`)).toBeNull();
  });
});

describe('promptText', () => {
  const issued = 'CAP: J1 V0 B2 N1 S1 X0 = 5 → sonnet/medium [dispatch 00000000-0000-4000-8000-000000000000]';
  const base = {
    issued,
    reason: 'J1 covers the words.',
    sheet: '/c/lane/.celetis/scratch/build/497/task-2-implementer.md',
    action: 'spawn' as const,
    cause: { kind: 'start' } as const,
    report: null,
    withdrawn: [],
    fix: null,
  };
  const fix = { findings: '/c/task-2-findings-1.md', report: '/c/task-2-report.md', start: 'abc123' };

  test('starts with the issued line and the CAP reason', () => {
    const lines = promptText(base).split('\n');
    expect(lines[0]).toBe(issued);
    expect(lines[1]).toBe('CAP reason: J1 covers the words.');
  });

  test('tells the child to read the sheet whole, and each file that it names', () => {
    const text = promptText(base);
    expect(text).toContain(base.sheet);
    expect(text).toMatch(/whole/);
    expect(text).toMatch(/each file/);
  });

  test('says nothing of a repair at the start', () => {
    const text = promptText(base);
    for (const word of ['GATE FAIL', 'findings', 'report of the earlier', 'replace']) expect(text).not.toContain(word);
  });

  test('names the failed gate and its log', () => {
    const text = promptText({ ...base, cause: { kind: 'gate', name: 'verify', log: '/c/gate-2-1.log' } });
    expect(text).toContain('GATE FAIL: verify');
    expect(text).toContain('/c/gate-2-1.log');
  });

  test('names the findings file', () => {
    expect(promptText({ ...base, cause: { kind: 'findings', file: '/c/findings-2-1.md' } })).toContain(
      '/c/findings-2-1.md',
    );
  });

  test('tells the child that the findings are lost and how to get them', () => {
    const text = promptText({ ...base, action: 'resume', cause: { kind: 'lost-findings' } });
    expect(text).toContain('The last review had findings, and their file is lost.');
    expect(text).toContain('NEEDS_CONTEXT');
  });

  test('tells a fresh implementer to read the report of the earlier one', () => {
    const text = promptText({ ...base, action: 'replace', cause: { kind: 'blocked' }, report: '/c/task-2-report.md' });
    expect(text).toContain('The earlier implementer reported BLOCKED.');
    expect(text).toContain('An earlier implementer wrote /c/task-2-report.md. Read it to learn what it tried.');
  });

  test('tells a resumed child that the new rules replace the earlier ones and lists the withdrawn paths', () => {
    const text = promptText({
      ...base,
      action: 'resume',
      cause: { kind: 'findings', file: '/c/f.md' },
      report: '/c/task-2-report.md',
      withdrawn: ['.celetis/lessons/old.md'],
    });
    expect(text).toMatch(/replace/);
    expect(text).toContain('.celetis/lessons/old.md');
    expect(text).not.toContain('/c/task-2-report.md');
  });

  test('gives the line forms, the files, and the diff for each cause of a fix round', () => {
    for (const cause of [
      { kind: 'findings', file: fix.findings },
      { kind: 'gate', name: 'verify', log: '/c/gate-2-1.log' },
      { kind: 'blocked' },
    ] as const) {
      const text = promptText({ ...base, action: 'resume', cause, fix });
      for (const part of [
        ...lineForms,
        closesByOutput,
        fix.findings,
        fix.report,
        'git diff abc123..HEAD',
        'Git top level',
      ])
        expect(text).toContain(part);
    }
  });

  test('gives no line form with no findings file', () => {
    for (const form of lineForms) expect(promptText(base)).not.toContain(form);
    expect(promptText(base)).not.toContain(closesByOutput);
  });

  test('lists no withdrawn path when none is withdrawn', () => {
    expect(promptText({ ...base, action: 'resume' })).not.toMatch(/withdrawn/i);
  });
});
