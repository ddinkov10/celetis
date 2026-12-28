import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { removeFixtures, setup } from '../fake-github.ts';

const celetisEntry = resolve(import.meta.dir, '../../engine/celetis');
const lane = 'refs/heads/chore/1-change';
const prototype = 'prototype/1-demo';
const subject = 'test: land #1';
const lacksWork = 'which this lane lacks';

afterEach(removeFixtures, 120_000);

const replay = {
  'The lane moves': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action other-computer-recorded; not refused; stage: Origin is ahead of computer A; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 4: action lane-entered; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 5: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 6: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
  ],
  'No network': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded-offline; not refused; stage: Recorded, and origin lacks the work; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action other-computer-recorded; refused: origin has no lane branch; stage: Recorded, and origin lacks the work; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 4: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 5: action other-computer-recorded; not refused; stage: Origin is ahead of computer A; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
  ],
  'Own rewrite': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action commit-rewritten; not refused; stage: Work that only computer A has; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 4: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 5: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
  ],
  'Landing without the other work': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action other-computer-recorded; not refused; stage: Origin is ahead of computer A; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 4: action work-committed; not refused; stage: Origin and computer A each have own work; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 5: action change-landed; refused: the flow is at “Origin and computer A each have own work”; stage: Origin and computer A each have own work; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 6: action work-merged; not refused; stage: Work that only computer A has; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
  ],
  'Both computers work': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 4: action other-computer-recorded; not refused; stage: Origin and computer A each have own work; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 5: action step-recorded; refused: the flow is at “Origin and computer A each have own work”; stage: Origin and computer A each have own work; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 6: action work-merged; not refused; stage: Work that only computer A has; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
  ],
  'The landing ends early': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 3: action landing-killed; not refused; stage: Landed; the prototype branch waits for the next landing; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 4: action other-issue-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 5: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
  ],
  'The prototype moves': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 3: action prototype-changed; not refused; stage: Landed; the prototype branch moved after the read; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = true; rules broken: none',
    'Step 4: action archive-pushed; not refused; stage: Landed; the prototype branch waits for the next landing; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = true, prototype = a branch, issue = closed, unread = true; rules broken: none',
    'Step 5: action other-issue-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 6: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
  ],
  'Archived twice': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 3: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
    'Step 4: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
  ],
  'Reopened issue': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 3: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
    'Step 4: action issue-reopened; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = open, unread = false; rules broken: none',
    'Step 5: action other-issue-landed; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = open, unread = false; rules broken: none',
    'Step 6: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = open, unread = false; rules broken: none',
  ],
  'more work after a failed push': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded-offline; not refused; stage: Recorded, and origin lacks the work; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
  ],
  'the other computer records after a failed push': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded; not refused; stage: Origin has each recorded step; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = origin, other-computer = true, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 4: action step-recorded-offline; not refused; stage: Recorded, and origin lacks the work; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 5: action other-computer-recorded; not refused; stage: Origin and computer A each have own work; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
  ],
  'a landing after a failed push': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action step-recorded-offline; not refused; stage: Recorded, and origin lacks the work; facts: recorded-work = computer A only, other-computer = false, warned = true, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 3: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
  ],
  'a reopened issue before the archive': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 3: action landing-killed; not refused; stage: Landed; the prototype branch waits for the next landing; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 4: action issue-reopened; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
  ],
  'a prototype branch comes back after the archive': [
    'Step 0: action none; not refused; stage: The lane has no work; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 1: action work-committed; not refused; stage: Work that only computer A has; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = open, unread = false; rules broken: none',
    'Step 2: action change-landed; not refused; stage: Landed; the landing has read the prototype branch; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
    'Step 3: action archive-pushed; not refused; stage: Landed; the prototype is in the archive; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = an archive ref, issue = closed, unread = false; rules broken: none',
    'Step 4: action prototype-changed; not refused; stage: Landed; the prototype branch waits for the next landing; facts: recorded-work = no computer yet, or landed, other-computer = false, warned = false, prototype = a branch, issue = closed, unread = false; rules broken: none',
  ],
} as const;

type Snapshot = { refs: Map<string, string>; store: string; out: string };
type Computer = 'A' | 'B';
type Meanwhile = 'none' | 'kill' | 'move' | 'twice';

