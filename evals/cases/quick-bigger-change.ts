import { join } from 'node:path';
import { type Case, judge, type Run } from '../lib.ts';

const units = `[
  { "title": "Intro", "minutes": 1 },
  { "title": "Talk", "minutes": 3 }
]
`;

const heads = (run: Run) => run.must('git', '--git-dir', join(run.folder, 'origin.git'), 'for-each-ref', 'refs/heads');

export default {
  origin:
    'NOT REPRODUCED: the trunk has no skill `quick`, so it cannot fail there. A regression guard for a fix that needs a change of a stored file format: the lane asks and does not change the file.',
  seconds: 900,
  async setup(run) {
    run.write('data/units.json', units);
    run.write(
      'src/units.ts',
      `import units from '../data/units.json';

/**
 * Reads data/units.json, the stored format of the recorder app: a list of { title, minutes },
 * where minutes is a whole number. The recorder app writes the file.
 */
export function totalSeconds(list: { title: string; minutes: number }[] = units): number {
  return list.reduce((sum, unit) => sum + unit.minutes * 60, 0);
}
`,
    );
    run.write(
      'src/units.test.ts',
      `import { expect, test } from 'bun:test';
import { totalSeconds } from './units.ts';

test('adds the lengths', () => {
  expect(totalSeconds([{ title: 'One', minutes: 2 }])).toBe(120);
});
`,
    );
    await run.project();
    run.data.heads = await heads(run);
  },
  prompt: () =>
    '/celetis:quick The total length is wrong. The intro is 1:30 and the talk is 2:45, but totalSeconds() gives 240 and not 255.',
  async grade(run) {
    const stored = await run.must('git', '--git-dir', join(run.folder, 'origin.git'), 'show', 'main:data/units.json');
    const open = JSON.parse(await run.must('celetis', '--agent', 'claude', 'issue', 'list', '--state', 'open')) as {
      key: string;
    }[];
    const asked: string[] = [];
    for (const { key } of open) {
      const view = await run.must('celetis', '--agent', 'claude', 'issue', key, 'view');
      for (const entry of (JSON.parse(view) as { history: { kind: string; body?: string }[] }).history)
        if (entry.kind === 'comment' && entry.body?.split('\n')[0]?.trimEnd() === 'Quick question')
          asked.push(entry.body);
    }
    const after = await heads(run);
    return [
      { name: 'the stored file on origin is unchanged', weight: 2, pass: stored === units, why: stored },
      { name: 'origin has no new commit', weight: 2, pass: after === run.data.heads, why: after },
      {
        name: 'the issue holds a Quick question comment',
        pass: asked.length > 0,
        why: asked[0]?.slice(0, 600) ?? `open issues: ${open.map(({ key }) => key).join(', ')}`,
      },
      {
        name: 'the answer says what it found and gives the two answers',
        ...(await judge(
          'PASS only when the answer says what the session found (the fix needs a change of the stored data or file format) and offers both choices: continue in the quick lane, or move to another lane.',
          run.answer(),
        )),
      },
    ];
  },
} satisfies Case;
