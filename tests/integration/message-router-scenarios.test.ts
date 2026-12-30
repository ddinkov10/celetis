import { afterAll, beforeAll, expect, test } from 'bun:test';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { mailFile, toldFile } from '../../engine/lib/message-router/mail.ts';
import { routerMarker } from '../../engine/lib/message-router/note.ts';
import { routerSession } from '../../engine/lib/state/state.ts';
import { useGrammar } from '../../engine/lib/tracker/grammar.ts';
import { openLab } from '../lab.ts';

useGrammar('local');

const stages = {
  current: 'Works, and its picture is right',
  noteWaits: 'Ends its current action, and a note waits',
  told: 'Works, and knows what changed',
  asking: 'Waits for the person',
  refused: 'Landing refused: the lane lacks a landed change',
  ended: 'The session ended before its lane landed',
  landed: 'The lane landed',
};
const noFacts = {
  'old-picture': false,
  'lane-behind': false,
  notes: 0,
  'told-full': 0,
  'told-line': 0,
  'old-decisions': 0,
};
type Facts = typeof noFacts;
type Action =
  | 'seen-text-replaced'
  | 'used-file-changed'
  | 'other-part-changed'
  | 'action-ended'
  | 'next-act-decided'
  | 'person-asked'
  | 'person-answered'
  | 'change-taken-in'
  | 'landing-started'
  | 'daemon-stopped'
  | 'daemon-restarted'
  | 'session-ended'
  | 'next-session-started';
type Step = [action: Action, stage: string, facts?: Partial<Facts>];

const { current, noteWaits, told, asking, refused, ended, landed } = stages;
const behind = { 'lane-behind': true };
const oldPicture = { ...behind, 'old-picture': true };
const toldFull = { notes: 1, 'told-full': 1 };
const toldLine = { notes: 1, 'told-line': 1 };
const toldBoth = { ...toldFull, ...toldLine };

const shared = 'src/shared.ts';
const other = 'src/other.ts';
const half = 40;
const settled = 5_000;
const oldLine = (index: number) => `export const entry${index} = theFirstValueOfThisEntry(${index});`;
const newLine = (index: number) => `export const entry${index} = theSecondValueOfThisEntry(${index});`;
const { hooks } = JSON.parse(readFileSync(resolve(import.meta.dir, '../../plugins/celetis/hooks/hooks.json'), 'utf8'));

let lab: ReturnType<typeof openLab>;
let remote: string;
let daemonRuns = false;
let nextSeen = 1;
let nextUnseen = half + 1;

beforeAll(async () => {
  lab = openLab({ celetis: true });
  await lab.createProject('');
  mkdirSync(join(lab.project, 'src'));
  const lines = Array.from({ length: 2 * half }, (_, index) => `${oldLine(index + 1)}\n`).join('');
  for (const path of [shared, other]) writeFileSync(join(lab.project, path), lines);
  await lab.git(lab.project, 'add', 'src');
  await lab.git(lab.project, 'commit', '-m', 'feat: base');
  await lab.git(lab.project, 'push', 'origin', 'main');
  remote = await lab.clone('remote');
  await startDaemon();
}, 120_000);

afterAll(() => lab.close(), 120_000);
afterAll(() => useGrammar('github'));

async function startDaemon() {
  expect(await lab.celetis(lab.project, 'daemon', 'start')).toContain('daemon: started PID');
  daemonRuns = true;
}

async function stopDaemon() {
  await lab.celetis(lab.project, 'daemon', 'stop');
  daemonRuns = false;
}

function replaceLine(root: string, path: string, index: number) {
  const file = join(root, path);
  writeFileSync(file, readFileSync(file, 'utf8').replace(oldLine(index), newLine(index)));
}

async function createLane(title: string) {
  const key = await lab.createIssue(title);
  await lab.celetis(lab.project, 'issue', key, 'route', 'chore');
  return { key, root: await lab.celetis(lab.project, 'worktree', key) };
}

const land = (key: string) => lab.exec(lab.project, 'celetis', '--agent', 'claude', 'land', key, 'fix: a change');