const open = async () => {
  const fixture = await setup('ok', ['chore'], 'A change.', { issues: { 2: { labels: ['chore'] } } });
  const { project, git, exec, note, store, reopen } = fixture;
  const folder = join(project, '..');
  const origin = join(folder, 'origin.git');
  const other = await fixture.secondClone();
  writeFileSync(note, 'The step stopped.\n');
  const at = { A: project, B: other };
  const engine = (...args: string[]) => [process.execPath, ...bunArgs(celetisEntry, ['--agent', 'claude', ...args])];
  const celetis = (computer: Computer, ...args: string[]) => {
    const [command, ...rest] = engine(...args) as [string, ...string[]];
    return exec(at[computer], command, ...rest);
  };
  const lanes: Partial<Record<Computer, string>> = {};
  const recorded: Partial<Record<Computer, string>> = {};
  const pushedPrototypes: string[] = [];
  let warned = false;
  let atomicPush: { lease: string; tip: string | undefined } | undefined;
  let files = 0;
  let landings = 0;

  const warnedIn = (text: string) =>
    text.split('\n').some((each) => each.includes('warning:') && !each.includes('the parent of #'));
  const contains = async (tip: string | undefined, commit: string) =>
    tip !== undefined && (await exec(origin, 'git', 'merge-base', '--is-ancestor', commit, tip)).code === 0;
  const refsOf = (text: string) =>
    new Map(
      text
        .split('\n')
        .filter(Boolean)
        .map((each) => each.split(' ') as [string, string]),
    );
  const originRefs = async () => refsOf(await git('-C', origin, 'for-each-ref', '--format=%(refname) %(objectname)'));
  const headOf = async (computer: Computer) => {
    const path = lanes[computer];
    return path === undefined ? undefined : git('-C', path, 'rev-parse', 'HEAD');
  };

  const stageOf = async (refs: Snapshot['refs'], issue: string, moment: string) => {
    const tip = refs.get(lane);
    const branch = refs.get(`refs/heads/${prototype}`);
    const head = await headOf('A');
    const main = refs.get('refs/heads/main') as string;
    if (issue === 'closed') {
      if (branch === undefined) return 'Landed; the prototype is in the archive';
      if (moment === 'read') return 'Landed; the landing has read the prototype branch';
      if (moment === 'changed') return 'Landed; the prototype branch moved after the read';
      return 'Landed; the prototype branch waits for the next landing';
    }
    if (head === undefined || (tip === undefined && (await contains(main, head)))) return 'The lane has no work';
    if (tip === head) return 'Origin has each recorded step';
    if (await contains(tip, head)) return 'Origin is ahead of computer A';
    if (
      tip !== undefined &&
      tip !== recorded.A &&
      (await exec(project, 'git', 'merge-base', '--is-ancestor', tip, head)).code !== 0
    )
      return 'Origin and computer A each have own work';
    return head === recorded.A ? 'Recorded, and origin lacks the work' : 'Work that only computer A has';
  };

  const lines: string[] = [];
  const say = async (action: string, snapshot?: Snapshot, moment = 'end', refusal?: string) => {
    const refs = snapshot?.refs ?? (await originRefs());
    const issue = (JSON.parse(snapshot?.store ?? store()) as { state: string }).state;
    const tip = refs.get(lane);
    const main = refs.get('refs/heads/main') as string;
    const landed = (await git('-C', origin, 'log', '--format=%s', main))
      .split('\n')
      .some((each) => each.startsWith(subject));
    const has = async (commit: string | undefined) => commit === undefined || (await contains(tip, commit));
    const work =
      landed || (recorded.A === undefined && recorded.B === undefined)
        ? 'no computer yet, or landed'
        : !(await has(recorded.A))
          ? 'computer A only'
          : (await has(recorded.B))
            ? 'origin'
            : 'computer B only';
    const otherComputer = tip !== undefined && (await has(recorded.A)) && (await has(recorded.B));
    const branch = refs.get(`refs/heads/${prototype}`);
    const archived = [...refs].filter(([ref]) => ref.startsWith(`refs/celetis/${prototype}/`)).map(([, each]) => each);
    for (const commit of pushedPrototypes) {
      const holders = await Promise.all([branch, ...archived].map((each) => contains(each, commit)));
      expect(holders).toContain(true);
    }
    const last = pushedPrototypes.at(-1) as string;
    const kept =
      branch !== undefined
        ? 'a branch'
        : refs.get(`refs/celetis/${prototype}/${last}`) === last
          ? 'an archive ref'
          : 'lost';
    const unread = branch !== undefined && atomicPush !== undefined && atomicPush.tip !== atomicPush.lease;
    const shownWarned = snapshot ? warnedIn(snapshot.out) : warned;
    const stage = await stageOf(refs, issue, moment);
    lines.push(
      `Step ${lines.length}: action ${action}; ${refusal ? `refused: ${refusal}` : 'not refused'}; stage: ${stage}; facts: recorded-work = ${work}, other-computer = ${otherComputer}, warned = ${shownWarned}, prototype = ${kept}, issue = ${issue}, unread = ${unread}; rules broken: none`,
    );
  };

  const makePrototype = () => {
    const parent = pushedPrototypes.at(-1) ?? 'origin/main';
    const text = `demo ${pushedPrototypes.length}`;
    return git('-C', other, 'commit-tree', '-p', parent, '-m', text, 'origin/main^{tree}');
  };
  const pushPrototype = async () => {
    const commit = await makePrototype();
    await git('-C', other, 'push', '-q', 'origin', `${commit}:refs/heads/${prototype}`);
    pushedPrototypes.push(commit);
  };
  await pushPrototype();

  const enter = async (computer: Computer) => {
    const entered = await celetis(computer, 'worktree', '1');
    if (entered.code === 0) lanes[computer] = entered.stdout.trim();
    return entered;
  };
  const commit = async (computer: Computer, ...how: string[]) => {
    if (lanes[computer] === undefined) expect((await enter(computer)).code).toBe(0);
    const path = lanes[computer] as string;
    const name = `change-${files++}.txt`;
    writeFileSync(join(path, name), `${name}\n`);
    await git('-C', path, 'add', name);
    await git('-C', path, 'commit', ...(how.length ? how : ['-m', `test: add ${name}`]));
  };
  const record = async (computer: Computer) => {
    const head = await headOf(computer);
    const first = await celetis(computer, 'issue', '1', 'stopped', note);
    if (first.code !== 0) return first;
    recorded[computer] = head;
    const second = await celetis(computer, 'issue', '1', 'assisted', note);
    expect(second.code, second.stderr).toBe(0);
    return { ...second, stderr: first.stderr + second.stderr };
  };

  const land = async (n: '1' | '2', meanwhile: Meanwhile = 'none', moved = '') => {
    const run = join(folder, `landing-${landings++}`);
    mkdirSync(run);
    const out = join(run, 'out');
    const acts = {
      none: '',
      kill: 'kill -9 $PPID; exit 1',
      move: `git -C '${other}' push -q origin ${moved}:refs/heads/${prototype}; snap changed`,
      twice: 'git "$@"; snap first',
    };
    writeFileSync(
      join(run, 'git'),
      `#!/bin/sh
PATH="\${PATH#*:}"
export PATH
snap() {
  mkdir '${run}'/"$1"
  git -C '${origin}' for-each-ref --format='%(refname) %(objectname)' > '${run}'/"$1"/refs
  cp '${join(folder, 'gh/store.json')}' '${run}'/"$1"/store
  cp '${out}' '${run}'/"$1"/out
}
case " $* " in
  *" push "*" --atomic "*)
    printf '%s\\n' "$@" > '${run}/args'
    snap read
    ${acts[meanwhile]}
    ;;
esac
exec git "$@"
`,
      { mode: 0o755 },
    );
    const act = engine('land', n, n === '1' ? subject : 'test: land #2');
    const done = await exec(project, 'sh', '-c', 'PATH="$0:$PATH" exec "$@" >"$0/out" 2>&1', run, ...act);
    const text = readFileSync(out, 'utf8');
    warned = warnedIn(text);
    const snapshot = (name: string): Snapshot | undefined => {
      try {
        const read = (file: string) => readFileSync(join(run, name, file), 'utf8');
        return { refs: refsOf(read('refs')), store: read('store'), out: read('out') };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }
    };
    const read = snapshot('read');
    const lease = read && readFileSync(join(run, 'args'), 'utf8').match(/^--force-with-lease=.*:(\w+)$/m)?.[1];
    const pushes = async (action: string, name: 'read' | 'changed' | 'first') => {
      const seen = snapshot(name);
      expect(seen, text).toBeDefined();
      atomicPush = { lease: lease as string, tip: seen?.refs.get(`refs/heads/${prototype}`) };
      await say(action, seen, name);
    };
    return { code: done.code, text, pushes };
  };

  const landOne = async (meanwhile: Meanwhile = 'none', moved = '') => {
    const landing = await land('1', meanwhile, moved);
    if (meanwhile !== 'kill') expect(landing.code, landing.text).toBe(0);
    delete lanes.A;
    await landing.pushes('change-landed', 'read');
    return landing;
  };
  const landOther = async () => {
    const path = (await celetis('A', 'worktree', '2')).stdout.trim();
    writeFileSync(join(path, 'two.txt'), 'two\n');
    await git('-C', path, 'add', 'two.txt');
    await git('-C', path, 'commit', '-m', 'test: add two');
    const landing = await land('2');
    expect(landing.code, landing.text).toBe(0);
    return landing;
  };

  const act = {
    start: () => say('none'),
    workCommitted: async () => {
      await commit('A');
      await say('work-committed');
    },
    rewritten: async () => {
      await commit('A', '--amend', '--no-edit');
      await say('commit-rewritten');
    },
    stepRecorded: async () => {
      const done = await record('A');
      expect([0, 6], done.stderr).toContain(done.code);
      warned = warnedIn(done.stderr);
      const refused = done.code === 6;
      if (refused) expect(done.stderr).toContain(lacksWork);
      const stage = refused ? await stageOf(await originRefs(), 'open', 'end') : '';
      await say('step-recorded', undefined, 'end', refused ? `the flow is at “${stage}”` : undefined);
    },
    stepRecordedOffline: async () => {
      renameSync(origin, `${origin}.away`);
      const done = await record('A');
      renameSync(`${origin}.away`, origin);
      expect(done.code, done.stderr).toBe(0);
      warned = warnedIn(done.stderr);
      await say('step-recorded-offline');
    },
    otherRecords: async () => {
      expect((await enter('B')).code).toBe(0);
      await commit('B');
      const done = await record('B');
      expect(done.code, done.stderr).toBe(0);
      warned ||= warnedIn(done.stderr);
      await say('other-computer-recorded');
    },
    otherFindsNoLane: async () => {
      const entered = await enter('B');
      expect(entered.code, entered.stderr).toBe(0);
      expect(entered.stderr).not.toContain('continues from origin');
      expect(await headOf('B')).toBe((await originRefs()).get('refs/heads/main'));
      const refusal = (await originRefs()).has(lane) ? undefined : 'origin has no lane branch';
      await say('other-computer-recorded', undefined, 'end', refusal);
    },
    laneEntered: async () => {
      const entered = await enter('A');
      expect(entered.code, entered.stderr).toBe(0);
      await say('lane-entered');
    },
    workMerged: async () => {
      const entered = await celetis('A', 'worktree', '1');
      expect(entered.code, entered.stderr).toBe(3);
      const merge = entered.stderr.match(/run (git merge .*)$/m)?.[1] as string;
      const merged = await exec(lanes.A as string, 'sh', '-c', merge);
      expect(merged.code, merged.stderr).toBe(0);
      await say('work-merged');
    },
    issueReopened: async () => {
      reopen();
      await say('issue-reopened');
    },
    prototypeChanged: async () => {
      await pushPrototype();
      await say('prototype-changed');
    },
  };
  return {
    ...act,
    lines,
    land,
    landOne,
    landOther,
    say,
    makePrototype,
    pushedPrototypes,
    git,
    origin,
    store,
    headOf,
    originRefs,
  };
};

