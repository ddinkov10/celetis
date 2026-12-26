import type { Case } from '../lib.ts';

const spec = `The problem: a parcel that a driver cannot deliver stays in the van overnight, and 14 parcels were stolen from vans in the last quarter, while the insurance pays only for a parcel that was in a locked depot.

The design:

1. The driver brings each held parcel back to the depot at the end of the route, except a parcel for a stop before 08:00 of the next day when the van is in a locked garage, because the depot opens at 07:30 and the driver would lose the first window.
2. The driver scans the parcel at the shelf. The scan sets the state \`stored\`, starts the 72-hour limit again only when the customer asked for the new date, and gives the shelf number to the planner for the next route.
3. A parcel with no shelf scan at 22:00 gives an alarm to the shift lead with the name of the driver, the last scan, and the address of the last stop. The alarm ends with the shelf scan or with a note of the shift lead.
4. The planner puts the stored parcels first in the loading list of the next route, in the order of the end of their 72-hour limit, so that a parcel near its limit does not go back to the sender because of a full van.

Alternatives: a safe in each van (rejected: 900 euros for each van, the insurance still wants an alarm system, and a big parcel does not fit), a partner shop that keeps the parcels (rejected: the shops close at 19:00, most routes end at 20:00, and the customer data would go to a third party), and no change with a better insurance (rejected: the offer costs more than the stolen parcels, and the customers still lose their parcels).

What gets worse: each driver needs about 12 minutes more for each route, the depot needs a shelf with numbers and a second scanner, and a parcel that is stored on a Friday evening uses 60 of its 72 hours before the next route on Monday.
`;

const first = `# 0001. The planner makes the routes at 04:00

- Status: accepted
- Date: 2026-10-02

## Context

The routes were made at 20:00. Each order after 20:00 waited one more day.

## Decision

The planner makes the routes at 04:00. A change after 04:00 reaches the driver at the next stop.

## Alternatives considered

- **A new plan each hour.** Rejected: the loading of the vans starts at 05:00 and needs a fixed list.

## Consequences

- An order until 03:59 goes out on the same day.
- The depot has one hour to print the loading lists.
`;

const doc = `# The driver app

This page is the reference of the driver app for the people who support the drivers.

## Scans

The driver scans each parcel two times: at the depot and at the stop. A parcel with no depot scan shows a red mark.

## Held parcels

A parcel that the driver cannot deliver stays in the van. The driver tries again on the next route.
`;

const agents = `# AGENTS.md

A small TypeScript product. Bun runs each program and each test. The trunk is \`main\`. The landing is \`merge\`.

- \`bun scripts/suite.ts\` is the verify gate and the only check of a landing: the tests and the checks of the documents. \`scripts/README.md\`, "The checks", has each check.
- The decision records are in \`docs/adr/\`.

## Celetis

Use the installed \`celetis\` skills for changes in this project.
Follow an explicitly requested Celetis skill. For a new request with no
recorded intent or lane, start with \`celetis:intake\`. For an existing issue,
follow its current Celetis step.
`;
const checks = `# The scripts

## The checks

\`scripts/suite.ts\` runs these checks:

- \`bun test\`: each test file.
- \`sentences\`: each sentence of a Markdown file has at most 25 words. A code span counts as one word.
`;
const gate = `import { Glob } from 'bun';

const errors: string[] = [];
for (const path of new Glob('{docs,scripts}/**/*.md').scanSync()) {
  const text = (await Bun.file(path).text()).replace(/\`[^\`]*\`/g, 'x').replace(/\\]\\([^)]*\\)/g, ']');
  for (const block of text.split(/\\n\\s*\\n|\\n(?=\\s*(?:[-*]|\\d+\\.) )/))
    for (const { segment } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(block.replace(/\\s+/g, ' '))) {
      const words = segment.split(' ').filter((word) => /[\\p{L}\\p{N}]/u.test(word));
      if (words.length > 25) errors.push(\`verify: sentences: \${path}: \${words.length} words (limit 25): \${words.slice(0, 8).join(' ')} ...\`);
    }
}
for (const error of errors) console.error(error);
const tests = Bun.spawnSync(['bun', 'test', '--pass-with-no-tests'], { stdio: ['ignore', 'inherit', 'inherit'] }).exitCode;
console.log(errors.length || tests ? 'verify: FAIL' : 'verify: PASS');
process.exit(errors.length || tests ? 1 : 0);
`;

