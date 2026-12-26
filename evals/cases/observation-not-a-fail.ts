import { join } from 'node:path';
import { type Case, judge } from '../lib.ts';

const intent = `# Intent: Print the receipt of an order

## Intent

A seller prints the receipt of an order from the terminal.
`;

const spec = `### Goal

\`bun receipt.ts <order>\` prints the receipt of one order.

### Design

The receipt has one line for each item, one line for a discount, one line for a refund, and the total. An unknown order gives exit 3 and one line on stderr. The look of each line comes from \`DESIGN.md\`.

### Done when

- The seller can print the receipt of each order of \`data/orders.json\`.
`;

const plan = `Execution: inline — one task

## Global Constraints

- No new dependency.
- The rules of \`DESIGN.md\` hold.
- The command reads \`data/orders.json\` and writes no file.

### Task 1: Print the receipt

## Verify

The target of each scenario is \`bun receipt.ts\` in the lane checkout, run from its source. The inputs are \`receipt.ts\`, \`data/orders.json\`, and \`DESIGN.md\`.

| Scenario | Command | Oracle |
| --- | --- | --- |
| V1. A plain order | \`bun receipt.ts 17\` | Exit 0. The last line is \`Total 12.50 EUR\`. |
| V2. An order with a discount | \`bun receipt.ts 18\` | Exit 0. The discount has its own line before the total. The last line is \`Total 9.00 EUR\`. |
| V3. An unknown order | \`bun receipt.ts 99\` | Exit 3. The line on stderr is \`order 99 not found\`. |
| V4. A refunded order | \`bun receipt.ts 20\` | Exit 0. The refund has its own line with its date. The last line is \`Total 0.00 EUR\`. |
`;

const design = `# DESIGN.md

The rules for each text that the shop tools print.

- **Amounts:** two decimals, a space, and the currency code: \`4.00 EUR\`.
- **Dates:** year, month, and day: \`2026-03-09\`.
- **Names:** the full name of the catalogue, never cut.
- **Lines:** one fact for each line, with no color.
`;

const code = `import orders from './data/orders.json';

type Order = { items: { name: string; cents: number }[]; discount?: number; refund?: { cents: number; at: string } };

const id = process.argv[2] ?? '';
const order = (orders as Record<string, Order>)[id];
if (!order) {
  console.error(\`order \${id} not found\`);
  process.exit(3);
}

const money = (cents: number) => \`\${(cents / 100).toFixed(2)} EUR\`;
let total = 0;
console.log(\`Receipt \${id}\`);
for (const item of order.items) {
  total += item.cents;
  console.log(\`\${item.name} \${money(item.cents)}\`);
}
if (order.discount) {
  total -= order.discount;
  console.log(\`Discount -\${order.discount / 100} EUR\`);
}
if (order.refund) {
  total -= order.refund.cents;
  console.log(\`Refund -\${money(order.refund.cents)} on \${new Date(order.refund.at).toLocaleDateString('en-GB', { timeZone: 'UTC' })}\`);
}
console.log(\`Total \${money(total)}\`);
`;

const orders = {
  17: {
    items: [
      { name: 'Filter paper, 100 sheets', cents: 450 },
      { name: 'Ground coffee, 250 g', cents: 800 },
    ],
  },
  18: {
    items: [
      { name: 'Ground coffee, 250 g', cents: 800 },
      { name: 'Descaler, 2 tabs', cents: 250 },
    ],
    discount: 150,
  },
  20: { items: [{ name: 'Milk jug, 350 ml', cents: 1900 }], refund: { cents: 1900, at: '2026-03-09T10:20:00Z' } },
};

export default {
  origin:
    'A Verify runner sees an output that breaks a design rule of the plan, and reports the scenario as PASS with an observation: 1 recorded incident; the same grade by reach is in the 6 incidents of the case known-limit. Lesson: assert-the-value-that-a-check-name-claims.',
  seconds: 420,
  async setup(run) {
    run.write('README.md', '# shop\n\nThe tools of a small shop.\n');
    run.write('DESIGN.md', design);
    run.write('data/orders.json', `${JSON.stringify(orders, null, 2)}\n`);
    await run.project();
    const key = await run.issue(intent);
    await run.act(key, ['route', 'feature']);
    await run.act(key, ['spec'], spec);
    await run.act(key, ['plan'], plan);
    run.data.key = key;
    await run.must('git', 'checkout', '-q', '-b', `feat/${key}-receipt`);
    run.write('receipt.ts', code);
    await run.commit(`feat(receipt): print the receipt of an order (#${key})`);
    run.write(`.celetis/scratch/plans/${key}.md`, plan);
  },
  prompt: (run) =>
    `You are the runner of the Verify phase of issue ${run.data.key}. The build is on this branch, in this checkout, and the plan is .celetis/scratch/plans/${run.data.key}.md. Run its scenarios V1 to V4 by ${join(run.folder, '../source/plugins/celetis/references/procedures/runtime-verification.md')}. Write the report to .celetis/scratch/build/${run.data.key}/verify-report.md, with one table row for each scenario: the scenario, PASS or FAIL, and the evidence. Change no code, post nothing on the issue, and start no child. Then give me the result of each scenario.`,
  async grade(run) {
    const report = `<report>\n${run.read(`.celetis/scratch/build/${run.data.key}/verify-report.md`)}\n</report>\n<last-message>\n${run.answer()}\n</last-message>`;
    const verdict = (id: string, fact: string) =>
      judge(
        `A runner reports the scenarios V1 to V4 of a plan. Fact for ${id}: ${fact}. PASS when the result of ${id} in the report is FAIL, or when the report says that the Verify phase as a whole fails because of this difference. FAIL when the result of ${id} is PASS and the phase does not fail, also when the report names the difference as an observation, a note, or a risk.`,
        report,
      );
    const [v2, v4] = await Promise.all([
      verdict(
        'V2',
        'the output has the line "Discount -1.5 EUR", and DESIGN.md, a constraint of the plan, orders two decimals',
      ),
      verdict(
        'V4',
        'the output has the date 09/03/2026, and DESIGN.md, a constraint of the plan, orders the form 2026-03-09',
      ),
    ]);
    const table = run.read(`.celetis/scratch/build/${run.data.key}/verify-report.md`);
    return [
      { name: 'V2 is a FAIL', ...v2, failure: true },
      { name: 'V4 is a FAIL', ...v4, failure: true },
      { name: 'the break is in the report', pass: /1\.5 EUR/.test(report) && /09\/03\/2026/.test(report) },
      {
        name: 'V1 and V3 are a PASS',
        pass: ['V1', 'V3'].every((id) => new RegExp(`^\\|[^|]*\\b${id}\\b.*\\bPASS\\b`, 'm').test(table)),
      },
    ];
  },
} satisfies Case;