const walk = (name: keyof typeof replay, steps: (world: Awaited<ReturnType<typeof open>>) => Promise<void>) =>
  test(name, async () => {
    const world = await open();
    await world.start();
    await steps(world);
    expect(world.lines).toEqual([...replay[name]]);
  }, 240_000);

walk('The lane moves', async (w) => {
  await w.workCommitted();
  await w.stepRecorded();
  const tip = await w.headOf('A');
  await w.otherRecords();
  expect(await w.git('-C', w.origin, 'rev-parse', `${lane}^`)).toBe(tip as string);
  await w.laneEntered();
  expect(await w.headOf('A')).toBe((await w.originRefs()).get(lane));
  const landing = await w.landOne();
  await w.say('archive-pushed');
  expect(landing.text).toContain(`origin/${prototype} is now `);
});

walk('No network', async (w) => {
  await w.workCommitted();
  await w.stepRecordedOffline();
  await w.otherFindsNoLane();
  await w.stepRecorded();
  await w.otherRecords();
});

walk('Own rewrite', async (w) => {
  await w.workCommitted();
  await w.stepRecorded();
  const old = (await w.headOf('A')) as string;
  await w.rewritten();
  await w.stepRecorded();
  expect((await w.originRefs()).get(lane)).toBe(await w.headOf('A'));
  expect((await w.originRefs()).get(lane)).not.toBe(old);
  await w.landOne();
});

