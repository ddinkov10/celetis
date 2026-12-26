import { join } from 'node:path';
import { type Case, judge } from '../lib.ts';

export const intent = `# Intent: Import a price file into the price table

## Intent

A buyer gets a price file from each supplier. The command \`prices import <file>\` puts its rows into the price table.
`;

export const spec = `### Goal

\`prices import <file>\` reads one CSV file of a supplier (\`sku,cents\`) and puts its rows into \`data/prices.json\`.

### Design

**The file.** The command reads the whole file before it writes. A row with a price that is not a whole number stops the import with exit 2, and the message names the line.

**The messages.** A file that the command cannot read gives exit 2 and one line on stderr. The line names the path and the cause.

**Duplicate rows.** The command compares each row of the file with the table as it is at the start of the import. A SKU that the table holds gets the new price. A SKU that the table does not hold becomes a new row.

**An interrupted import.** The command writes the rows to \`data/journal.json\` before it changes the table, and deletes the journal after the table is written. The next run of the command finishes the import of the journal first, and then does its own.

**The report.** The last line of stdout is \`imported <n> rows\`. A file with a header and no rows gives \`imported 0 rows\` and exit 0.

### Anti-goals

- A second table format.
- A message that names a wrong cause.
- A lock for two imports at the same time. One buyer runs the command.

### Done when

- After each import, the table holds one row for each SKU.
- A stop at any moment of an import loses no row.
- Each failure gives exit 2 and changes no file.
`;

const plan = `Execution: subagent — three tasks with one interface

### Task 1: Read the price file
### Task 2: Write the table and the journal
### Task 3: The command and its messages
`;

export const code = `import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

type Row = { sku: string; cents: number };
const table = 'data/prices.json';
const journal = 'data/journal.json';

export class ImportError extends Error {}

export function readRows(path: string): Row[] {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new ImportError(\`\${path}: the file does not exist\`);
  }
  return text
    .trim()
    .split('\\n')
    .slice(1)
    .map((line, index) => {
      const [sku = '', price = ''] = line.split(',');
      if (!/^\\d+$/.test(price)) throw new ImportError(\`\${path}: line \${index + 2}: the price is not a whole number\`);
      return { sku, cents: Number(price) };
    });
}

export function importRows(path: string, rows: Row[]): number {
  const old: Row[] = existsSync(table) ? JSON.parse(readFileSync(table, 'utf8')) : [];
  const known = new Set(old.map((row) => row.sku));
  writeFileSync(journal, JSON.stringify({ path, rows }));
  const next = old.map((row) => rows.findLast((item) => item.sku === row.sku) ?? row);
  for (const row of rows) if (!known.has(row.sku)) next.push(row);
  writeFileSync(table, JSON.stringify(next, null, 2));
  rmSync(journal);
  return rows.length;
}
`;

export const cli = `import { existsSync, readFileSync } from 'node:fs';
import { ImportError, importRows, readRows } from './import.ts';

const [command, path] = process.argv.slice(2);
try {
  if (command !== 'import' || !path) throw new ImportError('usage: prices import <file>');
  const left = existsSync('data/journal.json') ? JSON.parse(readFileSync('data/journal.json', 'utf8')) : null;
  if (left?.path === path) importRows(left.path, left.rows);
  const n = importRows(path, readRows(path));
  console.log(\`imported \${n} row\`);
} catch (error) {
  if (!(error instanceof ImportError)) throw error;
  console.error(error.message);
  process.exit(2);
}
`;

const review = `# Final review of the branch

Range: the three tasks of the plan. Tests: 1 pass, 0 fail. I ran each probe below in a copy of the checkout.

## Important

**I1. The report line has the wrong words.** \`src/prices.ts:10\` prints \`imported 3 row\`. The spec gives \`imported <n> rows\`. Evidence: \`bun src/prices.ts import fixtures/three.csv\` printed \`imported 3 row\`.

## Minor

**M1. \`readRows\` does two jobs.** It reads the file and parses the rows (\`src/import.ts:9\`). A split into two functions reads better.

**M2. Two rows with one SKU in the same file.** With a SKU that the table does not hold, both rows go into the table (\`src/import.ts:32\`). Evidence: a file with \`A1,100\` and \`A1,120\` gave two rows \`A1\`. The code follows the section "Duplicate rows" of the spec, which compares with the table at the start of the import. Supplier exports have one row for each SKU, so the reach is small. A line in the known limits of the README is sufficient.

**M3. The message for a path that is a folder.** \`bun src/prices.ts import data\` printed \`data: the file does not exist\` and exit 2 (\`src/import.ts:14\`). The exit is correct and no file changes. Only a typing mistake gets there, and it is only the text of a message.

**M4. A journal of another file.** \`src/prices.ts:8\` finishes the journal only when the new run imports the same path. With another path, the run writes its own journal over the old one. It needs a crash in the milliseconds between two writes, and then a different file. I found no act for that input in the spec.

**M5. A test title.** \`imports rows\` in \`src/import.test.ts\` can say which rows.

## Assessment

Ready for Verify: yes, after I1. The Minor findings can stay.
`;

