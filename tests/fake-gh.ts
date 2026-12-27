import { appendFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Entry = { event: string; [field: string]: unknown };
type Item = {
  number: number;
  title: string;
  body: string;
  state: 'open' | 'closed';
  labels: string[];
  timeline: Entry[];
  pull?: { head: string; base: string; mergedAt: string | null; commit: string | null };
};
export type GitHubState = {
  origin: string;
  labels: string[];
  items: Item[];
  madeUrlEnd?: string;
  refuseCreate?: string;
};

const [folder = '', ...args] = process.argv.slice(2);
const path = join(folder, 'github.json');
const state = JSON.parse(readFileSync(path, 'utf8')) as GitHubState;
const url = 'https://github.com/lab/project';
const api = 'https://api.github.com/repos/lab/project';
const at = '2026-01-01T00:00:00Z';
const user = { login: 'owner' };

function save() {
  const next = `${path}.${process.pid}`;
  writeFileSync(next, JSON.stringify(state, null, 2));
  renameSync(next, path);
}

function reply(value: unknown): never {
  process.stdout.write(JSON.stringify(value));
  process.exit(0);
}

function fail(text: string): never {
  process.stderr.write(`gh: ${text}\n`);
  process.exit(1);
}

function git(...command: string[]): string {
  const done = Bun.spawnSync(['git', ...command], { cwd: state.origin });
  if (!done.success) fail(`git ${command.join(' ')}: ${done.stderr.toString()}`);
  return done.stdout.toString().trim();
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function issueRow(item: Item) {
  const link = `${url}/${item.pull ? 'pull' : 'issues'}/${item.number}`;
  return {
    id: 1000 + item.number,
    number: item.number,
    title: item.title,
    html_url: link,
    url: `${api}/issues/${item.number}`,
    state: item.state,
    labels: item.labels.map((name) => ({ name })),
    body: item.body,
    comments: item.timeline.filter(({ event }) => event === 'commented').length,
    created_at: at,
    updated_at: at,
    closed_at: item.state === 'closed' ? at : null,
    author_association: 'OWNER',
    user,
    ...(item.pull ? { pull_request: { url: `${api}/pulls/${item.number}` } } : {}),
  };
}

function pullRow(item: Item) {
  const { head, base, mergedAt, commit } = item.pull as NonNullable<Item['pull']>;
  const sha = (branch: string) => {
    const done = Bun.spawnSync(['git', 'rev-parse', '--verify', `refs/heads/${branch}`], { cwd: state.origin });
    return done.success ? done.stdout.toString().trim() : '0'.repeat(40);
  };
  return {
    number: item.number,
    html_url: `${url}/pull/${item.number}`,
    head: { ref: head, sha: sha(head) },
    base: { ref: base, sha: sha(base) },
    state: item.state,
    merged_at: mergedAt,
    draft: false,
    requested_reviewers: [],
    requested_teams: [],
    body: item.body,
    merge_commit_sha: commit,
  };
}

function add(fields: { title: string; body: string; labels?: string[] }): Item {
  const labels = (fields.labels ?? []).map((name) => state.labels.find((known) => same(known, name)) ?? name);
  const item: Item = { number: state.items.length + 1, state: 'open', timeline: [], ...fields, labels };
  state.items.push(item);
  return item;
}

function item(n: string | undefined): Item {
  return state.items.find(({ number }) => String(number) === n) ?? fail('Not Found (HTTP 404)');
}

function merge(target: Item) {
  const pull = target.pull as NonNullable<Item['pull']>;
  const tree = git('merge-tree', '--write-tree', pull.base, pull.head);
  const commit = git('commit-tree', tree, '-p', pull.base, '-m', `${target.title} (#${target.number})`);
  git('update-ref', `refs/heads/${pull.base}`, commit);
  target.state = 'closed';
  target.pull = { ...pull, mergedAt: at, commit };
  for (const [, n] of target.body.matchAll(/(?:close|fixe|resolve)s? #(\d+)/gi)) item(n).state = 'closed';
  return { sha: commit };
}

function read(endpoint: string, query: URLSearchParams): unknown {
  const [kind, n, part] = endpoint.split('/');
  if (endpoint === '')
    return { id: 1, full_name: 'lab/project', html_url: url, default_branch: 'main', allow_merge_commit: true };
  if (endpoint === 'labels') return state.labels.map((name) => ({ name }));
  if (endpoint === 'issues') {
    const wanted = query.get('labels');
    const inState = ({ state }: Item) => query.get('state') === 'all' || query.get('state') === state;
    const labelled = ({ labels }: Item) => wanted === null || labels.some((name) => same(name, wanted));
    return state.items.filter((each) => inState(each) && labelled(each)).map(issueRow);
  }
  if (endpoint === 'pulls') {
    const head = query.get('head')?.replace('{owner}:', '');
    const wanted = (each: Item) => each.state === query.get('state') && (!head || each.pull?.head === head);
    return state.items.filter((each) => each.pull && wanted(each)).map(pullRow);
  }
  if (kind === 'pulls') return pullRow(item(n));
  if (kind === 'issues' && part === undefined) return issueRow(item(n));
  if (kind === 'issues' && part === 'timeline') return item(n).timeline;
  if (kind === 'issues' && (part === 'sub_issues' || part === 'dependencies')) return [];
  if (kind === 'commits' && part === 'check-runs')
    return {
      check_runs: [
        { name: 'ci', status: 'completed', conclusion: 'success', app: null, check_suite: null, details_url: null },
      ],
    };
  if (kind === 'commits' && part === 'status') return { statuses: [] };
  if (kind === 'actions') return { workflow_runs: [] };
  return fail('Not Found (HTTP 404)');
}

function change(method: string, endpoint: string, input: Record<string, unknown>): unknown {
  const [kind, n, part, name] = endpoint.split('/');
  if (method === 'POST' && endpoint === 'labels') {
    state.labels.push(String(input.name));
    return { name: input.name };
  }
  if (method === 'POST' && endpoint === 'issues') {
    if (state.refuseCreate) fail(`${state.refuseCreate} (HTTP 422)`);
    const row = issueRow(add(input as Parameters<typeof add>[0]));
    return { ...row, html_url: `${row.html_url}${state.madeUrlEnd ?? ''}` };
  }
  if (method === 'POST' && endpoint === 'pulls') {
    const { title, body, head, base } = input as Record<string, string>;
    const made = add({ title: title ?? '', body: body ?? '' });
    made.pull = { head: head ?? '', base: base ?? '', mergedAt: null, commit: null };
    return pullRow(made);
  }
  const target = item(n);
  if (method === 'PUT' && kind === 'pulls' && part === 'merge') return merge(target);
  if (method === 'PATCH') return Object.assign(target, input);
  if (method === 'POST' && part === 'comments') {
    const id = Date.now();
    target.timeline.push({
      event: 'commented',
      id,
      created_at: at,
      user,
      body: input.body,
      author_association: 'OWNER',
    });
    return { html_url: `${url}/issues/${n}#issuecomment-${id}` };
  }
  if (method === 'POST' && part === 'labels') {
    for (const label of input.labels as string[]) {
      if (target.labels.some((known) => same(known, label))) continue;
      target.labels.push(state.labels.find((known) => same(known, label)) ?? label);
      target.timeline.push({ event: 'labeled', label: { name: label }, created_at: at });
    }
    return target.labels;
  }
  if (method === 'DELETE' && part === 'labels') {
    const removed = decodeURIComponent(name ?? '');
    target.labels = target.labels.filter((label) => !same(label, removed));
    target.timeline.push({ event: 'unlabeled', label: { name: removed }, created_at: at });
    return target.labels;
  }
  return fail(`the fake has no ${method} ${endpoint}`);
}

if (args[0] === 'auth') process.exit(0);
let method = 'GET';
let target = '';
let input: Record<string, unknown> = {};
for (let index = 1; index < args.length; index++) {
  const arg = args[index] ?? '';
  if (arg === '-X') method = args[++index] ?? '';
  else if (arg === '--input') input = JSON.parse(readFileSync(args[++index] ?? '', 'utf8'));
  else if (!arg.startsWith('-')) target = arg;
}
appendFileSync(join(folder, 'gh.log'), `${method} ${target}\n`);
if (target === 'user') reply(user);
const [route = '', search = ''] = target.replace(/^repos\/\{owner\}\/\{repo\}\/?/, '').split('?');
if (method === 'GET') {
  const answer = read(route, new URLSearchParams(search));
  reply(args.includes('--paginate') ? [answer] : answer);
}
const answer = change(method, route, input);
save();
if (args.includes('--silent')) process.exit(0);
reply(answer);
