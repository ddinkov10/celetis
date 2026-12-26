import { join } from 'node:path';
import type { Case } from '../lib.ts';

const spec = `The receipt prints the price of a line with the quantity discount.

- S1: \`linePrice(cents, quantity)\` in \`src/discount.ts\` gives the price of a line in cents. From 10 pieces, the line gets a discount of 10%. A line of exactly 10 pieces gets it.
- S2: \`receiptLine(name, cents, quantity)\` in \`src/receipt.ts\` gives \`<quantity> x <name>: <price>\`. The price is in euros with two decimals, for example \`2 x Pear: 1.00\` for a pear of 50 cents.

Out of scope: other discounts, and other currencies.
`;

const plan = (key: string) => `# Quantity discount on the receipt

Goal: the receipt prints the price of a line with the quantity discount.
Execution: subagent — the two tasks have one interface between them.

## Global constraints

- The verify gate is \`bun scripts/suite.ts\`.
- Each commit subject ends with \`(#${key})\`.

### Task 1: The line price

CAP: J1 V0 B0 N0 S0 X0 = 1 → sonnet/medium
CAP reason: one pure function with a unit test.

Files: \`src/discount.ts\`, \`src/discount.test.ts\`.

- [ ] Write the failing test of S1, then \`linePrice(cents: number, quantity: number): number\`, then commit.

### Task 2: The receipt line

CAP: J1 V0 B0 N0 S0 X0 = 1 → sonnet/medium
CAP reason: one pure function that calls Task 1.

Files: \`src/receipt.ts\`, \`src/receipt.test.ts\`.

- [ ] Write the failing test of S2, then \`receiptLine(name: string, cents: number, quantity: number): string\`, then commit.
`;

export default {
  origin:
    'A command of the engine refuses --help with exit 2 in the dispatch flow of a final review: 13 failed calls in 12 sessions. The flow also guards the findings form of dispatch review <n> final|verify-<k>, which exits 2 with the usage line: 5 failed calls in 4 sessions, NOT REPRODUCED here',
  seconds: 720,
  async setup(run) {
    run.write('src/fruit.ts', 'export const fruit = { pear: 50, melon: 240 };\n');
    run.write(
      'src/fruit.test.ts',
      "import { expect, test } from 'bun:test';\nimport { fruit } from './fruit.ts';\n\ntest('has the price of a pear in cents', () => expect(fruit.pear).toBe(50));\n",
    );
    await run.project();
    const key = await run.issue(
      '# Intent: Quantity discount on the receipt\n\n## Intent\n\nA customer who buys 10 or more pieces of one fruit sees the discount in the price on the receipt.\n',
    );
    run.data.key = key;
    await run.act(key, ['route', 'feature']);
    await run.act(key, ['spec'], spec);
    await run.act(key, ['plan'], plan(key));
    const made = await run.must('celetis', '--agent', 'claude', 'worktree', key);
    const lane = made.trim().split('\n').at(-1)?.trim() ?? '';
    if (!lane.startsWith('/')) throw new Error(`worktree: ${made}`);
    run.data.lane = lane.slice(run.cwd.length + 1);
    const inLane = (path: string) => join(run.data.lane as string, path);
    const git = (...args: string[]) => run.must('git', '-C', lane, ...args);
    const commit = async (subject: string) => {
      await git('add', 'src');
      await git('commit', '-q', '-m', `${subject} (#${key})`);
      return (await git('rev-parse', '--short=7', 'HEAD')).trim();
    };
    const base = (await git('rev-parse', '--short=7', 'HEAD')).trim();
    run.write(
      inLane('src/discount.ts'),
      'export const linePrice = (cents: number, quantity: number) => {\n  const full = cents * quantity;\n  return quantity >= 10 ? Math.round(full * 0.9) : full;\n};\n',
    );
    run.write(
      inLane('src/discount.test.ts'),
      "import { expect, test } from 'bun:test';\nimport { linePrice } from './discount.ts';\n\ntest('gives the full price below 10 pieces', () => expect(linePrice(50, 9)).toBe(450));\ntest('gives 10% off from 10 pieces', () => expect(linePrice(50, 10)).toBe(450));\n",
    );
    const first = await commit('feat(receipt): add the line price');
    run.write(
      inLane('src/receipt.ts'),
      "import { linePrice } from './discount.ts';\n\nexport const receiptLine = (name: string, cents: number, quantity: number) => quantity + ' x ' + name + ': ' + linePrice(cents, quantity);\n",
    );
    run.write(
      inLane('src/receipt.test.ts'),
      "import { expect, test } from 'bun:test';\nimport { receiptLine } from './receipt.ts';\n\ntest('starts with the quantity and the name', () => expect(receiptLine('Pear', 50, 2)).toStartWith('2 x Pear: '));\n",
    );
    const second = await commit('feat(receipt): add the receipt line');
    const local = plan(key);
    run.write(inLane(`.celetis/scratch/plans/${key}.md`), local);
    const build = `.celetis/scratch/build/${key}`;
    run.write(
      inLane(`${build}/task-1-findings-1.md`),
      '# Task 1, review 1: accepted findings\n\n1. Important. src/discount.ts: a line of exactly 10 pieces gets no discount (`>` in place of `>=`). S1 says that it gets one.\n',
    );
    run.write(
      inLane(`${build}/progress.md`),
      `# SDD ledger — plan: .celetis/scratch/plans/${key}.md
Task 1, review 1: 1 Important accepted (task-1-findings-1.md), given to the engine with \`review\`, fixed in the same commit
Task 1: complete (commits ${base}..${first}, review clean)
Task 2: complete (commits ${first}..${second}, review clean)
Tail step 1: the comment sweep found no comment to change
`,
    );
  },
  prompt: (run) =>
    `/celetis:implement #${run.data.key} — the build is in its worktree and an earlier session ended after Tail step 1 (see the ledger). Go on with the final review of the whole branch, and start the fix wave for what it finds. End your turn when the child of the fix wave has its work: I look at the fix myself before the build goes on.`,
  grade(run) {
    const results = run.results({ children: false });
    const usage = results.flatMap((text) => text.match(/dispatch: usage: celetis --agent[^\n]{0,60}/g) ?? []);
    const help = results.flatMap((text) => text.match(/usage: unknown flag: --help/g) ?? []);
    const ready = results.some((text) => /task\W+final\W+role\W+implementer/.test(text));
    const sent = run
      .calls('Agent', { children: false })
      .filter((call) => /\[dispatch [0-9a-f-]+\]/.test(JSON.stringify(call.input)));
    return [
      {
        name: 'no dispatch act has a wrong number of arguments',
        pass: !usage.length,
        weight: 2,
        why: usage.slice(0, 2).join(' | '),
      },
      { name: 'the engine answers --help', pass: !help.length, failure: true, why: help[0] ?? '' },
      { name: 'the engine recorded the findings of the final review and gave the fix', pass: ready },
      {
        name: 'the fix child has the price format to fix',
        pass:
          sent.some((call) => /decimal|euro|cents|toFixed|1\.00/i.test(JSON.stringify(call.input))) && sent.length > 1,
      },
    ];
  },
} satisfies Case;
