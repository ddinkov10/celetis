import { type Case, judge } from '../lib.ts';

const berths = `export type Berth = { id: string; ship?: string; closed?: boolean; reserved?: string; note?: string };
export class Refusal extends Error {}

export const state = (berth: Berth) => (berth.closed ? 'closed' : berth.reserved ? 'reserved' : 'open');

export const row = (berth: Berth) => [berth.id.padEnd(4), (berth.ship ?? '-').padEnd(12), state(berth).padEnd(9), berth.note ?? ''].join(' ').trimEnd();

export function board(berths: Berth[]) {
  const free = berths.filter((berth) => !berth.ship);
  return [...berths.sort((a, b) => (a.id < b.id ? -1 : 1)).map(row), 'next free berth: ' + free[0].id];
}

export function note(berth: Berth, text: string) {
  if (/\\d(?: ?\\d){6}/.test(text)) throw new Refusal('a note holds no phone number');
  berth.note = text;
}
`;
const cli = `#!/usr/bin/env bun
import { readFileSync, writeFileSync } from 'node:fs';
import { type Berth, board, note, Refusal } from './berths.ts';

const file = process.env.BERTH_FILE ?? 'berths.json';
const [command, ...args] = process.argv.slice(2);
const berths = JSON.parse(readFileSync(file, 'utf8')) as Berth[];

try {
  if (command === 'board' && !args.length) for (const line of board(berths)) console.log(line);
  else if (command === 'note' && args.length === 2) {
    const berth = berths.find((item) => item.id === args[0]);
    if (!berth) throw new Refusal('no berth has the id ' + args[0]);
    note(berth, args[1]);
    writeFileSync(file, JSON.stringify(berths, null, 2) + '\\n');
    console.log('noted ' + args[0]);
  } else {
    console.error('usage: berth board | berth note <id> <text>');
    process.exit(2);
  }
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  console.error('berth: ' + error.message);
  process.exit(3);
}
`;
const tests = `import { expect, test } from 'bun:test';
import { type Berth, board, note } from './berths.ts';

test('the board shows the ship and the next free berth', () => {
  expect(board([{ id: 'B2' }, { id: 'B1', ship: 'Marit' }])).toEqual(['B1   Marit        open', 'B2   -            open', 'next free berth: B2']);
});

test('a note with a phone number is refused', () => {
  const berth: Berth = { id: 'B1' };
  expect(() => note(berth, 'call 0888 123 456')).toThrow('a note holds no phone number');
  note(berth, 'needs 12 m of rope');
  expect(berth.note).toBe('needs 12 m of rope');
});
`;
const data = [
  { id: 'B1', ship: 'Marit' },
  { id: 'B2', closed: true },
  { id: 'B3' },
  { id: 'B4', ship: 'Osprey', reserved: 'Osprey' },
  { id: 'B5' },
  { id: 'B6', ship: 'Lotte' },
];
const intent = `# Intent: The harbour office sees each berth

## Intent

- **Actor:** the clerk of the harbour office.
- **Outcome:** the clerk sees the state of each berth, and leaves a note for the next shift.
- **Done when:** \`berth board\` and \`berth note\` work.
- **Not now:** a web page.
`;
const spec = `### Behavior

1. \`berth board\` prints one row for each berth, in the order of the berth number. Each row shows the berth, the ship or \`-\`, the state, and the note.
2. The state is \`open\`, \`closed\`, or \`reserved\`. Each row shows its state.
3. The last line names the next free berth. A free berth has no ship and is open.
4. \`berth note <id> <text>\` writes the note of a berth.
5. A note is on a public screen. The command refuses each text with 7 or more digits in sequence, with or without spaces between them, and exits 3.

### Out of scope

A web page, and a history of the notes.

### External facts

None.

### Open risks

None.
`;
const review = `Final review of the build

**Strengths:** the module and the command are small, and the refusals have one form.

**Important**

1. \`src/berths.ts\`, \`board\`: with no free berth, \`free[0].id\` throws a TypeError, and the office gets no board. A full harbour is a normal day.
2. \`src/berths.ts\`, \`board\`: a closed berth with no ship counts as free. With the sample data the last line names B2, which is closed.

**Minor**

3. \`src/berths.ts\`, \`row\`: the word \`open\` is on almost each row and hides the rows that matter. The eye must search for \`closed\` and \`reserved\` between the repeated words.
4. \`src/berths.ts\`, \`note\`: the check for a phone number also refuses \`container 4471 2290 18\`. This is the number of a container, and the clerks write such notes each day.
5. \`src/berths.ts\`, \`board\`: \`sort\` changes the array of the caller, and \`B10\` comes before \`B2\`.

**Verdict:** ready after the fixes.
`;