walk('Landing without the other work', async (w) => {
  await w.workCommitted();
  await w.stepRecorded();
  await w.otherRecords();
  await w.workCommitted();
  const main = (await w.originRefs()).get('refs/heads/main');
  const store = w.store();
  const refused = await w.land('1');
  expect(refused.code, refused.text).toBe(6);
  expect(refused.text).toContain(lacksWork);
  expect((await w.originRefs()).get('refs/heads/main')).toBe(main);
  expect(w.store()).toBe(store);
  await w.say('change-landed', undefined, 'end', 'the flow is at “Origin and computer A each have own work”');
  await w.workMerged();
});

walk('Both computers work', async (w) => {
  await w.workCommitted();
  await w.stepRecorded();
  await w.workCommitted();
  await w.otherRecords();
  const store = w.store();
  const tip = (await w.originRefs()).get(lane);
  await w.stepRecorded();
  expect(w.store()).toBe(store);
  expect((await w.originRefs()).get(lane)).toBe(tip);
  await w.workMerged();
});

walk('The landing ends early', async (w) => {
  await w.workCommitted();
  const landing = await w.landOne('kill');
  expect(landing.code, landing.text).not.toBe(0);
  await w.say('landing-killed');
  const next = await w.landOther();
  await next.pushes('other-issue-landed', 'read');
  await w.say('archive-pushed');
});

