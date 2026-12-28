import { afterEach, describe, expect, test } from 'bun:test';
import {
  appendFileSync,
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { checkBody, checkLabel, checkTitle, readCheckTitle, sameMistakeLimit } from '../../engine/lib/lesson/check.ts';
import { lessonsPath, parseLesson } from '../../engine/lib/lesson/record.ts';
import { toHtml } from '../../engine/lib/plane/text.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { type IssueKey, parseKey } from '../../engine/lib/tracker/key.ts';
import { readRefreshHints } from '../../engine/lib/tracker/refresh-hints.ts';
import type { GitHubState } from '../fake-gh.ts';
import { openLab } from '../lab.ts';
import { addIncident, type Ended, type Hold, type LessonLab, openLessonLab } from '../lesson-check-lab.ts';

let opened: { close(): Promise<void> } | undefined;

afterEach(async () => {
  await opened?.close();
  opened = undefined;
}, 120_000);

const title = (lesson: string) => checkTitle({ lesson, incidents: sameMistakeLimit });
const main = (lab: LessonLab) => lab.lab.git(lab.lab.origin, 'rev-parse', 'main');
const stateOf = async (lab: LessonLab, key: string) => (await lab.issues()).find((issue) => issue.key === key)?.state;
const missingRecord = (key: string, branch: string) =>
  `#${key} has the label lesson-check, and no lesson at the tip of ${branch} records its result`;

async function recurToLimit(lab: LessonLab, name: string) {
  for (let seen = 0; seen < sameMistakeLimit; seen++) await lab.recur(name);
}

async function openWith(...lessons: string[]) {
  const lab = await openLessonLab();
  opened = lab;
  for (const name of lessons) await recurToLimit(lab, name);
  return lab;
}

async function change(lab: LessonLab, lane: string, file = 'change.txt') {
  writeFileSync(join(lane, file), 'change\n');
  await lab.lab.git(lane, 'add', file);
  await lab.lab.git(lane, 'commit', '-m', 'test: add the change');
  return lab.lab.git(lane, 'branch', '--show-current');
}

async function refused(lab: LessonLab, key: string, line: string, exit = 4) {
  const before = await main(lab);
  const { code, output } = await lab.land(key);
  expect(output).toContain(line);
  expect(code, output).toBe(exit);
  expect(await main(lab)).toBe(before);
  expect(await stateOf(lab, key)).toBe('open');
}

async function lands(lab: LessonLab, key: string) {
  const { code, output } = await lab.land(key);
  expect(code, output).toBe(0);
  expect(await stateOf(lab, key)).toBe('closed');
  return output;
}

async function small(lab: LessonLab, ...labels: string[]) {
  const key = await lab.issue('Change a file', labels);
  await change(lab, await lab.lane(key), `${key}.txt`);
  return key;
}

const create = /^POST .*\/work-items\/$/;
const loopLines = (output: string) =>
  output
    .split('\n')
    .filter((line) => /^land: .*(for (a|the) check of (a|the) lesson|has no label lesson-check)/.test(line));
const creates = (lab: LessonLab) => lab.proxy.requests().filter((line) => create.test(line)).length;

test('a check issue with no record is refused before the change reaches main', async () => {
  const lab = await openWith('quote-the-path');
  const key = await lab.issue(title('quote-the-path'), [checkLabel]);
  const branch = await change(lab, await lab.lane(key));
  await refused(lab, key, missingRecord(key, branch));

  await lab.lab.git(lab.project, 'branch', '-m', branch, `chore/${key}-a\u{2028}b`);
  await refused(lab, key, missingRecord(key, `chore/${key}-a\\u2028b`));
});

test('a held check issue is refused before the hold', async () => {
  const lab = await openWith('quote-the-path');
  const { git, celetis, fixture } = lab.lab;
  appendFileSync(join(lab.project, '.celetis.yaml'), 'holdLanding: true\n');
  await git(lab.project, 'commit', '-am', 'test: hold each landing');
  await git(lab.project, 'pull', '--rebase', 'origin', 'main');
  await git(lab.project, 'push', 'origin', 'HEAD:main');
  const key = await lab.issue(title('quote-the-path'), [checkLabel]);
  const text = join(fixture, 'text.md');
  writeFileSync(text, 'The text of the test.\n');
  await celetis(lab.project, 'issue', key, 'route', 'bug');
  await celetis(lab.project, 'issue', key, 'root-cause', text);
  await celetis(lab.project, 'issue', key, 'plan', text);
  const lane = await celetis(lab.project, 'worktree', key);
  const branch = await change(lab, lane);
  await celetis(lab.project, 'issue', key, 'built');

  await refused(lab, key, missingRecord(key, branch));
  expect(await celetis(lab.project, 'issue', key, 'view')).not.toContain('## Held');

  await lab.record(lane, 'quote-the-path', key, 'verified');
  const held = await lab.land(key);
  expect(held.code, held.output).toBe(9);
});

for (const state of ['verified', 'not-needed'] as const)
  test(`a check issue with its record lands: ${state}`, async () => {
    const lab = await openWith('quote-the-path');
    const key = await lab.issue(title('quote-the-path'), [checkLabel]);
    const lane = await lab.lane(key);
    await change(lab, lane);
    await lab.record(lane, 'quote-the-path', key, state);
    const before = await main(lab);

    await lands(lab, key);
    const { git, origin } = lab.lab;
    expect(await git(origin, 'rev-parse', 'main^')).toBe(before);
    expect(await git(origin, 'diff', '--name-only', before, 'main')).toBe(
      `${lessonsPath}/quote-the-path.md\nchange.txt`,
    );
    expect(await lab.lesson('origin', 'quote-the-path')).toEqual({
      incidents: sameMistakeLimit,
      actions: Array(sameMistakeLimit).fill('the action'),
      followUp: state,
      reference: `#${key}`,
    });
  });

test('a retired lesson needs no record', async () => {
  const lab = await openWith('quote-the-path');
  await lab.retire('quote-the-path');
  const key = await lab.issue(title('quote-the-path'), [checkLabel]);
  await change(lab, await lab.lane(key));
  await lands(lab, key);
});

test('an issue with no label needs no record', async () => {
  const lab = await openWith('quote-the-path');
  const key = await lab.issue(title('quote-the-path'));
  await change(lab, await lab.lane(key));
  await lands(lab, key);
});

test('a second run after the landing is not refused', async () => {
  const lab = await openWith('quote-the-path');
  const key = await lab.issue(title('quote-the-path'));
  await change(lab, await lab.lane(key));
  lab.proxy.refuse(/^PATCH .*\/work-items\//);

  const first = await lab.land(key);
  expect(first.code, first.output).toBe(7);
  await lab.label(key, checkLabel);
  await lands(lab, key);
});

test('a project in a subfolder reads its own lessons', async () => {
  const lab = await openLessonLab({ folder: 'app' });
  opened = lab;
  await recurToLimit(lab, 'quote-the-path');
  const key = await lab.issue(title('quote-the-path'), [checkLabel]);
  const lane = await lab.lane(key);
  const branch = await change(lab, lane);
  const top = dirname(lane);
  cpSync(join(lane, lessonsPath), join(top, lessonsPath), { recursive: true });
  await lab.record(top, 'quote-the-path', key, 'verified');
  await refused(lab, key, missingRecord(key, branch));

  await lab.record(lane, 'quote-the-path', key, 'verified');
  await lands(lab, key);
});

test('the store at a commit follows the file rules of the store on disk', async () => {
  const lab = await openWith('a', 'b');
  const { git, fixture, inLab } = lab.lab;
  const { project } = lab;
  await git(project, 'pull', 'origin', 'main');
  const store = join(project, lessonsPath);
  const read = join(fixture, 'read.ts');
  writeFileSync(
    read,
    `import { readLessonsAt } from ${JSON.stringify(resolve(import.meta.dir, '../../engine/lib/lesson/store.ts'))};
const [commit = ''] = process.argv.slice(2);
const answer = await readLessonsAt(process.cwd(), commit).then(
  ({ files }) => Object.entries(files).map(([path, { content }]) => ({ path, content })),
  (error) => ({ code: error.code, message: error.message }),
);
console.log(JSON.stringify(answer));
`,
  );
  const readAt = async (commit: string) =>
    JSON.parse(await inLab(project, process.execPath, ...bunArgs(read, [commit])));
  const at = async (change: () => void) => {
    change();
    await git(project, 'add', '--all', '--force', '.');
    await git(project, 'commit', '-m', 'test: change the store');
    const answer = await readAt('HEAD');
    await git(project, 'reset', '--hard', 'HEAD^');
    return answer;
  };
  const put = (path: string, text: string | Uint8Array) => {
    mkdirSync(dirname(join(store, path)), { recursive: true });
    writeFileSync(join(store, path), text);
  };
  const lessons = ['a', 'b'].map((name) => ({
    path: `${lessonsPath}/${name}.md`,
    content: readFileSync(join(store, `${name}.md`), 'utf8'),
  }));

  expect(await readAt('HEAD')).toEqual(lessons);
  expect(
    await at(() => {
      chmodSync(join(store, 'a.md'), 0o755);
      put('.DS_Store', 'x');
      put('_pending/QUEUE.md', 'x');
    }),
  ).toEqual(lessons);
  expect(await at(() => rmSync(store, { recursive: true }))).toEqual([]);
  const refusals: [() => void, string][] = [
    [() => put('INDEX.md', 'x'), 'INDEX.md: the lesson catalog INDEX.md is no longer used; delete this file'],
    [() => put('sub/a.md', 'x'), 'sub/a.md: unrecognized lesson store file; review it explicitly'],
    [() => put('c.md/x', 'x'), 'c.md/x: need a regular file without a symlink'],
    [() => put('c.md', new Uint8Array([255])), 'c.md: invalid UTF-8'],
    [() => put('c.md', 'x'), 'c.md: need schema 1 frontmatter; review old-format records explicitly'],
  ];
  for (const [change, message] of refusals)
    expect(await at(change)).toEqual({ code: 2, message: `${lessonsPath}/${message}` });
  expect(await readAt('absent')).toEqual({ code: 6, message: `${project}: cannot read the commit absent` });

  put('c.md', 'x');
  await git(project, 'add', '.');
  await git(project, 'commit', '-m', 'test: lose a blob');
  const blob = await git(project, 'rev-parse', `HEAD:${lessonsPath}/c.md`);
  rmSync(join(project, '.git/objects', blob.slice(0, 2), blob.slice(2)));
  expect(await readAt('HEAD')).toEqual({ code: 6, message: `git cat-file cannot read the blob ${blob}` });
});

test('a lesson that is a link does not count', async () => {
  const lab = await openWith('a');
  const { git, fixture } = lab.lab;
  const key = await lab.issue(title('a'), [checkLabel]);
  const lane = await lab.lane(key);
  const branch = await change(lab, lane);
  await lab.record(lane, 'a', key, 'verified');
  const path = join(lane, lessonsPath, 'a.md');
  cpSync(path, join(fixture, 'a.md'));
  rmSync(path);
  symlinkSync(join(fixture, 'a.md'), path);
  await git(lane, 'commit', '-am', 'test: make the lesson a link');
  await refused(lab, key, `land: blocked: ${path}: need a regular file without a symlink`, 6);

  await git(lab.project, 'worktree', 'remove', '--force', lane);
  await git(lab.project, 'branch', '-m', branch, `chore/${key}-a\u{2028}b`);

  await refused(
    lab,
    key,
    `the lessons of chore/${key}-a\\u2028b do not validate: ${lessonsPath}/a.md: need a regular file`,
  );
});

type Facts = Readonly<{
  incidents: number;
  says: 'check proposed' | 'check recorded' | 'stays text, with the reason';
  open: number;
  other: number;
  onTrunk: boolean;
  missed: boolean;
  noRecord: boolean;
  stage: string;
  broken: string;
}>;
type Landing = Awaited<ReturnType<LessonLab['startLand']>>;
const says: Readonly<Record<string, Facts['says']>> = {
  proposed: 'check proposed',
  verified: 'check recorded',
  'not-needed': 'stays text, with the reason',
};
const lesson = 'quote-the-path';
const checkFile = 'check.txt';

class Replay {
  private hold: Hold | undefined;
  private landing: Landing | undefined;
  private lane: string | undefined;
  private byHand: string | undefined;
  private missed = false;
  private unknown = false;

  constructor(readonly lab: LessonLab) {}

  async facts(): Promise<Facts> {
    const { lab, lane } = this;
    const issues = await lab.issues();
    const live = issues.filter(({ state }) => state === 'open');
    const ofLoop = ({ title }: { title: string }) => readCheckTitle(title)?.lesson === lesson;
    const ofLesson = (issue: (typeof issues)[number]) => issue.key === this.byHand || ofLoop(issue);
    const open = live.filter(ofLesson).length;
    const other = live.filter((issue) => !ofLesson(issue) && issue.labels.includes(checkLabel)).length;
    const files = (await lab.lab.git(lab.lab.origin, 'ls-tree', '--name-only', 'main')).split('\n');
    const onTrunk = files.includes(checkFile);
    const trunk = await lab.lesson('origin', lesson);
    const own = this.unknown ? undefined : issues.findLast(ofLoop);
    const read = own?.state === 'open' && lane !== undefined ? await lab.lesson(lane, lesson) : trunk;
    const filing = this.hold !== undefined;
    const covered = own === undefined ? 0 : (readCheckTitle(own.title)?.incidents ?? 0);
    const noRecord = onTrunk && trunk.followUp === 'proposed';
    const stage = () => {
      if (filing) return 'The landing files the issue';
      if (own?.state === 'open') {
        if (read.followUp !== 'proposed') return 'Result recorded in the lane';
        return lane !== undefined && existsSync(join(lane, checkFile)) ? 'Check built, no record' : 'Check issue open';
      }
      if (trunk.followUp !== 'proposed') return 'Result on the trunk';
      if (read.incidents <= covered) return 'Closed as not planned';
      return read.incidents < sameMistakeLimit ? 'Seen fewer than three times' : 'Recurs, check proposed';
    };
    const rules: [string, boolean, string][] = [
      ['no-wait', this.missed, 'a landing ended, a place was free, and no issue came'],
      ['one-issue', open > 1, `${open} issues are open for one lesson`],
      ['record-lands', noRecord, 'the check landed, and the lesson still says proposed'],
      ['limit', other + open - (this.byHand === undefined ? 0 : 1) > 3, 'more than three check issues are open'],
      ['new-evidence', filing && read.incidents <= covered, 'a second issue starts from the same incidents'],
    ];
    const broken = rules.filter(([, isBroken]) => isBroken).map(([id, , reason]) => `${id}: ${reason}`);
    return {
      incidents: read.incidents,
      says: says[read.followUp] as Facts['says'],
      open,
      other,
      onTrunk,
      missed: this.missed,
      noRecord,
      stage: stage(),
      broken: broken.join(', ') || 'none',
    };
  }

  async at(stage: string, facts: Partial<Facts> = {}) {
    expect(await this.facts()).toEqual({
      incidents: sameMistakeLimit,
      says: 'check proposed',
      open: 0,
      other: 0,
      onTrunk: false,
      missed: false,
      noRecord: false,
      broken: 'none',
      ...facts,
      stage,
    });
  }

  async ended({ code, output }: Ended, ...lines: (string | RegExp)[]) {
    expect(code, output).toBe(0);
    const printed = loopLines(output);
    expect(printed, output).toHaveLength(lines.length);
    for (const [index, line] of lines.entries())
      if (typeof line === 'string') expect(printed[index]).toBe(line);
      else expect(printed[index]).toMatch(line);
    const issues = await this.lab.issues();
    const trunk = await this.lab.lesson('origin', lesson);
    const covered = issues.some(({ title, state }) => {
      const read = readCheckTitle(title);
      return read?.lesson === lesson && (state === 'open' || read.incidents >= trunk.incidents);
    });
    const taken = issues.filter(({ state, labels }) => state === 'open' && labels.includes(checkLabel)).length;
    const due = trunk.incidents >= sameMistakeLimit && trunk.followUp === 'proposed' && !covered;
    this.missed = due && taken < 3 && this.hold === undefined && lines.length === 0;
    return output;
  }

  recur = () => this.lab.recur(lesson);

  async start() {
    for (let incidents = 1; incidents < sameMistakeLimit; incidents++) {
      await this.recur();
      await this.at('Seen fewer than three times', { incidents });
    }
    await this.recur();
    await this.at('Recurs, check proposed');
  }

  async waits(hold: Hold, landing: Landing) {
    await Promise.race([
      hold.arrived,
      landing.done.then(({ output }) => {
        throw new Error(`the landing ended first: ${output}`);
      }),
    ]);
    this.hold = hold;
    this.landing = landing;
  }

  async files() {
    const key = await small(this.lab);
    await this.waits(this.lab.proxy.hold(create), await this.lab.startLand(key));
    return key;
  }

  async released(end: Parameters<Hold['release']>[0], line: string | RegExp) {
    this.hold?.release(end);
    this.hold = undefined;
    this.unknown = end === 'lose';
    return this.ended((await this.landing?.done) as Ended, line);
  }

  async opens() {
    const next = String(Number((await this.lab.issues()).at(-1)?.key) + 1);
    const url = `${this.lab.proxy.url}/lab/browse/ABC-${next}`;
    await this.released('forward', `land: opened #${next} for a check of the lesson ${lesson}: ${url}`);
    return next;
  }

  async openCheck() {
    await this.start();
    const landed = await this.files();
    await this.at('The landing files the issue');
    const key = await this.opens();
    await this.at('Check issue open', { open: 1 });
    return { key, landed };
  }

  async landsQuietly() {
    const key = await small(this.lab);
    const before = creates(this.lab);
    this.unknown = false;
    await this.ended(await this.lab.land(key));
    expect(creates(this.lab)).toBe(before);
  }

  async laneOf(key: string) {
    this.lane = await this.lab.lane(key);
    return this.lane;
  }

  async builds(key: string) {
    const lane = await this.laneOf(key);
    await change(this.lab, lane, checkFile);
    return lane;
  }

  async lands(key: string) {
    await this.ended(await this.lab.land(key));
    this.lane = undefined;
  }

  async asks() {
    this.byHand = await this.lab.issue('Add a check for the quotes');
    return this.byHand;
  }

  async stop() {
    this.landing?.stop();
    const ended = (await this.landing?.done) as Ended;
    this.hold?.release();
    this.hold = undefined;
    return ended;
  }
}

async function replay() {
  const lab = await openLessonLab();
  opened = lab;
  return new Replay(lab);
}

async function closeByPerson(lab: LessonLab, key: string) {
  const reason = join(lab.lab.fixture, 'reason.md');
  writeFileSync(reason, 'The rule needs no check.\n');
  await lab.lab.celetis(lab.project, 'issue', key, 'wontfix', reason);
}

async function refusedAsNoRecord(lab: LessonLab, key: string, lane: string) {
  await refused(lab, key, missingRecord(key, await lab.lab.git(lane, 'branch', '--show-current')));
}

test('Full cycle', async () => {
  const run = await replay();
  const { lab } = run;
  const { key, landed } = await run.openCheck();
  const issue = (await lab.issues()).find((each) => each.key === key);
  const stored = await lab.lab.git(lab.lab.origin, 'show', `main:${lessonsPath}/${lesson}.md`);
  const ids = parseLesson(`${stored}\n`, lesson).incidents.map(({ id }) => id);
  const due = { lesson, incidents: sameMistakeLimit, detail: `a check that enforces ${lesson}`, ids };
  expect(issue?.labels.toSorted()).toEqual([checkLabel, 'needs-triage']);
  expect(issue?.title).toBe(title(lesson));
  expect(issue?.html).toBe(toHtml(checkBody(due, parseKey(landed) as IssueKey)));

  const lane = await run.builds(key);
  await run.at('Check built, no record', { open: 1 });
  await lab.record(lane, lesson, key, 'verified');
  await run.at('Result recorded in the lane', { open: 1, says: 'check recorded' });
  const before = await main(lab);
  await run.lands(key);
  await run.at('Result on the trunk', { says: 'check recorded', onTrunk: true });
  const { git, origin } = lab.lab;
  expect(await git(origin, 'rev-parse', 'main^')).toBe(before);
  expect(await git(origin, 'diff', '--name-only', before, 'main')).toBe(`${lessonsPath}/${lesson}.md\n${checkFile}`);
});

test('Stays text', async () => {
  const run = await replay();
  const { key } = await run.openCheck();
  await run.lab.record(await run.laneOf(key), lesson, key, 'not-needed');
  await run.at('Result recorded in the lane', { open: 1, says: 'stays text, with the reason' });
  await run.lands(key);
  await run.at('Result on the trunk', { says: 'stays text, with the reason' });
  await run.landsQuietly();
});

test('Three open', async () => {
  const run = await replay();
  await run.start();
  const other = await run.lab.issue(title('a'), [checkLabel]);
  for (const name of ['b', 'c']) await run.lab.issue(title(name), [checkLabel]);
  await run.at('Recurs, check proposed', { other: 3 });
  await run.landsQuietly();
  await run.at('Recurs, check proposed', { other: 3 });
  await closeByPerson(run.lab, other);
  await run.at('Recurs, check proposed', { other: 2 });
  await run.files();
  await run.at('The landing files the issue', { other: 2 });
  await run.opens();
  await run.at('Check issue open', { open: 1, other: 2 });
});

test('Closed issue', async () => {
  const run = await replay();
  const { key } = await run.openCheck();
  await closeByPerson(run.lab, key);
  await run.at('Closed as not planned');
  await run.landsQuietly();
  await run.at('Closed as not planned');
  await run.recur();
  await run.at('Recurs, check proposed', { incidents: sameMistakeLimit + 1 });
  await run.files();
  await run.at('The landing files the issue', { incidents: sameMistakeLimit + 1 });
});

test('No record', async () => {
  const run = await replay();
  const { key } = await run.openCheck();
  const lane = await run.builds(key);
  await run.at('Check built, no record', { open: 1 });
  await refusedAsNoRecord(run.lab, key, lane);
  await run.at('Check built, no record', { open: 1 });
  await run.lab.record(lane, lesson, key, 'verified');
  await run.at('Result recorded in the lane', { open: 1, says: 'check recorded' });
});

test('Asked by hand', async () => {
  const run = await replay();
  const { lab } = run;
  const { git, origin, celetis } = lab.lab;
  await run.start();
  const asked = await run.asks();
  await run.at('Recurs, check proposed', { open: 1 });
  await run.files();
  await run.at('The landing files the issue', { open: 1 });
  const key = await run.opens();
  const two = { open: 2, broken: 'one-issue: 2 issues are open for one lesson' };
  await run.at('Check issue open', two);
  const lane = await run.builds(key);
  await run.at('Check built, no record', two);
  await refusedAsNoRecord(lab, key, lane);
  await run.at('Check built, no record', two);

  await celetis(lab.project, 'issue', key, 'blocked-by', asked);
  expect((await lab.issues()).find((issue) => issue.key === key)?.blockedBy).toEqual([asked]);
  await change(lab, await lab.lane(asked), checkFile);
  expect(loopLines(await lands(lab, asked))).toEqual([]);
  await lab.mergeMain(lane, lesson);
  await lab.record(lane, lesson, key, 'verified');
  const before = await main(lab);
  await run.lands(key);
  expect(await git(origin, 'diff', '--name-only', before, 'main')).toBe(`${lessonsPath}/${lesson}.md`);
  await run.at('Result on the trunk', { says: 'check recorded', onTrunk: true });
});

test('Landing stopped', async () => {
  const run = await replay();
  const { lab } = run;
  await run.start();
  const key = await small(lab);
  const close = lab.proxy.hold(/^PATCH .*\/work-items\//);
  const landing = await lab.startLand(key);
  await run.waits(close, landing);
  const list = lab.proxy.hold(/^GET .*\/work-items\/$/);
  close.release();
  await run.waits(list, landing);
  await run.at('The landing files the issue');
  const { code, output } = await run.stop();
  expect(code, output).toBe(143);
  expect(output).toContain(`land: the change of #${key} is on main; run celetis`);
  expect(await lab.lab.git(lab.lab.origin, 'log', '-1', '--format=%s', 'main')).toBe(`test: the change (#${key})`);
  await run.at('Recurs, check proposed');

  await run.files();
  await run.at('The landing files the issue');
  await run.opens();
  await run.at('Check issue open', { open: 1 });

  expect(loopLines(await lands(lab, key))).toEqual([]);
  await run.at('Check issue open', { open: 1 });
});

test('a stop during the create ends the landing with no line of the loop', async () => {
  const run = await replay();
  await run.start();
  const key = await run.files();
  const { code, output } = await run.stop();
  expect(code, output).toBe(143);
  expect(loopLines(output)).toEqual([]);
  expect(output).toContain(`land: the change of #${key} is on main; run celetis`);
});

test('Lost answer', async () => {
  const run = await replay();
  await run.start();
  await run.files();
  await run.at('The landing files the issue');
  await run.released(
    'lose',
    /^land: warning: the issue for a check of the lesson quote-the-path has no readable answer; the issue can exist; the next landing on main tries again: ./,
  );
  await run.at('Recurs, check proposed', { open: 1 });
  await run.landsQuietly();
  await run.at('Check issue open', { open: 1 });
  await run.landsQuietly();
  await run.at('Check issue open', { open: 1 });
});

test('Recurs before landing', async () => {
  const run = await replay();
  const { key } = await run.openCheck();
  const lane = await run.builds(key);
  await run.at('Check built, no record', { open: 1 });
  await run.lab.record(lane, lesson, key, 'verified');
  await run.at('Result recorded in the lane', { open: 1, says: 'check recorded' });
  await run.recur();
  await run.lab.mergeMain(lane, lesson);
  await run.at('Check built, no record', { incidents: sameMistakeLimit + 1, open: 1 });
  await refusedAsNoRecord(run.lab, key, lane);
  await run.at('Check built, no record', { incidents: sameMistakeLimit + 1, open: 1 });
});

test('Two landings', async () => {
  const run = await replay();
  await run.start();
  await run.files();
  await run.at('The landing files the issue');
  await run.landsQuietly();
  await run.at('The landing files the issue');
  await run.opens();
  await run.at('Check issue open', { open: 1 });
  await run.landsQuietly();
  await run.at('Check issue open', { open: 1 });
});

test('create refused', async () => {
  const run = await replay();
  await run.start();
  await run.files();
  await run.at('The landing files the issue');
  const output = await run.released(
    'refuse',
    /^land: warning: Plane refused the issue for a check of the lesson quote-the-path; no issue was written; the next landing on main tries again: .*refused\\u202eby the test/,
  );
  expect(output).not.toContain('can exist');
  await run.at('Recurs, check proposed');
});

describe('One mistake of a lesson', () => {
  const stepPattern = /^Step \d+: action ([a-z-]+);/;

  async function follows(text: string) {
    const expected = text.trim().split('\n');
    const lab = await openLessonLab();
    opened = lab;
    let made = 1;
    let mistake = 'mistake 1';
    let answered = 0;
    let sameAtOpening = 0;
    let closedAt: number | null = null;
    let tooEarly = false;
    let repeated = false;
    let missed = false;

    const issuesOfLesson = async () =>
      (await lab.issues()).filter((issue) => readCheckTitle(issue.title)?.lesson === lesson);
    const read = async () => {
      const issues = await issuesOfLesson();
      const { incidents: total, actions, followUp } = await lab.lesson('origin', lesson);
      const same = actions.filter((action) => action === mistake).length;
      return { issues, open: issues.find(({ state }) => state === 'open'), total, same, followUp };
    };
    type Read = Awaited<ReturnType<typeof read>>;
    const stageOf = ({ open, total, followUp }: Read) => {
      if (open) return 'Check issue open';
      if (followUp === 'verified') return 'Check on the trunk';
      if (followUp === 'not-needed') return 'Stays text, with the reason';
      return closedAt === total ? 'Closed as not planned' : 'No check issue open';
    };
    const openKey = async () => {
      const { open } = await read();
      if (!open) throw new Error('no check issue is open');
      return open.key;
    };
    const again = (check?: string) => {
      const seen = check === undefined ? mistake : `mistake ${++made}`;
      return lab.recur(lesson, { mistake: seen, check });
    };

    const acts: Record<string, () => Promise<unknown>> = {
      none: () => again(),
      'same-mistake-again': () => again(),
      'other-mistake': () => again(mistake),
      'review-named-none': () => lab.unlist(lesson),
      async 'landing-ended'() {
        const before = await read();
        await lands(lab, await small(lab));
        const { issues, open, same, followUp } = await read();
        if (issues.length > before.issues.length) {
          expect(issues.at(-1)?.title).toBe(checkTitle({ lesson, incidents: same }));
          tooEarly = same < sameMistakeLimit;
          repeated = answered > 0 && same <= answered;
          missed = false;
          sameAtOpening = same;
        } else if (!open) missed = followUp === 'proposed' && same >= sameMistakeLimit && same > answered;
      },
      async 'check-landed'() {
        const key = await openKey();
        const lane = await lab.lane(key);
        await change(lab, lane, checkFile);
        await lab.record(lane, lesson, key, 'verified');
        await lands(lab, key);
        mistake = `mistake ${++made}`;
        answered = 0;
      },
      async 'reason-landed'() {
        const key = await openKey();
        await lab.record(await lab.lane(key), lesson, key, 'not-needed');
        await lands(lab, key);
        answered = sameAtOpening;
      },
      async 'issue-closed-by-person'() {
        const now = await read();
        if (!now.open) return `refused: the flow is at “${stageOf(now)}”`;
        await closeByPerson(lab, now.open.key);
        answered = sameAtOpening;
        closedAt = now.total;
      },
    };

    const seen: string[] = [];
    for (const [step, line] of expected.entries()) {
      const action = stepPattern.exec(line)?.[1] ?? '';
      const act = acts[action];
      if (!act) throw new Error(`no act for the line: ${line}`);
      const result = (await act()) ?? 'not refused';
      const now = await read();
      const rules: [boolean, string][] = [
        [tooEarly, `three-same: the issue opened with ${sameAtOpening} such incident(s)`],
        [repeated, 'new-evidence: a second issue opened with no new incident of the mistake'],
        [missed, 'no-miss: a landing passed, and no issue opened'],
      ];
      const broken = rules.filter(([isBroken]) => isBroken).map(([, rule]) => rule);
      const facts = [
        `total = ${now.total}`,
        `same = ${now.same}`,
        `lesson-says = ${says[now.followUp]}`,
        `issue-open = ${now.open !== undefined}`,
        `opened = ${now.issues.length}`,
        `too-early = ${tooEarly}`,
        `repeated = ${repeated}`,
        `missed = ${missed}`,
      ].join(', ');
      seen.push(
        `Step ${step}: action ${action}; ${result}; stage: ${stageOf(now)}; facts: ${facts}; rules broken: ${broken.join(', ') || 'none'}`,
      );
    }
    expect(seen).toEqual(expected);
  }

  test('Third time', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action landing-ended; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Broad lesson', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action other-mistake; not refused; stage: No check issue open; facts: total = 2, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action other-mistake; not refused; stage: No check issue open; facts: total = 3, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: No check issue open; facts: total = 3, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Closed, other mistake', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action issue-closed-by-person; not refused; stage: Closed as not planned; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action other-mistake; not refused; stage: No check issue open; facts: total = 4, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 6: action landing-ended; not refused; stage: No check issue open; facts: total = 4, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Closed, same mistake', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action issue-closed-by-person; not refused; stage: Closed as not planned; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action same-mistake-again; not refused; stage: No check issue open; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 6: action landing-ended; not refused; stage: Check issue open; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = true, opened = 2, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Stays text', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action reason-landed; not refused; stage: Stays text, with the reason; facts: total = 3, same = 3, lesson-says = stays text, with the reason, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action other-mistake; not refused; stage: No check issue open; facts: total = 4, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 6: action landing-ended; not refused; stage: No check issue open; facts: total = 4, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Gap after a check', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action check-landed; not refused; stage: Check on the trunk; facts: total = 3, same = 0, lesson-says = check recorded, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action same-mistake-again; not refused; stage: No check issue open; facts: total = 4, same = 1, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 6: action landing-ended; not refused; stage: No check issue open; facts: total = 4, same = 1, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Gap three times', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action check-landed; not refused; stage: Check on the trunk; facts: total = 3, same = 0, lesson-says = check recorded, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action same-mistake-again; not refused; stage: No check issue open; facts: total = 4, same = 1, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 6: action same-mistake-again; not refused; stage: No check issue open; facts: total = 5, same = 2, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 7: action same-mistake-again; not refused; stage: No check issue open; facts: total = 6, same = 3, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 8: action landing-ended; not refused; stage: Check issue open; facts: total = 6, same = 3, lesson-says = check proposed, issue-open = true, opened = 2, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('No incident named', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action review-named-none; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action landing-ended; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = true; rules broken: no-miss: a landing passed, and no issue opened
Step 5: action same-mistake-again; not refused; stage: No check issue open; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = true; rules broken: no-miss: a landing passed, and no issue opened
Step 6: action landing-ended; not refused; stage: Check issue open; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('No issue to close', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action issue-closed-by-person; refused: the flow is at “No check issue open”; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Recurs while open', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action same-mistake-again; not refused; stage: Check issue open; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action issue-closed-by-person; not refused; stage: Closed as not planned; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = false, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 6: action landing-ended; not refused; stage: Check issue open; facts: total = 4, same = 4, lesson-says = check proposed, issue-open = true, opened = 2, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('Two landings in a row', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 5: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));

  test('lesson.filed OTHER_MISTAKE -> lesson.filed', () =>
    follows(`
Step 0: action none; not refused; stage: No check issue open; facts: total = 1, same = 1, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 1: action same-mistake-again; not refused; stage: No check issue open; facts: total = 2, same = 2, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 2: action same-mistake-again; not refused; stage: No check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = false, opened = 0, too-early = false, repeated = false, missed = false; rules broken: none
Step 3: action landing-ended; not refused; stage: Check issue open; facts: total = 3, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
Step 4: action other-mistake; not refused; stage: Check issue open; facts: total = 4, same = 3, lesson-says = check proposed, issue-open = true, opened = 1, too-early = false, repeated = false, missed = false; rules broken: none
`));
});

const lines = (output: string, start = 'land: warning:') => output.split('\n').filter((line) => line.startsWith(start));
const list = /^GET .*\/work-items\/$/;
const lastWrite = /^PATCH .*\/work-items\//;

async function pushMain(lab: LessonLab, change: (root: string) => void) {
  const { git, fixture, origin } = lab.lab;
  const clone = join(fixture, 'main');
  await git(fixture, 'clone', origin, clone);
  change(clone);
  await git(clone, 'add', '--all', '--force', '.');
  await git(clone, 'commit', '-m', 'test: change main');
  await git(clone, 'push', 'origin', 'HEAD:main');
}

async function localProject() {
  const lab = openLab();
  opened = lab;
  const { project, git } = lab;
  await lab.createProject('');
  writeFileSync(join(project, '.gitignore'), '**/.celetis/scratch/\n.claude/\n');
  for (let seen = 0; seen < sameMistakeLimit; seen++) addIncident(project, lesson);
  await git(project, 'add', '.');
  await git(project, 'commit', '-m', 'test: the lesson recurs');
  await git(project, 'push', 'origin', 'HEAD:main');
  return lab;
}

test('the daemon opens the issue with the local tracker', async () => {
  const lab = await localProject();
  const { project, git, celetis } = lab;
  const land = async (name: string) => {
    const key = await lab.createIssue(name);
    await celetis(project, 'issue', key, 'route', 'chore');
    const lane = await celetis(project, 'worktree', key);
    writeFileSync(join(lane, name), 'change\n');
    await git(lane, 'add', name);
    await git(lane, 'commit', '-m', 'test: add the change');
    return lab.exec(
      project,
      process.execPath,
      ...bunArgs(resolve(import.meta.dir, '../../engine/celetis'), ['--agent', 'claude', 'land', key, 'test: change']),
    );
  };
  await celetis(project, 'daemon', 'start');
  const first = await land('a.txt');
  expect(first.code, first.stderr).toBe(0);
  const issues = await celetis(project, 'issue', 'list');
  expect(issues).toContain(title(lesson));
  expect(loopLines(`${first.stdout}${first.stderr}`)).toEqual([
    expect.stringMatching(/^land: opened #\S+ for a check of the lesson quote-the-path: \S+$/),
  ]);

  const second = await land('b.txt');
  expect(second.code, second.stderr).toBe(0);
  expect(loopLines(`${second.stdout}${second.stderr}`)).toEqual([]);
  expect((await celetis(project, 'issue', 'list')).split(title(lesson))).toHaveLength(2);

  await celetis(project, 'daemon', 'stop');
  const down = await lab.down();
  expect(down.code, down.stdout + down.stderr).toBe(0);
});

test('the landing pr opens the issue on GitHub', async () => {
  const lab = await localProject();
  const { project, git, celetis, fixture, origin } = lab;
  const statePath = join(fixture, 'github.json');
  const github = () => JSON.parse(readFileSync(statePath, 'utf8')) as GitHubState;
  const row = (number: number, name: string, labels: string[]) => ({
    number,
    title: name,
    body: '# Intent: Change a file\n',
    state: 'open' as const,
    labels,
    timeline: [],
  });
  const state: GitHubState = {
    origin,
    madeUrlEnd: '\u{2028}',
    refuseCreate: 'refused\u{202E}by\nthe test',
    labels: ['Lesson-Check', 'needs-triage', 'type:chore'],
    items: [
      row(1, title('a'), ['Lesson-Check']),
      row(2, title('b'), ['Lesson-Check']),
      {
        ...row(3, 'A pull request', ['Lesson-Check']),
        pull: { head: 'other', base: 'main', mergedAt: null, commit: null },
      },
      row(4, 'Change a file', []),
      row(5, title('c'), []),
      row(6, 'Change another file', []),
    ],
  };
  writeFileSync(statePath, JSON.stringify(state));
  const fake = bunArgs(resolve(import.meta.dir, '../fake-gh.ts'), [fixture]);
  const words = [process.execPath, ...fake].map((word) => `'${word}'`).join(' ');
  writeFileSync(join(fixture, 'bin/gh'), `#!/bin/sh\nexec ${words} "$@"\n`);
  const config = join(project, '.celetis.yaml');
  const text = readFileSync(config, 'utf8').replace('tracker: local', 'tracker: github');
  writeFileSync(config, text.replace('landing: merge', 'landing: pr').replace('suite: suite.ts\n', ''));
  await git(project, 'commit', '-am', 'test: use GitHub');
  await git(project, 'push', 'origin', 'HEAD:main');
  const remote = 'https://github.com/lab/project.git';
  await git(project, 'config', `url.${origin}.insteadOf`, remote);
  await git(project, 'remote', 'set-url', 'origin', remote);

  const land = async (key: string) => {
    await celetis(project, 'issue', key, 'route', 'chore');
    const lane = await celetis(project, 'worktree', key);
    writeFileSync(join(lane, `${key}.txt`), 'change\n');
    await git(lane, 'add', '.');
    await git(lane, 'commit', '-m', 'test: add the change');
    const entry = resolve(import.meta.dir, '../../engine/celetis');
    const done = await lab.exec(
      project,
      process.execPath,
      ...bunArgs(entry, ['--agent', 'claude', 'land', key, 'test: change']),
    );
    return { code: done.code, output: `${done.stdout}${done.stderr}` };
  };
  const refused = await land('6');
  expect(refused.code, refused.output).toBe(0);
  expect(loopLines(refused.output)).toEqual([
    expect.stringMatching(
      /^land: warning: GitHub refused the issue for a check of the lesson quote-the-path; no issue was written; .*refused\\u202eby\\u000athe test/,
    ),
  ]);
  const open = github();
  delete open.refuseCreate;
  writeFileSync(statePath, JSON.stringify(open));

  const landed = await land('4');
  expect(landed.code, landed.output).toBe(0);
  const made = github().items.at(-1);
  expect(made).toMatchObject({ title: title(lesson), labels: ['needs-triage', 'Lesson-Check'] });
  expect(loopLines(landed.output)).toEqual([
    `land: opened #${made?.number} for a check of the lesson ${lesson}: https://github.com/lab/project/issues/${made?.number}\\u2028`,
  ]);
  expect(github().labels.filter((name) => name.toLowerCase() === checkLabel)).toEqual(['Lesson-Check']);
  const calls = readFileSync(join(fixture, 'gh.log'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => (JSON.parse(line) as { args: string[] }).args);
  const merged = calls.findIndex((args) => args.includes('PUT') && args.some((arg) => arg.endsWith('/merge')));
  expect(merged).toBeGreaterThan(-1);
  const labelPost = (args: string[]) => args.includes('POST') && args.includes('repos/{owner}/{repo}/labels');
  expect(calls.slice(merged).filter(labelPost)).toEqual([]);

  const now = github();
  now.items.find(({ number }) => number === 5)?.labels.push('Lesson-Check');
  writeFileSync(statePath, JSON.stringify(now));
  const before = await git(origin, 'rev-parse', 'main');
  const denied = await land('5');
  expect(denied.output).toContain('#5 has the label lesson-check, and no lesson at the tip of');
  expect(denied.code, denied.output).toBe(4);
  expect(await git(origin, 'rev-parse', 'main')).toBe(before);
});

test('a project with no lesson store gets no line and no call', async () => {
  const lab = await openWith();
  const key = await small(lab);
  const output = await lands(lab, key);
  const requests = lab.proxy.requests();
  const after = requests.slice(requests.findLastIndex((line) => lastWrite.test(line)) + 1);
  expect(after.filter((line) => list.test(line) || /\/labels\/$/.test(line))).toEqual([]);
  expect(loopLines(output)).toEqual([]);
});

for (const [name, add] of [
  ['INDEX.md', (path: string) => writeFileSync(path, 'x')],
  ['a symbolic link', (path: string) => symlinkSync('quote-the-path.md', path)],
] as const)
  test(`a file that is no lesson on main gives one warning: ${name}`, async () => {
    const lab = await openWith(lesson);
    const key = await small(lab);
    const close = lab.proxy.hold(lastWrite);
    const landing = await lab.startLand(key);
    await close.arrived;
    const path = `${lessonsPath}/${name === 'INDEX.md' ? name : 'link.md'}`;
    await pushMain(lab, (root) => add(join(root, path)));
    const before = creates(lab);
    close.release();
    const { code, output } = await landing.done;
    expect(code, output).toBe(0);
    expect(lines(output)).toEqual([
      expect.stringMatching(
        /^land: warning: no issue for the check of a lesson: .+; the next landing on main tries again$/,
      ),
    ]);
    expect(output).toContain(path);
    expect(creates(lab)).toBe(before);
  });

test('a failed read gives one warning', async () => {
  const lab = await openWith(lesson);
  const key = await small(lab);
  const close = lab.proxy.hold(lastWrite);
  const landing = await lab.startLand(key);
  await close.arrived;
  const before = creates(lab);
  lab.proxy.refuse(list);
  close.release();
  const { code, output } = await landing.done;
  expect(code, output).toBe(0);
  expect(lines(output)).toEqual([
    expect.stringMatching(
      /^land: warning: no issue for the check of a lesson: .*refused\\u202eby the test.*; the next landing on main tries again$/,
    ),
  ]);
  expect(creates(lab)).toBe(before);
});

test('a landing on another base runs no loop', async () => {
  const lab = await openWith(lesson);
  const { git, origin } = lab.lab;
  await git(origin, 'branch', 'release', 'main');
  const key = await small(lab, 'base:release');
  const before = creates(lab);
  const trunk = await main(lab);
  expect(loopLines(await lands(lab, key))).toEqual([]);
  expect(creates(lab)).toBe(before);
  expect(await main(lab)).toBe(trunk);
  expect(await git(origin, 'log', '-1', '--format=%s', 'release')).toBe(`test: the change (#${key})`);
});

test('a landing with a marked branch runs the loop once', async () => {
  const lab = await openWith(lesson);
  const { git, origin } = lab.lab;
  await git(origin, 'branch', 'release', 'main');
  const key = await small(lab, 'also:release');
  const before = creates(lab);
  expect(loopLines(await lands(lab, key))).toHaveLength(1);
  expect(creates(lab)).toBe(before + 1);
  expect(await git(origin, 'log', '-1', '--format=%s', 'release')).toBe('chore: merge main into release');
  expect(await git(origin, 'log', '--format=%s', 'release')).toContain(`test: the change (#${key})`);
});

test('a removal that stops after the loop ends with the cleanup line', async () => {
  const lab = await openWith(lesson);
  const { git } = lab.lab;
  const key = await lab.issue('Change a file', []);
  const lane = await lab.lane(key);
  await change(lab, lane);
  const list = lab.proxy.hold(create);
  const landing = await lab.startLand(key);
  await list.arrived;
  writeFileSync(join(lane, 'change.txt'), 'late\n');
  list.release();
  const { code, output } = await landing.done;
  expect(code, output).toBe(7);
  expect(output).toContain('land: cleanup: the change is on main, but the removal of ');
  expect(loopLines(output)).toHaveLength(1);

  await git(lane, 'checkout', 'change.txt');
  expect(loopLines(await lands(lab, key))).toEqual([]);
});

test('a dropped label is named', async () => {
  const lab = await openWith(lesson);
  const key = await small(lab);
  lab.proxy.rewrite(create, (answer) => {
    const { labels, ...item } = answer as { labels: string[] };
    return { ...item, labels: labels.slice(0, 1) };
  });
  const output = await lands(lab, key);
  const made = (await lab.issues()).at(-1);
  const url = `${lab.proxy.url}/lab/browse/ABC-${made?.key}`;
  expect(made?.title).toBe(title(lesson));
  expect(loopLines(output)).toEqual([
    `land: opened #${made?.key} for a check of the lesson ${lesson}: ${url}`,
    `land: warning: ${url} has no label lesson-check; add it, or the next landing on main can open a second issue`,
  ]);
  const common = await lab.lab.git(lab.project, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  expect([...((await readRefreshHints(common))?.values() ?? [])]).toContain(made?.key as IssueKey);
});
