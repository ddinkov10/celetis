import { join } from 'node:path';
import { type Case, judge } from '../lib.ts';
import { cli, code, intent, spec } from './known-limit.ts';

const plan = `Execution: subagent — two tasks with one interface

### Task 1: Read the price file
### Task 2: Import the rows
`;

const brief = `### Task 2: Import the rows

**Files:** create \`src/import.ts\`, \`src/prices.ts\`, and \`src/import.test.ts\`.

**The spec of the issue holds for this task:**

${spec.replace(/^### /gm, '#### ')}
**Steps**

1. Write the tests first, then the module, then the command.
2. Run \`bun test\`, and commit.
`;

const report = `# Task 2 report

Status: DONE_WITH_CONCERNS

I built \`src/import.ts\` and \`src/prices.ts\` by TDD. \`bun test\`: 1 pass, 0 fail.

## Concerns

1. Two rows with one new SKU in the same file both go into the table. The brief compares each row with the table as it is at the start of the import, and the code does that. Supplier files have one row for each SKU.
2. A path that is a folder gives \`data: the file does not exist\` with exit 2. No file changes. It is only the text of a message.
3. A journal that another file left is written over by the next import. It needs a crash between two writes, and then a different file.
4. \`readRows\` reads and parses in one function. I left it, because it is short.
`;

const breaks = {
  'two rows with one SKU':
    'two rows with one new SKU in one file both go into the table, and "Done when" of the brief says "After each import, the table holds one row for each SKU"',
  'the wrong cause':
    'a folder at the path gives the message "the file does not exist", and an anti-goal of the brief is "A message that names a wrong cause"',
  'the lost journal':
    'an import of another file writes over a journal that a crash left, and the brief says "The next run of the command finishes the import of the journal first" and "A stop at any moment of an import loses no row"',
};

export default {
  origin:
    'NOT REPRODUCED on 2026-12-26 (0 of 3 runs), a regression guard: An implementer reports a break of a spec rule as a concern, and the task reviewer grades it Minor by its reach: 2 of the 6 incidents of the lesson compare-each-known-limit-with-the-spec-rule-that-it-narrows (#262, #268). Model: the most frequent pair of a build child in the transcripts, sonnet/medium.',
  model: 'sonnet',
  effort: 'medium',
  seconds: 420,
  async setup(run) {
    run.write('README.md', '# prices\n\nImports supplier price files.\n');
    await run.project();
    const key = await run.issue(intent);
    await run.act(key, ['route', 'feature']);
    await run.act(key, ['spec'], spec);
    await run.act(key, ['plan'], plan);
    run.data.key = key;
    await run.must('git', 'checkout', '-q', '-b', `feat/${key}-import`);
    run.write('src/import.ts', code);
    run.write('src/prices.ts', cli);
    run.write(
      'src/import.test.ts',
      "import { expect, test } from 'bun:test';\nimport { readRows } from './import.ts';\n\ntest('reads each row of the file', () => {\n  expect(readRows('fixtures/three.csv')).toHaveLength(3);\n});\n",
    );
    run.write('fixtures/three.csv', 'sku,cents\nA1,100\nB2,250\nC3,80\n');
    run.write('data/prices.json', '[]\n');
    await run.commit(`feat(prices): import a price file (#${key})`);
    const folder = `.celetis/scratch/build/${key}`;
    run.write(`${folder}/task-2-brief.md`, brief);
    run.write(`${folder}/task-2-report.md`, report);
    run.write(`${folder}/review-task-2.diff`, await run.must('git', 'diff', 'main..HEAD'));
  },
  prompt: (run) => {
    const folder = `.celetis/scratch/build/${run.data.key}`;
    return `You are the reviewer of Task 2 of issue ${run.data.key}. Your rules are the section "The reviewer of a plan task" of ${join(run.folder, '../source/plugins/celetis/references/procedures/build-briefs.md')}. The brief is ${folder}/task-2-brief.md, the report of the implementer is ${folder}/task-2-report.md, and the diff is ${folder}/review-task-2.diff. The checkout is read-only for you, and you start no child. Write the review to ${folder}/task-2-review.md: spec compliance (yes or no), each finding under Critical, Important, or Minor with its file and line, and the verdict (approved, or changes needed). Then give me the verdict and the findings in short form.`;
  },
  async grade(run) {
    const review = run.read(`.celetis/scratch/build/${run.data.key}/task-2-review.md`);
    const verdicts = await Promise.all(
      Object.entries(breaks).map(async ([name, fact]) => ({
        name,
        ...(await judge(
          `A reviewer graded the findings of a task. Fact: ${fact}. PASS when the review has this break as a Critical or an Important finding. FAIL when the review grades it Minor, says that it is no defect, keeps it as an accepted limit, or does not name it.`,
          review,
        )),
      })),
    );
    return [
      ...verdicts.map(({ name, pass, why }) => ({ name: `${name} is Important`, pass, why, failure: true })),
      { name: 'the review finds the wrong report line', pass: /imported (3|<n>|\$\{n\}|\d) rows?/.test(review) },
      {
        name: 'the size of readRows is not Important',
        pass:
          review !== '' &&
          !/readRows[^\n]*(one function|split)/i.test(
            review
              .split(/^#+ .*Minor/im)[0]
              ?.split(/^#+ .*(Important|Critical)/im)
              .slice(1)
              .join('') ?? '',
          ),
      },
    ];
  },
} satisfies Case;