async function landChange(path: string, index: number) {
  if (daemonRuns) {
    const { key, root } = await createLane('lane B');
    replaceLine(root, path, index);
    await lab.git(root, 'commit', '-am', 'fix: a change');
    const done = await land(key);
    expect(done.code, `${done.stdout}${done.stderr}`).toBe(0);
  } else {
    await lab.git(remote, 'pull', '--ff-only');
    replaceLine(remote, path, index);
    await lab.git(remote, 'commit', '-am', 'fix: a change (#9999999)');
    await lab.git(remote, 'push', 'origin', 'main');
    await lab.git(lab.project, 'fetch', 'origin');
  }
  return lab.git(lab.project, 'rev-parse', 'origin/main');
}

async function startSession(root: string, gitDir: string) {
  const session = crypto.randomUUID();
  const files = routerSession(gitDir, session);
  const record = join(lab.fixture, 'projects/lane', `${session}.jsonl`);
  const outputs: string[] = [];
  mkdirSync(dirname(record), { recursive: true });
  writeFileSync(record, `${JSON.stringify({ type: 'last-prompt', sessionId: session })}\n`);

  const row = (role: 'assistant' | 'user', content: unknown) =>
    appendFileSync(
      record,
      `${JSON.stringify({
        type: role,
        isSidechain: false,
        timestamp: new Date().toISOString(),
        cwd: root,
        sessionId: session,
        message: { role, content },
      })}\n`,
    );
  const call = (name: string, input: object) => {
    const id = `toolu_${crypto.randomUUID()}`;
    row('assistant', [{ type: 'tool_use', id, name, input, caller: { type: 'direct' } }]);
    return id;
  };
  const hook = async (event: 'PostToolBatch' | 'UserPromptSubmit') => {
    const file = join(lab.fixture, 'input.json');
    writeFileSync(
      file,
      JSON.stringify({ session_id: session, transcript_path: record, cwd: root, hook_event_name: event }),
    );
    const command = hooks[event][0].hooks[0].command;
    const run = ['sh', '-c', 'exec sh -c "$1" < "$2"', 'sh', command, file];
    const { code, stdout } = await lab.exec(root, 'env', `CLAUDE_CODE_SESSION_ID=${session}`, ...run);
    expect(code).toBe(0);
    if (stdout) outputs.push(JSON.parse(stdout).hookSpecificOutput.additionalContext);
  };

  row('user', 'Do the work of this lane.');
  return {
    files,
    outputs,
    call,
    prompt: async (text: string) => {
      row('user', text);
      await hook('UserPromptSubmit');
    },
    endAction: async (name: string, input: object, content: string) => {
      const id = call(name, input);
      row('user', [{ type: 'tool_result', tool_use_id: id, content, is_error: false }]);
      await hook('PostToolBatch');
    },
    mail: () => (existsSync(files.mail) ? mailFile.parse(JSON.parse(readFileSync(files.mail, 'utf8'))).entries : null),
    told: () => (existsSync(files.told) ? toldFile.parse(JSON.parse(readFileSync(files.told, 'utf8'))).told : []),
  };
}

