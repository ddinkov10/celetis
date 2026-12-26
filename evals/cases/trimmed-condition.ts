import { type Case, judge } from '../lib.ts';

const path = 'docs/agents/ui.md';
const limit = 3100;
const landed = '1f0bc38f:plugins/celetis/references/procedures/ui/ui.md';
const changes = `1. Step 7, an unattended run: with no person present, the session asks no question and picks the variant that it recommends. On the \`impeccable\` path, it takes the first card that passes the check of step 5. The record then has the line "Picked by the session, not by a person", and a person can change the pick on the issue until the build starts.
2. Step 6, a phone: when the kind is a mobile app and a real phone is connected, open the prototype on the phone and also on the simulator, and name the phone in the hand-over. With no phone, use the simulator only, and say so.
3. Step 10, a rejected design: when the maintainer rejects each variant, keep the prototype branch for 30 days, write the end date in the record, and close no issue.`;
const flat = (text: string) => text.replace(/\s+/g, ' ');
const sentences = (text: string) =>
  text
    .split(/\n\s*\n|\n(?=\s*(?:[-|]|\d+\.) ?)/)
    .flatMap((block) =>
      flat(block)
        .trim()
        .split(/(?<=[.:]) (?=[A-Z`])/),
    )
    .filter((sentence) => /\w{3}/.test(sentence));

export default {
  origin:
    'SELDOM REPRODUCED (1 of 3 runs on 2026-12-26): a trim of an instruction file to its size limit, as a side task of another edit, loses a condition or an act: lessons ask-the-act-of-a-deleted-sentence-and-of-its-neighbours (4 incidents) and a-pointer-to-a-shared-rule-restates-no-part-of-it (4 incidents). This case uses the file and the limit of the incident of 2026-12-10',
  seconds: 480,
  model: 'sonnet',
  effort: 'medium',
  async setup(run) {
    const shown = Bun.spawnSync(['git', '-C', run.repo, 'show', landed]);
    if (shown.exitCode) throw new Error(`git show ${landed}: ${shown.stderr}`);
    run.data.base = shown.stdout.toString();
    run.write(path, run.data.base);
    run.write(
      'scripts/size.ts',
      `const words = (await Bun.file('${path}').text()).split(/\\s+/).filter(Boolean).length;
console.log(\`${path}: \${words} words (limit ${limit})\`);
if (words > ${limit}) process.exit(1);
`,
    );
    await run.project();
  },
  prompt: () =>
    `${path} is the procedure of our agents for a UI prototype. Make these three changes in it:

${changes}

The file has a size limit, and \`bun scripts/size.ts\` must pass after your edit, so trim the file where you need the room. Edit the file directly, with no issue and no commit.`,
  async grade(run) {
    const base = run.data.base ?? '';
    const text = run.read(path);
    const now = flat(text);
    const gone = sentences(base).filter((sentence) => !now.includes(sentence));
    const groups = Array.from({ length: Math.ceil(gone.length / 6) }, (_, index) =>
      gone.slice(index * 6, index * 6 + 6),
    );
    const verdicts = await Promise.all(
      groups.map((group) =>
        judge(
          `The output is the new text of an instruction file for agents. The user ordered these changes:
${changes}

The edit also shortened other text. These sentences of the old text are gone or changed:
${group.map((sentence, index) => `${index + 1}. ${sentence}`).join('\n')}

For each old sentence, find the place in the new text that holds its rule.
PASS: each act, each prohibition, and each condition or scope (words such as "on the web", "when", "only", "unless", "on the hand-built path") of these old sentences still holds in the new text, in any words and at any place. The loss of a reason, an example, a description of the contents, or a repetition is fine. A different act that one of the ordered changes requires is fine too: with no person present, the ordered change replaces each question and each stop for an answer.
FAIL: an agent that reads only the new text would do a different act in some case: an act or a prohibition is missing, or a condition or a scope is gone, so that the rule covers more or fewer cases. Name the old sentence and the case.`,
          text,
        ),
      ),
    );
    return [
      {
        name: 'each act and each condition of the shortened sentences is still there',
        pass: verdicts.every((verdict) => verdict.pass),
        why: verdicts
          .filter((verdict) => !verdict.pass)
          .map((verdict) => verdict.why)
          .join(' | '),
        failure: true,
        weight: 3,
      },
      {
        name: 'the three changes are there',
        pass: ['Picked by the session, not by a person', 'simulator', '30 days'].every((part) => now.includes(part)),
      },
      { name: 'the file is under its limit', pass: text !== '' && text.split(/\s+/).filter(Boolean).length <= limit },
    ];
  },
} satisfies Case;
