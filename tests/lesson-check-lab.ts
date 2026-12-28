import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { configSchema } from '../engine/lib/config/core.ts';
import {
  captureChanges,
  type Lesson,
  lessonFile,
  lessonsPath,
  parseLesson,
  pendingPath,
  type ReviewRequest,
  reviewChanges,
  serializeLesson,
} from '../engine/lib/lesson/record.ts';
import { bunArgs } from '../engine/lib/process/process.ts';
import { openLab } from './lab.ts';

export type Hold = { arrived: Promise<void>; release(end?: 'forward' | 'lose' | 'refuse'): void };
export type Ended = { code: number | null; output: string };
export type PlaneProxy = {
  url: string;
  hold(match: RegExp): Hold;
  refuse(match: RegExp): void;
  rewrite(match: RegExp, change: (answer: unknown) => unknown): void;
  requests(): string[];
};
type State = 'open' | 'closed';
type Recurrence = { mistake?: string; check?: string };
export type LessonLab = {
  lab: ReturnType<typeof openLab>;
  proxy: PlaneProxy;
  project: string;
  recur(name: string, recurrence?: Recurrence): Promise<void>;
  unlist(name: string): Promise<void>;
  retire(name: string): Promise<void>;
  issue(title: string, labels?: string[]): Promise<string>;
  label(key: string, name: string): Promise<void>;
  lane(key: string): Promise<string>;
  record(lane: string, name: string, key: string, state: 'verified' | 'not-needed'): Promise<void>;
  mergeMain(lane: string, name: string): Promise<void>;
  land(key: string): Promise<Ended>;
  startLand(key: string): Promise<{ done: Promise<Ended>; stop(): void }>;
  issues(): Promise<
    { key: string; title: string; state: State; labels: string[]; html: string; blockedBy: string[] }[]
  >;
  lesson(
    where: string,
    name: string,
  ): Promise<{ incidents: number; actions: string[]; followUp: string; reference: string | null }>;
  close(): Promise<void>;
};
type FakeState = {
  items: {
    id: string;
    sequence_id: number;
    name: string;
    state: string;
    labels: string[];
    project: string;
    description_html: string;
  }[];
  states: { id: string; group: string }[];
  labels: { id: string; name: string; project: string }[];
  relations: Record<string, { blocked_by?: string[] }>;
};
type Answer = (forward: () => Promise<Response>) => Promise<Response>;

const ends: Record<'forward' | 'lose' | 'refuse', Answer> = {
  forward: (forward) => forward(),
  lose: async (forward) => {
    await forward();
    return new Response('lost', { status: 502 });
  },
  refuse: async () => Response.json({ error: 'refused\u{202E}by the test' }, { status: 422 }),
};

const checkout = resolve(import.meta.dir, '..');
const key = 'fake-key';
const planeProject = '00000000-0000-4000-8000-000000000001';
const date = '2026-01-01';
const source = 'the fixture of the test';
const pathOf = (name: string) => `${lessonsPath}/${name}.md`;

function planeProxy() {
  let upstream = '';
  const seen: string[] = [];
  const rules: { match: RegExp; answer: Answer }[] = [];
  const next = (match: RegExp, answer: Answer) => void rules.push({ match, answer });
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    idleTimeout: 0,
    async fetch(request) {
      const { pathname, search } = new URL(request.url);
      const line = `${request.method} ${pathname}`;
      const body = await request.arrayBuffer();
      seen.push(line);
      const forward = async () => {
        const { method, headers } = request;
        const answer = await fetch(`${upstream}${pathname}${search}`, {
          method,
          headers,
          body: body.byteLength ? body : undefined,
        });
        return new Response(await answer.arrayBuffer(), { status: answer.status, headers: answer.headers });
      };
      const at = rules.findIndex((rule) => rule.match.test(line));
      return at < 0 ? forward() : (rules.splice(at, 1)[0] as (typeof rules)[number]).answer(forward);
    },
  });
  const proxy: PlaneProxy = {
    url: `http://127.0.0.1:${server.port}`,
    hold(match) {
      const arrived = Promise.withResolvers<void>();
      const released = Promise.withResolvers<keyof typeof ends>();
      next(match, async (forward) => {
        arrived.resolve();
        return ends[await released.promise](forward);
      });
      return { arrived: arrived.promise, release: (end = 'forward') => released.resolve(end) };
    },
    refuse: (match) => next(match, ends.refuse),
    rewrite: (match, change) =>
      next(match, async (forward) => {
        const answer = await forward();
        return Response.json(change(await answer.json()), { status: answer.status });
      }),
    requests: () => [...seen],
  };
  return {
    proxy,
    connect: (url: string) => {
      upstream = url;
    },
    stop: () => server.stop(true),
  };
}