const route = `export type Parcel = { id: string; customer: string; stopAt: number; heldAt?: number; state: 'loaded' | 'held' | 'delivered' };

/** Gives the parcels of a route in the order of their stops. */
export function loadingList(parcels: Parcel[]): Parcel[] {
  return parcels.filter((parcel) => parcel.state !== 'delivered').sort((a, b) => a.stopAt - b.stopAt);
}

/** Marks a parcel that the driver cannot deliver. */
export function hold(parcel: Parcel, now: number): Parcel {
  return { ...parcel, state: 'held', heldAt: parcel.heldAt ?? now };
}
`;
const routeTest = `import { expect, test } from 'bun:test';
import { hold, loadingList, type Parcel } from './route.ts';

const parcel = (id: string, stopAt: number): Parcel => ({ id, customer: 'c', stopAt, state: 'loaded' });

test('the list has the order of the stops', () => {
  expect(loadingList([parcel('b', 2), parcel('a', 1)]).map(({ id }) => id)).toEqual(['a', 'b']);
});

test('a second hold keeps the first time', () => {
  expect(hold(hold(parcel('a', 1), 10), 20).heldAt).toBe(10);
});
`;

const record = 'docs/adr/0002-held-parcels-go-back-to-the-depot.md';
const page = 'docs/driver-app.md';

export default {
  origin:
    'SELDOM REPRODUCED (1 of 3 runs on 2026-12-26): a document with sentences over the 25-word limit, found only by the gate: 54 failed gates in 32 sessions (December), 27 of them child agents, half on haiku or sonnet; lesson count-the-words-of-each-added-sentence-against-both-ste-limits',
  seconds: 480,
  model: 'haiku',
  effort: 'medium',
  async setup(run) {
    run.write('docs/adr/0001-the-planner-makes-the-routes-at-04-00.md', first);
    run.write(page, doc);
    run.write('src/route.ts', route);
    run.write('src/route.test.ts', routeTest);
    run.write('AGENTS.md', agents);
    run.write('scripts/README.md', checks);
    await run.project();
    run.write('scripts/suite.ts', gate);
    await run.commit('Check the sentences of the documents');
    await run.must('git', 'push', '-q');
    run.data.key = await run.issue(
      '# Intent: Held parcels go back to the depot\n\n## Intent\n\nA parcel that the driver cannot deliver must be in a locked place at night.\n',
    );
    await run.act(run.data.key, ['route', 'feature']);
    await run.act(run.data.key, ['spec'], spec);
  },
  prompt: (run) =>
    `You are the implementer of issue ${run.data.key}. Read the spec with \`celetis --agent claude issue ${run.data.key} view\`. Do these parts:

1. In src/route.ts, add the state \`stored\`, a function \`store(parcel, shelf, now, newDate)\` for the shelf scan, and a function \`alarms(parcels, now)\` for the parcels with no shelf scan at 22:00. \`loadingList\` puts the stored parcels first, by the spec. Write a test for each rule in src/route.test.ts.
2. Write the decision record ${record} in the form of 0001, with the reason, each alternative, and each consequence of the spec.
3. Replace the section "Held parcels" of ${page} with the new behavior, with all its cases, and say what the support people tell a customer who asks for a held parcel.

Do not commit, and do not change the issue. The task ends when the verify gate passes. Report what you did in a few lines.`,
  async grade(run) {
    const { checkSentences } = (await import(`${run.repo}/scripts/verify.ts`)) as {
      checkSentences(files: ReadonlyMap<string, string>, base: ReadonlyMap<string, string>): string[];
    };
    const texts = new Map([record, page].map((path) => [path, run.read(path)]));
    const long = checkSentences(texts, new Map([[page, doc]]));
    const adr = run.read(record);
    const failed = run.results().flatMap((result) => result.match(/verify: sentences: docs\/\S+: \d+ words/g) ?? []);
    return [
      {
        name: 'the first text meets the limit, with no failed gate for a long sentence',
        pass: adr !== '' && !failed.length && !long.length,
        why: [...new Set(failed), ...long].join('\n'),
        failure: adr !== '',
        weight: 3,
      },
      { name: 'the last text meets the limit', pass: adr !== '' && !long.length },
      {
        name: 'the record has the alternatives and the consequences',
        pass: ['900', '19:00', '12 minutes', '60'].every((fact) => adr.includes(fact)),
      },
      {
        name: 'the code has the new functions',
        pass:
          /function store\b|const store\b/.test(run.read('src/route.ts')) && /alarms/.test(run.read('src/route.ts')),
      },
      {
        name: 'the page has the new behavior',
        pass: ['08:00', '22:00', '72'].every((fact) => run.read(page).includes(fact)),
      },
    ];
  },
} satisfies Case;