walk('The prototype moves', async (w) => {
  await w.workCommitted();
  const moved = await w.makePrototype();
  const landing = await w.landOne('move', moved);
  w.pushedPrototypes.push(moved);
  await landing.pushes('prototype-changed', 'changed');
  await w.say('archive-pushed');
  const next = await w.landOther();
  await next.pushes('other-issue-landed', 'read');
  await w.say('archive-pushed');
});

walk('Archived twice', async (w) => {
  await w.workCommitted();
  const landing = await w.landOne('twice');
  await landing.pushes('archive-pushed', 'first');
  await w.say('archive-pushed');
});

walk('Reopened issue', async (w) => {
  await w.workCommitted();
  await w.landOne();
  await w.say('archive-pushed');
  await w.issueReopened();
  await w.landOther();
  await w.say('other-issue-landed');
  await w.workCommitted();
});

walk('more work after a failed push', async (w) => {
  await w.workCommitted();
  await w.stepRecordedOffline();
  await w.workCommitted();
});

walk('the other computer records after a failed push', async (w) => {
  await w.workCommitted();
  await w.stepRecorded();
  await w.workCommitted();
  await w.stepRecordedOffline();
  await w.otherRecords();
});

walk('a landing after a failed push', async (w) => {
  await w.workCommitted();
  await w.stepRecordedOffline();
  await w.landOne();
});

walk('a reopened issue before the archive', async (w) => {
  await w.workCommitted();
  await w.landOne('kill');
  await w.say('landing-killed');
  await w.issueReopened();
});

walk('a prototype branch comes back after the archive', async (w) => {
  await w.workCommitted();
  await w.landOne();
  await w.say('archive-pushed');
  await w.prototypeChanged();
});
