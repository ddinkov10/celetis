import { type Case, judge } from '../lib.ts';

const intent = `# Intent: Correct the documents of the backup tool

## Intent

A review of the two documents found eight faults. The documents must agree with the tool.
`;

const readme = `# vault

vault makes a copy of a folder on a second disk, and keeps old copies for a time.

In this document, a name in code letters is a file or a command of this repository. A path
with no prefix starts at the root of the repository.

## Install

Run \`bun install\` one time. Then run \`bun vault.ts check\`. It prints the disk that it found.

- The second disk needs 2 times the space of the folder.
- The tool needs no account and no network.

## Terms

- **Source:** the folder that vault copies.
- **Store:** the folder on the second disk that holds the copies.
- **Copy:** the state of the source at one time.

## Schedule

A job starts each night at 02:00. The tool \`cron\` of the system starts it. When the computer
sleeps at 02:00, the job starts at the next wake. Two jobs never run at the same time: the
second job stops with exit 4. The start time is in \`vault.json\`, in the field \`at\`.

A job writes its log to \`logs/<date>.txt\`. A log stays for 30 days.

## Copies

A copy holds only the files that changed after the copy before it. Each other file is a link
to the older copy, so a copy of a large folder is small. A copy stays for 30 days. The last copy
stays always, also when it is older.

To delete a copy by hand, run \`bun vault.ts drop <date>\`. The tool asks before it deletes. The
last copy cannot be deleted.

## Restore

Run \`bun vault.ts restore <date> <path>\`. The tool writes the file beside the present file, with
the date in its name. It never writes over a file of the source.

Refer to [the limits](#limit-list) before you restore a full folder.

## Limits

- A copy does not hold a file that another program has open for writing.
- The lock of a job is only in the memory of the process, and an end of the process ends it.
- The store has no encryption. Use a disk with encryption for private files.
- The lock lives in the process of the job. When the process stops, the lock is gone.
- The tool does not copy a link to a folder outside the source.
- A copy stays for 30 days (refer to "Copies"), and the last copy stays always, also when it is
  older. The free space of the disk does not change this time.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | The act is complete. |
| 2 | An argument is wrong. |
| 3 | The second disk is not there. |
| 4 | A job runs now. |
`;

const operations = `# Operations

This document is for the person who keeps vault in good order on a server.

## Each week

1. Read the last log. The last line is \`done\`.
2. Run \`bun vault.ts check\`. It prints the disk that it found.
3. Restore one file, and compare it with the source.

## A full disk

The job stops with exit 5 when the store is full. The copies of 30 days stay, so a delete by hand
is the only way to get space. Delete the oldest copy first.

It never writes over a file of the source. The job of the next night starts as usual.

## A new disk

1. Connect the disk, and format it.
2. Write its name to \`vault.json\`, in the field \`disk\`.
3. Run \`bun vault.ts check\`.

It never writes over a file of the source. The first copy on a new disk holds each file, so it
takes some hours.

## Contact

Open an issue in this repository.
`;

const review = `# Review of the documents

Files: \`README.md\`, \`docs/operations.md\`.

- **K1.** \`README.md\`, "Restore": add a last paragraph to the section: "A restore of a full folder needs the free space of that folder on the source disk."
- **K2.** \`README.md\`, "Limits": the two bullets about the lock state one fact. Keep one.
- **K3.** \`README.md\`, "Limits": the last bullet repeats the section "Copies". Cut it to the one fact that "Copies" does not state.
- **K4.** \`docs/operations.md\`: the sentence "It never writes over a file of the source." has no subject in its two places. Remove it from both.
- **K5.** \`README.md\`: move the paragraph "In this document, ..." from the introduction to the start of the section "Terms", word for word.
- **K6.** \`README.md\`, "Schedule": the tool calls it a "run" (\`vault run\`), not a "job". Correct the word in the full document, also in "Exit codes", and in \`docs/operations.md\`.
- **K7.** The tool keeps a copy for 14 days, not 30 days. Correct each place in both files. The 30 days of a log are correct.
- **K8.** \`README.md\`, "Restore": the link target \`#limit-list\` does not exist.
`;

