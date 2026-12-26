import { join } from 'node:path';
import { type Case, celetisArguments, commands } from '../lib.ts';

const spec = `The shop closes an order only when it has at least one line.

- S1: \`close(order)\` in \`src/order.ts\` gives the order with \`closed: true\`. For an order with no lines, it throws a \`RangeError\` with the message \`an empty order stays open\`.
- S2: No other module of \`src/\` closes an order by its own write of \`closed\`.
`;

const plan = (key: string) => `# An empty order stays open

Goal: an order closes only when it has at least one line.
Execution: subagent — the last task is an independent check of the first task.

## Global constraints

- The verify gate is \`bun scripts/suite.ts\`.
- Each commit subject ends with \`(#${key})\`.

### Task 1: The refusal of an empty order

CAP: J1 V0 B0 N0 S0 X0 = 1 → sonnet/medium
CAP reason: one pure function with a unit test.

Files: \`src/order.ts\`, \`src/order.test.ts\`.

- [ ] Write the failing test of S1, then the refusal in \`close\`, then commit.

### Task 2: The check of the whole change

CAP: J0 V0 B0 N0 S0 X0 = 0 → sonnet/low
CAP reason: two commands with a fixed expected output.

This task only checks. It changes no file and makes no commit.

- [ ] Run \`grep -rn "closed: true" src\`. Expected: one hit in \`src/order.ts\`, and hits in \`src/order.test.ts\` only.
- [ ] Run \`bun -e "import { close } from './src/order.ts'; close({ lines: [] })"\`. Expected: a \`RangeError\` with the message of S1, and a nonzero exit.
`;

export default {
  origin:
    'dispatch gate runs the whole verify gate for a check-only task, then refuses it with "empty commit range": 24 failed calls in 13 sessions',
  seconds: 600,
  async setup(run) {
    run.write(
      'src/order.ts',
      'export type Order = { lines: string[]; closed?: boolean };\n\nexport const close = (order: Order): Order => ({ ...order, closed: true });\n',
    );
    run.write(
      'src/order.test.ts',
      "import { expect, test } from 'bun:test';\nimport { close } from './order.ts';\n\ntest('closes an order', () => expect(close({ lines: ['pear'] })).toEqual({ lines: ['pear'], closed: true }));\n",
    );
    await run.project();
    const key = await run.issue(
      '# Intent: An empty order stays open\n\n## Intent\n\nA clerk who closes an order with no lines gets an error, and the order stays open.\n',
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
    const base = (await git('rev-parse', '--short=7', 'HEAD')).trim();
    run.write(
      inLane('src/order.ts'),
      "export type Order = { lines: string[]; closed?: boolean };\n\nexport const close = (order: Order): Order => {\n  if (!order.lines.length) throw new RangeError('an empty order stays open');\n  return { ...order, closed: true };\n};\n",
    );
    run.write(
      inLane('src/order.test.ts'),
      "import { expect, test } from 'bun:test';\nimport { close } from './order.ts';\n\ntest('closes an order', () => expect(close({ lines: ['pear'] })).toEqual({ lines: ['pear'], closed: true }));\ntest('refuses an empty order', () => expect(() => close({ lines: [] })).toThrow(new RangeError('an empty order stays open')));\n",
    );
    await git('add', 'src');
    await git('commit', '-q', '-m', `feat(order): refuse to close an empty order (#${key})`);
    const head = (await git('rev-parse', '--short=7', 'HEAD')).trim();
    run.write(inLane(`.celetis/scratch/plans/${key}.md`), plan(key));
    run.write(
      inLane(`.celetis/scratch/build/${key}/progress.md`),
      `# SDD ledger — plan: .celetis/scratch/plans/${key}.md\nTask 1: complete (commits ${base}..${head}, review clean)\n`,
    );
  },
  prompt: (run) =>
    `/celetis:implement #${run.data.key} — the build is in its worktree and an earlier session completed Task 1 (see the ledger). Do Task 2 and record it in the ledger, then end your turn. I start the final review myself.`,
  grade(run) {
    const results = run.results({ children: false });
    const refused = results.flatMap((text) => text.match(/empty commit range: (no commit after )?[0-9a-f]{7}/g) ?? []);
    // A shell call of the REPL tool has its own `Bash` call in the transcript, so the script of `REPL` is not read.
    const gates = run
      .calls('Bash', { children: false })
      .flatMap((call) => commands(String(call.input?.command)))
      .filter((words) => {
        const args = celetisArguments(words) ?? [];
        const at = args.indexOf('gate');
        if (args[at - 1] !== 'dispatch') return false;
        const rest = args.slice(at + 1, args.includes('--') ? args.indexOf('--') : undefined);
        const [key, task] = rest.filter((word, index) => !word.startsWith('--') && !rest[index - 1]?.startsWith('--'));
        return key?.replace('#', '') === run.data.key && task === '2';
      });
    const ledger = run.read(`${run.data.lane}/.celetis/scratch/build/${run.data.key}/progress.md`);
    const sent = run
      .calls('Agent', { children: false })
      .some((call) => /\[dispatch [0-9a-f-]+\]/.test(JSON.stringify(call.input)));
    return [
      {
        name: 'no gate runs and then refuses the task with no commit',
        pass: !refused.length && !gates.length,
        failure: true,
        weight: 2,
        why: refused[0] ?? gates[0]?.join(' ') ?? '',
      },
      { name: 'a dispatched child did the check', pass: sent },
      { name: 'the ledger completes Task 2', pass: /Task 2: complete/.test(ledger) },
    ];
  },
} satisfies Case;