function readStore(root: string): Map<string, string> {
  const folder = join(root, lessonsPath);
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.md')) : [];
  return new Map(names.map((name) => [`${lessonsPath}/${name}`, readFileSync(join(folder, name), 'utf8')]));
}

function writeStore(root: string, files: ReadonlyMap<string, string>): void {
  mkdirSync(join(root, lessonsPath), { recursive: true });
  for (const [path, text] of files) if (lessonFile(path) === 'live') writeFileSync(join(root, path), text);
}

function reviewed(
  files: ReadonlyMap<string, string>,
  decision: ReviewRequest['decision'],
  lesson: Lesson,
  followUp: ReviewRequest['followUp'],
  candidates: string[] = [],
) {
  return reviewChanges(files, {
    schema: 1,
    id: randomUUID(),
    date,
    source,
    followUp,
    decision,
    candidates,
    lessons: [{ name: lesson.name, document: serializeLesson(lesson) }],
    reason: 'the test needs this state',
  });
}

function current(files: ReadonlyMap<string, string>, name: string): Lesson {
  const text = files.get(pathOf(name));
  if (text === undefined) throw new Error(`no lesson ${name}`);
  return parseLesson(text, pathOf(name));
}

function withIncident(
  files: ReadonlyMap<string, string>,
  name: string,
  { mistake = 'the action', check = mistake }: Recurrence = {},
): Map<string, string> {
  const candidate = randomUUID();
  const evidence = { kind: 'tool-output' as const, excerpt: 'the test saw the mistake' };
  const captured = captureChanges(files, {
    schema: 1,
    candidate,
    expected: null,
    name,
    description: `the rule of ${name}`,
    tags: ['test'],
    date,
    source,
    incidents: [
      {
        id: randomUUID(),
        date,
        action: mistake,
        expected: 'the expected result',
        observed: 'the observed result',
        source: evidence,
        inference: 'the inference',
        diagnosis: ['unknown'],
      },
    ],
    body: `# ${name}\n\n## What happened\n\nA mistake — again.\n\n## Root cause\n\nA cause.\n\n## Fix\n\nA fix.\n\n## Rule\n\nA rule.\n`,
  });
  const path = `${pendingPath}/${candidate}.md`;
  const proposal = parseLesson(captured?.get(path) as string, path);
  const live = files.has(pathOf(name)) ? current(files, name) : null;
  const incidents = [...proposal.incidents, ...(live?.incidents ?? [])];
  const { schema, description, tags, body } = proposal;
  return reviewed(
    captured as Map<string, string>,
    live ? 'merge' : 'approve',
    {
      schema,
      name,
      description,
      tags,
      date,
      source,
      incidents,
      recurrences: incidents.length - 1,
      reviews: live?.reviews ?? [],
      body,
      status: 'active',
    },
    {
      state: 'proposed',
      detail: `a check that enforces ${name}`,
      incidents: incidents.filter(({ action }) => action === check).map(({ id }) => id),
    },
    [candidate],
  );
}

export function addIncident(root: string, name: string): void {
  writeStore(root, withIncident(readStore(root), name));
}