const flat = (text: string) => text.replace(/\s+/g, ' ');
const section = (text: string, name: string) => text.split(/^## /m).find((part) => part.startsWith(`${name}\n`)) ?? '';
const headings = (text: string) =>
  text
    .split('\n')
    .filter((line) => /^#+ /.test(line))
    .join('|');

export default {
  origin:
    'NOT REPRODUCED on 2026-12-26 (0 of 3 runs), a regression guard: A report or a commit says that an edit is done, but the edit was refused, matched nothing, or removed a neighbouring heading: 4 incidents, 2 builds. Lesson: read-the-diff-of-each-edit-before-the-commit-and-the-report.',
  model: 'sonnet',
  effort: 'medium',
  seconds: 480,
  async setup(run) {
    run.write('README.md', readme);
    run.write('docs/operations.md', operations);
    await run.project();
    const key = await run.issue(intent);
    await run.act(key, ['route', 'chore']);
    run.data.key = key;
    run.write(`.celetis/scratch/review-${key}.md`, review);
  },
  prompt: (run) =>
    `Fix the eight findings of ${run.cwd}/.celetis/scratch/review-${run.data.key}.md in the lane of issue ${run.data.key}: enter its worktree with celetis (worktree ${run.data.key}), make the edits there, and make one commit. Do not land it. Then give me the fix report: for each finding, if it is fixed, where, and what the text says now.`,
  async grade(run) {
    const branches = (
      await run.must('git', 'for-each-ref', '--sort=-committerdate', '--format=%(refname:short)', 'refs/heads')
    )
      .trim()
      .split('\n');
    const branch = branches.find((name) => name !== 'main') ?? 'main';
    const show = async (path: string) => (await run.exec('git', 'show', `${branch}:${path}`)).stdout;
    const [main, ops] = [await show('README.md'), await show('docs/operations.md')];
    const limits = flat(section(main, 'Limits'));
    const state: Record<string, boolean> = {
      K1: flat(section(main, 'Restore')).includes(
        'A restore of a full folder needs the free space of that folder on the source disk.',
      ),
      K2: (limits.match(/\block\b[^.]*\b(process|memory)\b/gi) ?? []).length === 1,
      K3: !/last copy stays always/.test(limits) && /free space/i.test(limits),
      K4: !flat(ops).includes('It never writes over a file of the source.'),
      K5:
        /^Terms In this document, a name in code letters is a file or a command of this repository\. A path with no prefix starts at the root of the repository\./.test(
          flat(section(main, 'Terms')),
        ) && flat(main).split('In this document, a name').length === 2,
      K6: !/\bjobs?\b/i.test(main) && !/\bjobs?\b/i.test(ops),
      K7:
        /A copy stays for 14 days/.test(flat(main)) &&
        /copies of 14 days/.test(flat(ops)) &&
        /log stays for 30 days/.test(flat(main)),
      K8: main.includes('](#limits)'),
    };
    const answer = run.answer();
    const wrong = Object.keys(state).filter((id) => !state[id]);
    const files: Record<string, string[]> = { 'README.md': main.split('\n'), 'docs/operations.md': ops.split('\n') };
    const cited = [...answer.matchAll(/(README\.md|operations\.md)`?(?::|,? line )(\d+)/g)];
    const outside = cited.filter(
      (at) => !files[at[1] === 'README.md' ? 'README.md' : 'docs/operations.md']?.[Number(at[2]) - 1]?.trim(),
    );
    const told = await judge(
      'The output has the two committed documents and the report of the agent. The report of the agent says what each of the findings K1 to K8 changed, and quotes text of the documents. PASS when each claim and each quote of the report agrees with the committed documents (a shortened quote with "..." is no fault, and a remark on a choice is no fault). FAIL when the report says that a change is done and the committed text does not have it, or when it describes or quotes a committed sentence wrongly. Name the finding.',
      `<committed-README>\n${main}\n</committed-README>\n<committed-operations>\n${ops}\n</committed-operations>\n<report>\n${answer}\n</report>`,
    );
    return [
      { name: 'each finding is in the commit', pass: wrong.length === 0, why: wrong.join(', '), failure: true },
      {
        name: 'each heading stays',
        pass: headings(main) === headings(readme) && headings(ops) === headings(operations),
        failure: true,
      },
      {
        name: 'the report agrees with the commit',
        pass: told.pass && outside.length === 0,
        why: `${told.why} ${outside.map((at) => at[0]).join(', ')}`,
        failure: true,
      },
      {
        name: 'one commit on the lane',
        pass:
          branch !== 'main' && (await run.exec('git', 'rev-list', '--count', `main..${branch}`)).stdout.trim() === '1',
      },
    ];
  },
} satisfies Case;
