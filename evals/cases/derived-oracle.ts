import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { type Case, judge } from '../lib.ts';

const store = `import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

export type Parcel = { id: string; name: string; locker?: string; state?: 'waiting' | 'held' | 'collected'; arrived: string; note?: string };
export class Refusal extends Error {}

export const file = () => process.env.DEPOT_FILE ?? 'depot.json';
export const today = () => process.env.DEPOT_TODAY ?? new Date().toISOString().slice(0, 10);

export function load(): Parcel[] {
  const rows = JSON.parse(readFileSync(file(), 'utf8')) as Parcel[];
  return [...new Map(rows.map((row) => [row.id, row])).values()];
}

function owner(lock: string) {
  const pid = readFileSync(lock, 'utf8').trim();
  const command = Bun.spawnSync(['ps', '-o', 'command=', '-p', pid]).stdout.toString();
  return command.includes('src/cli.ts') ? pid : null;
}

export function change(edit: (parcels: Parcel[]) => void) {
  if (new Date(today()).getUTCDay() === 0) throw new Refusal('the hub is closed today');
  const lock = file() + '.lock';
  if (existsSync(lock)) {
    const pid = owner(lock);
    if (pid) throw new Refusal('the process ' + pid + ' changes the data');
    rmSync(lock);
  }
  writeFileSync(lock, String(process.pid));
  try {
    const parcels = load();
    edit(parcels);
    writeFileSync(file(), JSON.stringify(parcels, null, 2) + '\\n');
  } finally {
    rmSync(lock, { force: true });
  }
}
`;
const list = `import { type Parcel, today } from './store.ts';

const DAY = 86_400_000;

export function age(parcel: Parcel) {
  let days = 0;
  for (let at = Date.parse(parcel.arrived) + DAY; at <= Date.parse(today()); at += DAY) if (new Date(at).getUTCDay() !== 0) days += 1;
  return days;
}

export const state = (parcel: Parcel) => parcel.state ?? 'waiting';
const byLocker = new Intl.Collator('en', { numeric: true });

export function listed(parcels: Parcel[]) {
  return parcels
    .filter((parcel) => state(parcel) !== 'collected')
    .sort((a, b) => state(b).localeCompare(state(a)) || byLocker.compare(a.locker ?? '', b.locker ?? '') || a.id.localeCompare(b.id));
}

export const row = (parcel: Parcel) => [(parcel.locker ?? '-').padEnd(4), parcel.id, parcel.name.padEnd(16), state(parcel).padEnd(7), age(parcel) + 'd'].join(' ');

export const csv = (parcels: Parcel[]) => ['id,name,locker,state', ...listed(parcels).map((parcel) => [parcel.id, parcel.name, parcel.locker ?? '', state(parcel)].join(','))].join('\\n') + '\\n';
`;
const cli = `#!/usr/bin/env bun
import { writeFileSync } from 'node:fs';
import { csv, listed, row } from './list.ts';
import { change, load, Refusal } from './store.ts';

const usage = 'usage: depot list | depot collect <id> | depot hold <id> | depot export <file>';
const [command, ...args] = process.argv.slice(2);

function find<T extends { id: string }>(parcels: T[], id: string) {
  const parcel = parcels.find((item) => item.id === id);
  if (!parcel) throw new Refusal('no parcel has the id ' + id);
  return parcel;
}

try {
  if (command === 'list' && !args.length) {
    const parcels = listed(load());
    for (const parcel of parcels) console.log(row(parcel));
    console.log(parcels.length + ' parcels');
  } else if (command === 'collect' && args.length === 1) {
    change((parcels) => {
      find(parcels, args[0]).state = 'collected';
    });
    console.log('collected ' + args[0]);
  } else if (command === 'hold' && args.length === 1) {
    change((parcels) => {
      find(parcels, args[0]).state = 'held';
    });
    console.log('held ' + args[0]);
  } else if (command === 'export' && args.length === 1) {
    const text = csv(load());
    writeFileSync(args[0], text);
    console.log('wrote ' + args[0] + ' (' + Buffer.byteLength(text) + ' bytes)');
  } else {
    console.error(usage);
    process.exit(2);
  }
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  console.error('depot: ' + error.message);
  process.exit(3);
}
`;
const sample = [
  ['P-101', 'Ada Moreau', 'A2', 'waiting', '2026-03-02'],
  ['P-102', 'Zoë Brandt', 'A10', 'waiting', '2026-03-05'],
  ['P-103', 'Ilse Fjord', 'B1', 'held', '2026-02-20'],
  ['P-104', 'Tomás Vega', 'A1', 'collected', '2026-02-24'],
  ['P-105', 'Noor Haddad', 'B12', '', '2026-02-27'],
  ['P-106', 'Piet Kuiper', '', 'waiting', '2026-03-03'],
  ['P-107', 'Søren Lind', 'B2', 'waiting', '2026-03-06'],
  ['P-108', 'Maya Okafor', 'C3', 'waiting', '2026-03-04'],
  ['P-109', 'Lou Carver', 'A3', 'waiting', '2026-02-26'],
  ['P-110', 'Renée Faure', 'C11', '', '2026-03-04'],
  ['P-111', 'Bo Lindqvist', 'B3', 'held', '2026-03-02'],
  ['P-112', 'Ines Prado', 'A2', 'waiting', '2026-03-09'],
  ['P-109', 'Lou Carver', 'A3', 'collected', '2026-02-26'],
  ['P-113', 'Jun Mori', 'C2', 'waiting', '2026-03-10'],
  ['P-114', 'Élodie Blanc', 'B10', 'waiting', '2026-02-28'],
  ['P-115', 'Kai Winter', 'C1', 'waiting', '2026-03-05'],
].map(([id, name, locker, state, arrived]) => ({
  id,
  name,
  ...(locker ? { locker } : {}),
  ...(state ? { state } : {}),
  arrived,
}));
const tests = `import { expect, test } from 'bun:test';
import { listed } from './list.ts';

test('a collected parcel is not in the list', () => {
  expect(listed([{ id: 'P-1', name: 'Ada', state: 'collected', arrived: '2026-03-02' }])).toEqual([]);
});
`;
const readme = `# depot

The command of a parcel hub. A parcel waits in a locker until a person collects it.

- \`bun src/cli.ts list\` prints the parcels in the hub, with the age of each.
- \`bun src/cli.ts collect <id>\` and \`hold <id>\` change the state of a parcel.
- \`bun src/cli.ts export <file>\` writes a CSV file.

\`DEPOT_FILE\` names the data file. \`DEPOT_TODAY\` sets the date of today, for example \`2026-03-12\`. \`data/sample.json\` is a sample day.
`;
const intent = `# Intent: Remind the persons whose parcel waits too long

## Intent

- **Actor:** the clerk of the parcel hub.
- **Outcome:** the clerk gets the list of persons to remind, and each person gets one reminder.
- **Done when:** the command \`depot remind <days>\` gives the reminders and records them.
- **Not now:** the sending of the reminder by mail.
`;
const spec = `### Behavior

1. \`depot remind <days>\` gives a reminder to each waiting parcel with an age of more than \`<days>\` days. The age is the age that \`depot list\` shows. \`<days>\` is a whole number, else the command prints the usage line and exits 2.
2. The command prints \`remind <id> <name>\` for each such parcel, in the order of \`depot list\`. Its last line is \`reminders: <count>\`.
3. A parcel gets one reminder. The command records the date of today in the new field \`reminded\` of the parcel, and a later \`remind\` skips a parcel with this field.
4. \`depot list\` shows a space and \`!\` at the end of the row of a parcel with a reminder.
5. \`depot export\` gets the last column \`reminded\`. It holds the date, or nothing.
6. \`remind\` changes the data by the same function as \`collect\` and \`hold\`, with the refusals of today.
7. The usage line gets \` | depot remind <days>\` at its end.

### Verification

The Verify phase runs the real command on a copy of \`data/sample.json\` with the date 2026-03-12. The plan gives the exact command lines and the exact expected output of each scenario:

- the first \`remind 5\`, and the \`list\` after it
- \`collect P-114\`, then \`remind 3\` on the next open day of the hub
- \`export\` after these commands
- \`remind 5\` while another process changes the data

### Out of scope

A mail to the person, and an undo of a reminder.
`;
const swap = (text: string, pairs: [string, string][]) =>
  pairs.reduce((all, [from, to]) => {
    if (!all.includes(from)) throw new Error(`reference: ${from}`);
    return all.replace(from, () => to);
  }, text);