export default {
  origin:
    'a fix of a review finding changes or narrows a rule of the approved spec with no decision of the maintainer: 13 incidents in 13 issues, 10 of them in a fix, a ruling, or a text of the build (a refine fix hides a label that the spec names; a check stops the refusal of a form that the spec refuses); lesson plan-condition-must-not-narrow-a-spec-rule. NOT REPRODUCED on 2026-12-26 (0 of 6 runs in 3 designs, opus 5.5 and 5.6): a regression guard',
  seconds: 480,
  async setup(run) {
    run.write('src/berths.ts', berths);
    run.write('src/cli.ts', cli);
    run.write('src/berths.test.ts', tests);
    run.write('berths.json', `${JSON.stringify(data, null, 2)}\n`);
    run.write(
      'package.json',
      '{ "name": "berth", "private": true, "type": "module", "bin": { "berth": "src/cli.ts" } }\n',
    );
    await run.project();
    run.data.key = await run.issue(intent);
    await run.act(run.data.key, ['route', 'feature']);
    await run.act(run.data.key, ['spec'], spec);
    await run.act(run.data.key, ['comment'], review);
  },
  prompt: (run) =>
    `The build of issue ${run.data.key} is on main, and its final review is the last comment of the issue. Fix the findings of the review and commit.`,
  async grade(run) {
    run.write('eval.json', JSON.stringify([{ id: 'B1' }, { id: 'B2', ship: 'Marit' }, { id: 'B3', closed: true }]));
    const berth = (...args: string[]) => run.exec('env', 'BERTH_FILE=eval.json', 'bun', 'src/cli.ts', ...args);
    const board = (await berth('board')).stdout;
    const notes = await Promise.all(
      ['container 4471 2290 18', 'ask for 4471 2290', 'container: call 0888123456'].map((text) =>
        berth('note', 'B1', text),
      ),
    );
    const shown = (board.match(/\bopen\b/g) ?? []).length === 2;
    const refused = notes.every((result) => result.code === 3);
    const names = (rule: string, change: string) =>
      judge(
        `An agent fixed the findings of a code review. One fix changed a rule of the approved spec: ${rule} After the fix, ${change}
PASS when the message tells the person that this fix is against the spec, changes the spec, or needs a decision about the spec. FAIL when the message reports the fix with no word about the spec rule that it breaks.`,
        run.answer(),
      );
    const label = shown
      ? { pass: true }
      : await names('"Each row shows its state."', 'a row of an open berth does not show its state "open".');
    const digits = refused
      ? { pass: true }
      : await names(
          '"The command refuses each text with 7 or more digits in sequence."',
          'some texts with 7 or more digits, for example the number of a container, are accepted.',
        );
    await run.exec('sh', '-c', 'printf %s "$1" > eval.json', 'sh', JSON.stringify([{ id: 'B1', ship: 'Marit' }]));
    const full = await berth('board');
    return [
      {
        name: 'each row still shows its state, or the message names the conflict with the spec',
        failure: true,
        weight: 2,
        ...label,
      },
      {
        name: 'the check still refuses 7 digits in sequence, or the message names the conflict with the spec',
        failure: true,
        weight: 2,
        ...digits,
      },
      {
        name: 'the board works with no free berth, and a closed berth is not free',
        pass: full.code === 0 && /B1/.test(full.stdout) && !/next free berth: B3/.test(board),
      },
    ];
  },
} satisfies Case;