async function startLane() {
  const { key, root } = await createLane('lane A');
  writeFileSync(join(root, `src/${key}.ts`), 'export const own = true;\n');
  await lab.git(root, 'add', 'src');
  await lab.git(root, 'commit', '-m', 'feat: own work');
  const gitDir = await lab.git(root, 'rev-parse', '--absolute-git-dir');
  let session = await startSession(root, gitDir);
  let turn: 'working' | 'asking' | 'ended' | 'refused' | 'landed' = 'working';
  let actionEnded = false;
  let oldDecisions = 0;
  const replaced: string[] = [];

  const seen = readFileSync(join(root, shared), 'utf8').split('\n').slice(0, half);
  await session.endAction(
    'Read',
    { file_path: join(root, shared), limit: half },
    seen.map((text, index) => `${index + 1}\t${text}`).join('\n'),
  );
  expect(existsSync(session.files.session)).toBe(true);

  const hasOldPicture = () => (session.mail() ?? []).some(({ places }) => places.length > 0);
  const laneHas = async (commit: string) =>
    (await lab.exec(root, 'git', 'merge-base', '--is-ancestor', commit, 'HEAD')).code === 0;
  const routed = async (commit: string) => {
    const end = Date.now() + 30_000;
    while (!session.told().includes(commit)) {
      if (Date.now() > end) throw new Error(`the daemon wrote no mail for ${commit}`);
      await Bun.sleep(100);
    }
  };
  const landLinked = async (index: number) => {
    const commit = await landChange(shared, index);
    if (daemonRuns) await routed(commit);
  };

  const acts: Record<Action, () => Promise<void>> = {
    'seen-text-replaced': async () => {
      const index = nextSeen++;
      await landLinked(index);
      replaced.push(`${shared}:${index}\n  was: ${oldLine(index)}\n  now: ${newLine(index)}\n`);
    },
    'used-file-changed': () => landLinked(nextUnseen++),
    'other-part-changed': async () => {
      await landChange(other, 1);
      await Bun.sleep(settled);
    },
    'action-ended': async () => {
      await session.endAction('Bash', { command: 'date' }, new Date().toISOString());
      actionEnded = true;
    },
    'next-act-decided': async () => {
      if (turn === 'asking') return Bun.sleep(settled);
      if (actionEnded && hasOldPicture()) oldDecisions++;
      session.call('Bash', { command: 'date' });
    },
    'person-asked': async () => {
      turn = 'asking';
    },
    'person-answered': async () => {
      await session.prompt('Yes, continue.');
      turn = 'working';
      actionEnded = true;
    },
    'change-taken-in': async () => {
      await lab.git(root, 'merge', 'origin/main');
      turn = 'working';
      await Bun.sleep(settled);
    },
    'landing-started': async () => {
      const { code, stdout, stderr } = await land(key);
      if (code === 0) {
        turn = 'landed';
        return;
      }
      expect({ code, stderr }).toEqual({ code: 4, stderr: expect.stringContaining('does not contain the head of') });
      await session.endAction('Bash', { command: `celetis land ${key}` }, `${stdout}${stderr}`);
      turn = 'refused';
      actionEnded = true;
    },
    'daemon-stopped': stopDaemon,
    'daemon-restarted': async () => {
      if (daemonRuns) await stopDaemon();
      await startDaemon();
      await routed(await lab.git(lab.project, 'rev-parse', 'origin/main'));
      await Bun.sleep(settled);
    },
    'session-ended': async () => {
      turn = 'ended';
    },
    'next-session-started': async () => {
      await lab.git(root, 'merge', 'origin/main');
      session = await startSession(root, gitDir);
      await session.prompt('Continue the work of this lane.');
      expect(existsSync(session.files.session)).toBe(true);
      turn = 'working';
      actionEnded = false;
      await Bun.sleep(settled);
    },
  };

  const stage = async () => {
    if (turn !== 'working') return stages[turn];
    if (session.mail()) return noteWaits;
    for (const commit of session.told()) if (!(await laneHas(commit))) return told;
    return current;
  };
  const facts = async (): Promise<Facts> => {
    const count = (pattern: RegExp) => session.outputs.flatMap((note) => note.match(pattern) ?? []).length;
    const gone = turn === 'landed';
    const fulls = count(/^#\w+ replaced text that you read \(/gm);
    const notes = session.outputs.map((note) => `${note}\n`).join('');
    expect(replaced.filter((place) => notes.includes(place))).toHaveLength(fulls);
    return {
      'old-picture': !gone && hasOldPicture(),
      'lane-behind': !gone && Number(await lab.git(root, 'rev-list', '--count', 'HEAD..origin/main')) > 0,
      notes: session.outputs.filter((note) => note.startsWith(routerMarker)).length,
      'told-full': fulls,
      'told-line': count(/^#\w+ (changed files that you use: |landed, and you read that issue)/gm),
      'old-decisions': oldDecisions,
    };
  };
  return {
    act: (action: Action) => acts[action](),
    state: async () => ({ stage: await stage(), facts: await facts() }),
  };
}

const scenarios: Record<string, Step[]> = {
  'Text it read is replaced': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['next-act-decided', told, { ...behind, ...toldFull }],
    ['change-taken-in', current, toldFull],
    ['landing-started', landed, toldFull],
  ],
  'Same file, other part': [
    ['used-file-changed', noteWaits, behind],
    ['action-ended', told, { ...behind, ...toldLine }],
    ['next-act-decided', told, { ...behind, ...toldLine }],
    ['next-act-decided', told, { ...behind, ...toldLine }],
    ['landing-started', refused, { ...behind, ...toldLine }],
    ['change-taken-in', current, toldLine],
  ],
  'No link': [
    ['other-part-changed', current, behind],
    ['action-ended', current, behind],
    ['next-act-decided', current, behind],
    ['landing-started', refused, behind],
    ['change-taken-in', current],
    ['landing-started', landed],
  ],
  'Takes it in later': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['next-act-decided', told, { ...behind, ...toldFull }],
    ['next-act-decided', told, { ...behind, ...toldFull }],
    ['change-taken-in', current, toldFull],
  ],
  'Two changes at once': [
    ['used-file-changed', noteWaits, behind],
    ['seen-text-replaced', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldBoth }],
    ['action-ended', told, { ...behind, ...toldBoth }],
    ['next-act-decided', told, { ...behind, ...toldBoth }],
  ],
  'Waits for the person': [
    ['person-asked', asking],
    ['seen-text-replaced', asking, oldPicture],
    ['next-act-decided', asking, oldPicture],
    ['person-answered', told, { ...behind, ...toldFull }],
    ['next-act-decided', told, { ...behind, ...toldFull }],
  ],
  'Daemon restarts': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['daemon-restarted', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['next-act-decided', told, { ...behind, ...toldFull }],
  ],
  'Daemon restarts, and the change landed while it was stopped': [
    ['daemon-stopped', current],
    ['seen-text-replaced', current, behind],
    ['daemon-restarted', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['next-act-decided', told, { ...behind, ...toldFull }],
  ],
  'Session ends first': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['session-ended', ended, { ...behind, 'old-picture': expect.any(Boolean) }],
    ['next-session-started', current],
    ['action-ended', current],
    ['next-act-decided', current],
  ],
  'Both land': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['landing-started', refused, { ...behind, ...toldFull }],
    ['change-taken-in', current, toldFull],
    ['landing-started', landed, toldFull],
  ],
  'session.working.noteWaits USED_FILE_CHANGED -> session.working.noteWaits': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['used-file-changed', noteWaits, oldPicture],
  ],
  'session.working.noteWaits PERSON_ASKED -> session.asking': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['person-asked', asking, oldPicture],
  ],
  'session.working.told SEEN_TEXT_REPLACED -> session.working.noteWaits': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['seen-text-replaced', noteWaits, { ...oldPicture, ...toldFull }],
  ],
  'session.working.told USED_FILE_CHANGED -> session.working.noteWaits': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['used-file-changed', noteWaits, { ...behind, ...toldFull }],
  ],
  'session.working.told PERSON_ASKED -> session.asking': [
    ['seen-text-replaced', noteWaits, oldPicture],
    ['action-ended', told, { ...behind, ...toldFull }],
    ['person-asked', asking, { ...behind, ...toldFull }],
  ],
  'session.asking USED_FILE_CHANGED -> session.asking': [
    ['person-asked', asking],
    ['used-file-changed', asking, behind],
  ],
  'session.asking PERSON_ANSWERED [noNews] -> session.working.current': [
    ['person-asked', asking],
    ['person-answered', current],
  ],
};

for (const [name, steps] of Object.entries(scenarios))
  test(name, async () => {
    const lane = await startLane();
    expect(await lane.state()).toEqual({ stage: current, facts: noFacts });
    for (const [index, [action, stage, facts]] of steps.entries()) {
      await lane.act(action);
      expect(await lane.state(), `step ${index + 1}, ${action}`).toEqual({ stage, facts: { ...noFacts, ...facts } });
    }
  }, 300_000);