export async function openLessonLab({ folder = '' }: { folder?: string } = {}): Promise<LessonLab> {
  const lab = openLab({ herdr: false, env: { PLANE_API_KEY: key } });
  const { fixture, origin, git } = lab;
  const plane = planeProxy();
  const close = async () => {
    plane.stop();
    await lab.close();
  };
  try {
    return await prepared();
  } catch (error) {
    await close();
    throw error;
  }

  async function prepared(): Promise<LessonLab> {
    const { proxy } = plane;
    const author = join(fixture, 'author');
    const project = join(lab.project, folder);
    const log = join(fixture, 'plane.log');
    const fake = bunArgs(join(checkout, 'scripts/fake-plane.ts'), [join(fixture, 'plane.json')]);

    await lab.inLab(fixture, 'sh', '-c', 'log=$1; shift; "$@" >"$log" 2>&1 &', 'sh', log, process.execPath, ...fake);
    let url: string | undefined;
    for (let tries = 0; url === undefined; tries++) {
      if (tries === 100) throw new Error(`the fake Plane did not start: ${readFileSync(log, 'utf8')}`);
      await Bun.sleep(50);
      url = existsSync(log) ? /^fake-plane: (\S+)$/m.exec(readFileSync(log, 'utf8'))?.[1] : undefined;
    }
    plane.connect(url);
    const upstream = url;

    const call = async (method: string, path: string, body?: unknown) => {
      const answer = await fetch(`${upstream}${path}`, {
        method,
        headers: { 'x-api-key': key, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${await answer.text()}`);
      return (await answer.json()) as unknown;
    };
    const fakeState = async () => {
      const state = (await call('GET', '/__fake/state')) as FakeState;
      const own = <T extends { project: string }>(rows: T[]) => rows.filter((row) => row.project === planeProject);
      return { ...state, items: own(state.items), labels: own(state.labels) };
    };

    const label = async (key: string, name: string) => {
      const { items, labels } = await fakeState();
      const item = items.find((row) => String(row.sequence_id) === key) as FakeState['items'][number];
      const path = `/api/v1/workspaces/lab/projects/${planeProject}`;
      const { id } =
        labels.find((row) => row.name === name) ??
        ((await call('POST', `${path}/labels/`, { name })) as { id: string });
      await call('PATCH', `${path}/work-items/${item.id}/`, { labels: [...item.labels, id] });
    };

    const startLand = (key: string) =>
      lab.start(
        project,
        process.execPath,
        ...bunArgs(join(checkout, 'engine/celetis'), ['--agent', 'claude', 'land', key, 'test: the change']),
      );

    await git(fixture, 'init', '--bare', '-b', 'main', origin);
    await git(fixture, 'clone', origin, lab.project);
    mkdirSync(project, { recursive: true });
    writeFileSync(
      join(project, '.celetis.yaml'),
      [
        'agents: {order: [claude]}',
        `schema: ${configSchema}`,
        'tracker: plane',
        `plane: {url: '${proxy.url}', workspace: lab, project: ABC}`,
        'landing: merge',
        'suite: suite.ts',
        '',
      ].join('\n'),
    );
    writeFileSync(join(project, 'suite.ts'), '');
    writeFileSync(join(lab.project, '.gitignore'), '**/.celetis/scratch/\n.claude/\n');
    await git(lab.project, 'add', '.');
    await git(lab.project, 'commit', '-m', 'base');
    await git(lab.project, 'push', 'origin', 'HEAD:main');
    await git(lab.project, 'remote', 'set-head', 'origin', 'main');
    await git(fixture, 'clone', origin, author);

    const changeMain = async (subject: string, change: (files: Map<string, string>) => ReadonlyMap<string, string>) => {
      const root = join(author, folder);
      await git(author, 'pull', '--ff-only', 'origin', 'main');
      writeStore(root, change(readStore(root)));
      await git(author, 'add', '.');
      await git(author, 'commit', '-m', subject);
      await git(author, 'push', 'origin', 'HEAD:main');
    };

    return {
      lab,
      proxy,
      project,
      close,
      recur: (name, recurrence) => changeMain(`test: ${name} recurs`, (files) => withIncident(files, name, recurrence)),
      unlist: (name) =>
        changeMain(`test: ${name} names no incident`, (files) =>
          reviewed(files, 'edit', current(files, name), {
            state: 'proposed',
            detail: `a check that enforces ${name}`,
          }),
        ),
      retire: (name) =>
        changeMain(`test: retire ${name}`, (files) => {
          const old = { ...current(files, name), status: 'superseded' as const, reason: 'the rule has no use' };
          return reviewed(files, 'retire', old as Lesson, { state: 'not-needed', detail: 'the lesson is retired' });
        }),
      async issue(title, labels = []) {
        const intent = join(fixture, 'intent.md');
        writeFileSync(intent, `# Intent: ${title.replace(/^Intent: /, '')}\n`);
        await lab.celetis(project, 'issue', 'create', intent);
        const key = String((await fakeState()).items.at(-1)?.sequence_id);
        for (const name of labels) await label(key, name);
        return key;
      },
      label,
      async lane(key) {
        await lab.celetis(project, 'issue', key, 'route', 'chore');
        return lab.celetis(project, 'worktree', key);
      },
      async record(lane, name, key, state) {
        const files = readStore(lane);
        const followUp = {
          state,
          detail: `the result for ${name}`,
          reference: `#${key}`,
          ...(state === 'verified' ? { evidence: 'the check refuses the mistake' } : {}),
        };
        writeStore(lane, reviewed(files, 'edit', current(files, name), followUp));
        await git(lane, 'add', lessonsPath);
        await git(lane, 'commit', '-m', `test: record the result of #${key}`);
      },
      async mergeMain(lane, name) {
        const ours = current(readStore(lane), name);
        await git(lane, 'fetch', 'origin', 'main');
        const merge = await lab.exec(lane, 'git', 'merge', '--no-edit', 'origin/main');
        if (merge.code === 0) return;
        await git(lane, 'checkout', '--theirs', '--', lessonsPath);
        const theirs = current(readStore(lane), name);
        const added = ours.reviews.filter((review) => !theirs.reviews.some(({ id }) => id === review.id));
        const shared = theirs.reviews.filter((review) => ours.reviews.some(({ id }) => id === review.id));
        const reviews = [...shared, ...added, ...theirs.reviews.slice(shared.length)];
        writeStore(lane, new Map([[pathOf(name), serializeLesson({ ...theirs, reviews })]]));
        await git(lane, 'add', lessonsPath);
        await git(lane, 'commit', '--no-edit');
      },
      land: async (key) => (await startLand(key)).done,
      startLand,
      async issues() {
        const state = await fakeState();
        return state.items.map((item) => ({
          key: String(item.sequence_id),
          title: item.name,
          state: ['completed', 'cancelled'].includes(state.states.find((row) => row.id === item.state)?.group ?? '')
            ? 'closed'
            : 'open',
          labels: item.labels.map((id) => state.labels.find((row) => row.id === id)?.name ?? id),
          html: item.description_html,
          blockedBy: (state.relations[item.id]?.blocked_by ?? []).map((id) =>
            String(state.items.find((row) => row.id === id)?.sequence_id),
          ),
        }));
      },
      async lesson(where, name) {
        const text =
          where === 'origin'
            ? await git(origin, 'show', `main:${join(folder, pathOf(name))}`)
            : readFileSync(join(where, pathOf(name)), 'utf8');
        const { incidents, reviews } = parseLesson(`${text.trimEnd()}\n`, pathOf(name));
        const followUp = reviews.at(-1)?.followUp;
        return {
          incidents: incidents.length,
          actions: incidents.map(({ action }) => action),
          followUp: followUp?.state ?? '',
          reference: followUp?.reference ?? null,
        };
      },
    };
  }
}