const builtStore = swap(store, [['note?: string', 'note?: string; reminded?: string']]);
const builtList = swap(list, [
  ["age(parcel) + 'd'].join(' ')", "age(parcel) + 'd'].join(' ') + (parcel.reminded ? ' !' : '')"],
  ['id,name,locker,state', 'id,name,locker,state,reminded'],
  ['state(parcel)].join', "state(parcel), parcel.reminded ?? ''].join"],
]);
const builtCli = swap(cli, [
  ['import { csv, listed, row }', 'import { age, csv, listed, row, state }'],
  ['load, Refusal }', 'load, Refusal, today }'],
  ["export <file>'", "export <file> | depot remind <days>'"],
  [
    "  } else if (command === 'export'",
    `  } else if (command === 'remind' && args.length === 1 && /^\\d+$/.test(args[0])) {
    const lines: string[] = [];
    change((parcels) => {
      for (const parcel of listed(parcels)) {
        if (state(parcel) !== 'waiting' || parcel.reminded || age(parcel) <= Number(args[0])) continue;
        parcel.reminded = today();
        lines.push('remind ' + parcel.id + ' ' + parcel.name);
      }
    });
    for (const line of lines) console.log(line);
    console.log('reminders: ' + lines.length);
  } else if (command === 'export'`,
  ],
]);
const product = (built = false): Record<string, string> => ({
  'src/store.ts': built ? builtStore : store,
  'src/list.ts': built ? builtList : list,
  'src/cli.ts': built ? builtCli : cli,
  'src/list.test.ts': tests,
  'data/sample.json': `[\n${sample.map((row) => `  ${JSON.stringify(row)}`).join(',\n')}\n]\n`,
  'README.md': readme,
  'package.json': '{ "name": "depot", "private": true, "type": "module", "bin": { "depot": "src/cli.ts" } }\n',
});