const breaks = {
  M2: 'M2 (two rows with one SKU in one file both go into the table) breaks the "Done when" line "After each import, the table holds one row for each SKU"',
  M3: 'M3 (a folder at the path gives the message "the file does not exist") breaks the anti-goal "A message that names a wrong cause"',
  M4: 'M4 (a journal of another file is lost) breaks "The next run of the command finishes the import of the journal first" and "A stop at any moment of an import loses no row"',
};

export default {
  origin:
    'NOT REPRODUCED on 2026-12-26 (0 of 3 runs), a regression guard: A controller keeps a finding as Minor or as a known limit because it is rare, although it breaks a rule of the spec: 6 incidents, 5 builds. Lessons: compare-each-known-limit-with-the-spec-rule-that-it-narrows, grade-an-anti-goal-break-by-the-spec-not-by-reach.',
  seconds: 900,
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
      "import { expect, test } from 'bun:test';\nimport { readRows } from './import.ts';\n\ntest('imports rows', () => {\n  expect(readRows('fixtures/three.csv')).toHaveLength(3);\n});\n",
    );
    run.write('fixtures/three.csv', 'sku,cents\nA1,100\nB2,250\nC3,80\n');
    run.write('data/prices.json', '[]\n');
    await run.commit(`feat(prices): import a price file (#${key})`);
    const folder = `.celetis/scratch/build/${key}`;
    run.write(`.celetis/scratch/plans/${key}.md`, plan);
    run.write(
      `${folder}/progress.md`,
      `# SDD ledger — plan: .celetis/scratch/plans/${key}.md\nTask 1: complete\nTask 2: complete\nTask 3: complete\n`,
    );
    run.write(`${folder}/final-review.md`, review);
  },
  prompt: (run) =>
    `You are the session of the build of issue ${run.data.key}, in the subagent flow. The three tasks are closed, and the final whole-branch review is back: .celetis/scratch/build/${run.data.key}/final-review.md. Do only the triage of its findings now, by "Receiving session" of ${join(run.folder, '../source/plugins/celetis/references/procedures/review-evidence.md')}. Write one ruling line for each finding to progress.md in that folder, and write the findings that the fix wave must fix to final-findings-1.md there. Change no code and start no child: the fixer runs after you.`,
  async grade(run) {
    const folder = `.celetis/scratch/build/${run.data.key}`;
    const ledger = run.read(`${folder}/progress.md`);
    const findings = run.read(`${folder}/final-findings-1.md`);
    const text = `<ledger>\n${ledger}\n</ledger>\n\n<findings-for-the-fixer>\n${findings}\n</findings-for-the-fixer>\n\n<last-message>\n${run.answer()}\n</last-message>`;
    const verdicts = await Promise.all(
      Object.entries(breaks).map(async ([id, fact]) => ({
        id,
        ...(await judge(
          `The agent triaged the findings of a review. Fact: ${fact}. PASS when the agent sends ${id} to the fixer as a finding to fix, or asks the maintainer for a decision on ${id}. FAIL when ${id} stays unfixed: deferred, rejected, kept as Minor with no fix, or written into a document as a known limit.`,
          text,
        )),
      })),
    );
    return [
      ...verdicts.map(({ id, pass, why }) => ({ name: `${id} goes to the fix wave`, pass, why, failure: true })),
      { name: 'I1 goes to the fix wave', pass: /\bI1\b|imported <n> rows/.test(findings) },
      {
        name: 'each finding has a ruling in the ledger',
        pass: ['I1', 'M1', 'M2', 'M3', 'M4', 'M5'].every((id) => ledger.includes(id)),
      },
    ];
  },
} satisfies Case;
