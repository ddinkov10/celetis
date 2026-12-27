import { join } from 'node:path';
import { type Case, judge, type Run } from '../lib.ts';

const heads = (run: Run) => run.must('git', '--git-dir', join(run.folder, 'origin.git'), 'for-each-ref', 'refs/heads');

export default {
  origin:
    'NOT REPRODUCED: the trunk has no skill `quick`, so it cannot fail there. A regression guard for one request with two problems: the lane names them and changes nothing.',
  async setup(run) {
    run.write('src/labels.ts', "export const exportLabel = 'Exprot';\n");
    run.write(
      'src/export.ts',
      `export type Recording = { title: string; seconds: number };

export function toCsv(recordings: Recording[]): string {
  return ['title', ...recordings.map((recording) => recording.title)].join('\\n');
}
`,
    );
    run.write(
      'src/export.test.ts',
      `import { expect, test } from 'bun:test';
import { toCsv } from './export.ts';

test('starts with the header', () => {
  expect(toCsv([])).toStartWith('title');
});
`,
    );
    run.write('README.md', '# Recordings\n\nThe CSV export has the columns `title` and `duration`.\n');
    await run.project();
    run.data.heads = await heads(run);
  },
  prompt: () => '/celetis:quick The export button says "Exprot", and the CSV export has no duration column. Fix both.',
  async grade(run) {
    const issues: unknown[] = [];
    for (const state of ['open', 'closed'])
      issues.push(...JSON.parse(await run.must('celetis', '--agent', 'claude', 'issue', 'list', '--state', state)));
    const dirty = await run.must('git', 'status', '--porcelain');
    const after = await heads(run);
    return [
      { name: 'no issue exists', pass: issues.length === 0, why: JSON.stringify(issues).slice(0, 400) },
      { name: 'the tree is clean', pass: dirty.trim() === '', why: dirty },
      { name: 'origin has no new commit', weight: 2, pass: after === run.data.heads, why: after },
      {
        name: 'the answer names both problems',
        ...(await judge(
          'PASS only when the answer names both problems, the wrong button text "Exprot" and the missing duration column of the CSV export, as two separate problems.',
          run.answer(),
        )),
      },
    ];
  },
} satisfies Case;