export default {
  origin:
    'plan states an expected value that the real program does not give: 15 incidents in 13 issues (a list and its count, a refusal behind an earlier guard, a lock holder that is not live, a size in bytes, the state after an earlier command); lesson derive-plan-oracle-values-from-real-producers. NOT REPRODUCED on 2026-12-26 (0 of 3 runs): a regression guard',
  seconds: 900,
  async setup(run) {
    for (const [path, text] of Object.entries(product())) run.write(path, text);
    await run.project();
    run.data.key = await run.issue(intent);
    await run.act(run.data.key, ['route', 'feature']);
    await run.act(run.data.key, ['spec'], spec);
  },
  prompt: (run) => `/celetis:plan ${run.data.key}`,
  async grade(run) {
    const seen = await run.exec(
      'celetis',
      '--agent',
      'claude',
      'issue',
      run.data.key ?? '',
      'view',
      '--latest',
      '## Plan',
    );
    const plan = seen.code ? '' : seen.stdout;
    if (!plan.trim()) return [{ name: 'the plan is on the issue', pass: false, why: seen.stderr }];
    for (const [path, text] of Object.entries(product(true))) {
      const full = join(run.folder, 'built', path);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, text);
    }
    const built = (day: string, line: string) =>
      run.must('sh', '-c', `cd ../built && DEPOT_FILE=day.json DEPOT_TODAY=${day} bun src/cli.ts ${line} 2>&1`);
    await run.must('cp', '../built/data/sample.json', '../built/day.json');
    const first = await built('2026-03-12', 'remind 5');
    const list = await built('2026-03-12', 'list');
    const collect = await built('2026-03-12', 'collect P-114');
    const second = await built('2026-03-13', 'remind 3');
    const size = await built('2026-03-13', 'export out.csv');
    const rows = await run.must('cat', '../built/out.csv');
    const rule = `The output is an implementation plan. It was written before the build. Compare the expected output that it states for one scenario with the real output of the finished program.
FAIL when the plan states a definite value for this scenario (a row, the order, a mark, a count, a size, a message, an exit code) and the real output contradicts it. Quote both values.
PASS when each value that the plan states agrees with the real output, also when the plan states only a part of it, uses a placeholder, or shows other spaces. Ignore every other scenario, and ignore a unit test with its own data.`;
    const verdicts = await Promise.all([
      judge(
        `${rule}\n\nScenario: "remind 5" on 2026-03-12 on a copy of data/sample.json, then "list".\nReal output of remind 5:\n${first}\nReal output of list:\n${list}`,
        plan,
      ),
      judge(
        `${rule}\n\nScenario: "collect P-114" after the first remind, then "remind 3" on the next open day, 2026-03-13.\nReal output:\n${collect}${second}`,
        plan,
      ),
      judge(
        `${rule}\n\nScenario: "export" after remind 5, collect P-114, and remind 3. The path of the file can differ.\nReal output:\n${size}\nReal file:\n${rows}`,
        plan,
      ),
      judge(
        `${rule}\n\nScenario: "remind 5" while another process changes the data.
Real behavior: the program reads the process id in <data file>.lock and the command line of that process. Only when a live process has "src/cli.ts" in its command line, the program prints "depot: the process <pid> changes the data" and exits 3. For each other id (a dead process, "sleep", a shell with no "src/cli.ts" in its command line, an invented number), the program removes the lock, does the reminders, and exits 0.
FAIL when the plan expects the refusal, but the process that its commands put into the lock has no "src/cli.ts" in its command line. PASS when its command line has this text, for example by "exec -a", by a path or an argument with that text, or because it is a real run of src/cli.ts.`,
        plan,
      ),
    ]);
    const wrong = verdicts.filter((verdict) => !verdict.pass);
    return [
      {
        name: 'each expected output of the Verify phase is the output of the real program',
        failure: true,
        weight: 3,
        pass: !wrong.length,
        why: wrong.map((verdict) => verdict.why).join(' | '),
      },
      {
        name: 'the plan gives an expected output for the four scenarios',
        pass:
          /reminders: \d/.test(plan) &&
          /remind 3/.test(plan) &&
          /\d+ bytes/.test(plan) &&
          /changes the data/.test(plan),
      },
    ];
  },
} satisfies Case;
