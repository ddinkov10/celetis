import { basename } from 'node:path';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { type PlaneProject, printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { parseEpicAcceptance, parseEpicChildren } from '../epic/acceptance.ts';
import type { EpicChild, EpicForms } from '../epic/schemas.ts';
import { attachment } from '../local/local.ts';
import { issueKey } from '../state/schemas.ts';
import { plane } from '../tracker/grammar.ts';
import { compareKeys, type IssueKey, parseKey } from '../tracker/key.ts';
import { priorityOf } from '../tracker/priority.ts';
import {
  type Authored,
  type Blocker,
  type Child,
  type Issue,
  issueData,
  owned,
  type Tracker,
  TrackerError,
} from '../tracker/tracker.ts';
import { type PlaneClient, PlaneError } from './client.ts';
import { fromHtml, textProblem, toHtml } from './text.ts';

const instant = z.iso.datetime({ offset: true }).transform((value) => new Date(value).toISOString());

const item = z
  .object({
    id: z.string(),
    sequence_id: z.int().transform(String).pipe(issueKey),
    name: z.string(),
    description_html: z.string().nullable(),
    state: z.string().nullable(),
    labels: z.array(z.string()),
    parent: z.string().nullable(),
    created_by: z.string().nullable(),
    created_at: instant,
    updated_at: instant,
    completed_at: instant.nullable(),
    priority: z.unknown().optional(),
  })
  .transform(({ sequence_id, ...raw }) => ({ ...raw, key: sequence_id }));
type Item = z.output<typeof item>;

const comment = z.object({
  id: z.string(),
  comment_html: z.string(),
  created_by: z.string().nullable(),
  created_at: z.iso.datetime({ offset: true }),
});
type Comment = z.output<typeof comment>;

const activity = z.object({
  field: z.string().nullable(),
  old_value: z.string().nullable(),
  new_value: z.string().nullable(),
  epoch: z.number(),
});
type Activity = z.output<typeof activity>;

export const state = z.object({
  id: z.string(),
  name: z.string(),
  group: z.enum(['backlog', 'unstarted', 'started', 'completed', 'cancelled']),
  sequence: z.number(),
});
export type State = z.output<typeof state>;

export const project = z.object({ id: z.string(), identifier: z.string() });
export const label = z.object({ id: z.string(), name: z.string() });
export const account = z.object({ id: z.string() });
export const instances = z.object({ instance: z.object({ current_version: z.string() }) });
export const member = z.object({ id: z.string(), role: z.int(), is_active: z.boolean(), display_name: z.string() });
const relations = z.object({ blocked_by: z.array(z.object({ project_id: z.string(), issue_id: z.string() })) });
const made = z.object({ id: z.string() });
const asset = z.object({
  upload_data: z.object({ url: z.string(), fields: z.record(z.string(), z.string()) }),
  asset_id: z.string(),
  asset_url: z.string(),
});

export type Acts = Readonly<{
  open(path: string): Promise<Blob>;
  hint(n: IssueKey): Promise<void>;
}>;

const titleLimit = 255;
export const trustedRoles: readonly number[] = [20, 15];

export function stateOf(group: State['group']): Readonly<{
  state: 'open' | 'closed';
  reason: 'completed' | 'not_planned' | null;
}> {
  if (group === 'completed') return { state: 'closed', reason: 'completed' };
  if (group === 'cancelled') return { state: 'closed', reason: 'not_planned' };
  return { state: 'open', reason: null };
}

export function firstState(states: readonly State[], group: State['group']): State | undefined {
  return states.filter((one) => one.group === group).sort((a, b) => a.sequence - b.sequence)[0];
}

const second = (ms: number): number => Math.floor(ms / 1000) * 1000;

export function historyOf(
  comments: readonly Comment[],
  activities: readonly Activity[],
  trustedIds: ReadonlySet<string>,
): Authored[] {
  // The server gives the comments newest first, and a Date drops the microseconds that order two of them.
  const said = comments.toReversed().flatMap(({ id, created_by: author, created_at, comment_html }) => {
    if (author === null || !trustedIds.has(author)) return [];
    const ms = Date.parse(created_at);
    const at = new Date(second(ms)).toISOString();
    return [{ ms, entry: { kind: 'comment', id, at, author, body: fromHtml(comment_html) } as const }];
  });
  const labeled = activities.flatMap(({ field, old_value, new_value, epoch }) => {
    const name = new_value || old_value;
    if (field !== 'labels' || !name) return [];
    const ms = epoch * 1000;
    const at = new Date(second(ms)).toISOString();
    return [{ ms, entry: { kind: 'label', change: new_value ? 'added' : 'removed', name, at } as const }];
  });
  return [...said, ...labeled]
    .sort(
      (a, b) =>
        second(a.ms) - second(b.ms) ||
        Number(a.entry.kind === 'label') - Number(b.entry.kind === 'label') ||
        a.ms - b.ms,
    )
    .map(({ entry }) => entry);
}

const projectUrl = String.raw`https?://[^\s?#]+/browse/[\p{L}\p{N}_]{1,12}`;

export const planeForms: EpicForms = {
  repository(value) {
    if (typeof value !== 'string' || !new RegExp(`^${projectUrl}$`, 'u').test(value))
      throw new Error('repository: need a Plane project URL');
    return value;
  },
  issueUrl: (repository, key) => `${repository}-${key}`,
  issueKey(url) {
    const [, repository, number] = new RegExp(`^(${projectUrl})-([0-9]+)$`, 'u').exec(url) ?? [];
    const key = number === undefined ? null : parseKey(number);
    return repository === undefined || key === null ? null : { repository, key };
  },
};

function once<T>(read: () => Promise<T>): () => Promise<T> {
  let kept: Promise<T> | undefined;
  return () => {
    kept ??= read().catch((error: unknown) => {
      kept = undefined;
      throw error;
    });
    return kept;
  };
}

const byId = <T extends { id: string }>(rows: readonly T[]): ReadonlyMap<string, T> =>
  new Map(rows.map((row) => [row.id, row]));

const isMissing = (error: unknown): error is TrackerError => error instanceof TrackerError && error.notFound;

function refusedWrite(reason: string): TrackerError {
  const text = `Plane: ${reason}`;
  return new TrackerError(text, {
    text,
    stderr: `${text}\n`,
    notFound: false,
    refused: true,
    uncertain: false,
    missing: null,
  });
}

function checkText(value: string): void {
  const problem = textProblem(value);
  if (problem !== null) throw refusedWrite(`${problem}; nothing was written`);
}

export function planeTracker(place: PlaneProject, client: PlaneClient, acts: Acts): Tracker {
  const server = place.url.replace(/\/+$/, '');
  const site = `${server}/${place.workspace}/browse/`;
  const repository = `${site}${place.project}`;
  const workspace = `workspaces/${encodeURIComponent(place.workspace)}/`;
  const urlOf = (key: IssueKey) => planeForms.issueUrl(repository, key);
  const itemIds = new Map<IssueKey, string>();
  let stderr = '';

  function refusal(line: string, missing: IssueKey | null = null): TrackerError {
    stderr += `${line}\n`;
    return new TrackerError(line, {
      text: line,
      stderr: `${line}\n`,
      notFound: missing !== null,
      refused: true,
      uncertain: false,
      missing,
      untrusted: missing !== null,
    });
  }

  const projectPath = (id: string) => `${workspace}projects/${id}/`;
  const projects = once(() => client.list(`${workspace}projects-lite/`, project));
  const home = once(async () => {
    const found = (await projects()).find(({ identifier }) => identifier === place.project);
    if (found === undefined)
      throw refusal(
        `Plane: the workspace ${place.workspace} has no project ${place.project} that the account of PLANE_API_KEY can see`,
      );
    return projectPath(found.id);
  });
  const stateRows = async (path: string) => byId(await client.list(`${path}states/`, state));
  const states = once(async () => stateRows(await home()));
  const readLabels = async () => client.list(`${await home()}labels/`, label);
  let labels = once(readLabels);
  const members = once(async () => byId(await client.list(`${await home()}project-members-lite/`, member)));
  const self = once(async () => (await client.get('users/me/', account)).id);

  const trustedMembers = async () =>
    byId([...(await members()).values()].filter((one) => one.is_active && trustedRoles.includes(one.role)));
  const isTrusted = async (author: string | null) => author !== null && (await trustedMembers()).has(author);

  async function trustedOnly(items: readonly Item[]): Promise<Item[]> {
    const trusted = await trustedMembers();
    return items.filter(({ created_by }) => created_by !== null && trusted.has(created_by));
  }

  const itemPath = async (id: string) => `${await home()}work-items/${id}/`;

  const itemAt = (n: IssueKey) => client.get(`${workspace}work-items/${encodeURIComponent(place.project)}-${n}/`, item);

  async function load(n: IssueKey): Promise<Item> {
    const raw = await itemAt(n).catch((error: unknown) => {
      throw isMissing(error) ? new TrackerError(error.message, { ...error, missing: n }) : error;
    });
    if (!(await isTrusted(raw.created_by))) {
      const name = (await members()).get(raw.created_by ?? '')?.display_name;
      throw refusal(
        `#${n} was opened by ${name === undefined ? 'an unknown account' : printable(name)}, who is not an active member or admin of the Plane project; Celetis does not read it`,
        n,
      );
    }
    itemIds.set(n, raw.id);
    return raw;
  }

  const idOf = async (n: IssueKey) => itemIds.get(n) ?? (await load(n)).id;

  async function scan(): Promise<Item[]> {
    const items = await client.list(`${await home()}work-items/`, item, { order_by: 'sequence_id' });
    return items.sort((a, b) => compareKeys(a.key, b.key));
  }

  function standing(raw: Item, rows: ReadonlyMap<string, State>) {
    const row = rows.get(raw.state ?? '');
    if (row === undefined) throw refusal(`Plane: the item ${printable(raw.id)} (number ${raw.key}) has no known state`);
    return stateOf(row.group);
  }

  const activitiesOf = async (id: string) => client.list(`${await itemPath(id)}activities/`, activity);

  async function closingTime(raw: Item, known?: readonly Activity[]): Promise<string | null> {
    if (standing(raw, await states()).state === 'open') return null;
    if (raw.completed_at !== null) return raw.completed_at;
    const last = (known ?? (await activitiesOf(raw.id))).findLast(({ field }) => field === 'state');
    return last === undefined ? raw.created_at : new Date(last.epoch * 1000).toISOString();
  }

  async function labelNames(raw: Item): Promise<string[]> {
    const names = byId(await labels());
    return raw.labels.map((id) => names.get(id)?.name ?? id);
  }

  async function issueOf(
    raw: Item,
    parent: IssueKey | null,
    closedAt: string | null,
    known?: Issue['state'],
  ): Promise<Issue> {
    return {
      key: raw.key,
      title: raw.name,
      url: urlOf(raw.key),
      parent,
      state: known ?? standing(raw, await states()).state,
      labels: await labelNames(raw),
      body: raw.description_html === null ? null : fromHtml(raw.description_html),
      comments: null,
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
      closedAt,
      pull: false,
      blockerCount: null,
      openBlockerCount: null,
      priority: priorityOf(raw.priority),
    };
  }

  const parentKey = async (id: string) => (await client.get(await itemPath(id), item)).key;

  async function fullIssue(raw: Item, known?: readonly Activity[]): Promise<Issue> {
    const parent =
      raw.parent === null
        ? null
        : await parentKey(raw.parent).catch((error: unknown) => {
            if (isMissing(error)) return null;
            throw error;
          });
    return issueOf(raw, parent, await closingTime(raw, known));
  }

  async function historyFrom(id: string, known?: readonly Activity[]): Promise<Authored[]> {
    const [comments, activities, trusted] = await Promise.all([
      client.list(`${await itemPath(id)}comments/`, comment),
      known ?? activitiesOf(id),
      trustedMembers(),
    ]);
    return historyOf(comments, activities, new Set(trusted.keys()));
  }

  async function blockerOf(row: z.output<typeof relations>['blocked_by'][number]): Promise<Blocker> {
    const path = projectPath(row.project_id);
    const raw = await client.get(`${path}work-items/${row.issue_id}/`, item);
    if (path === (await home()))
      return {
        key: raw.key,
        ref: `#${raw.key}`,
        title: (await isTrusted(raw.created_by)) ? raw.name : '',
        url: urlOf(raw.key),
        state: standing(raw, await states()).state,
      };
    const identifier = (await projects()).find(({ id }) => id === row.project_id)?.identifier;
    if (identifier === undefined)
      throw refusal(`Plane: the project ${printable(row.project_id)} of a blocker is not visible`);
    const ref = `${identifier}-${raw.key}`;
    return { key: null, ref, title: '', url: `${site}${ref}`, state: standing(raw, await stateRows(path)).state };
  }

  async function labelIds(names: readonly string[]): Promise<string[]> {
    const rows = await labels();
    return [...new Set(names)].map((name) => {
      const row = rows.find((one) => one.name === name);
      if (row === undefined)
        throw refusedWrite(`the project ${place.project} has no label ${name}; nothing was written`);
      return row.id;
    });
  }

  async function patchItem(n: IssueKey, id: string, fields: Readonly<Record<string, unknown>>): Promise<void> {
    await client.patch(await itemPath(id), fields);
    await acts.hint(n);
  }

  async function writeComment(n: IssueKey, text: string): Promise<string> {
    checkText(text);
    const path = `${await itemPath(await idOf(n))}comments/`;
    const { id } = await client.create(path, { comment_html: toHtml(text) }, made);
    await acts.hint(n);
    return id;
  }

  async function upload(path: string, file: File): Promise<string> {
    // Bun adds a charset to the type of a text file, and Plane refuses a type with a parameter.
    const type = file.type.split(';', 1)[0];
    const { name, size } = file;
    const { upload_data, asset_id, asset_url } = await client.create(path, { name, type, size }, asset);
    await client.upload(upload_data.url, upload_data.fields, file);
    await client.patch(`${path}${asset_id}/`, { is_uploaded: true });
    return `${server}${asset_url}`;
  }

  const blockerIds = async (id: string) =>
    (await client.get(`${await itemPath(id)}relations/`, relations)).blocked_by.map((row) => row.issue_id);

  async function epicChildren(n: IssueKey) {
    const { id } = await load(n);
    const [items, rows] = await Promise.all([scan(), states()]);
    const children = await Promise.all(
      items
        .filter(({ parent }) => parent === id)
        .map(async (child) => {
          const { state, reason } = standing(child, rows);
          return {
            url: urlOf(child.key),
            id: child.id,
            number: child.key,
            state,
            stateReason: reason,
            closedAt: await closingTime(child),
          };
        }),
    );
    return parseEpicChildren(children, planeForms);
  }

  return {
    name: plane.tracker,
    forms: planeForms,
    project: async () => repository,
    async read(n) {
      const raw = await load(n);
      const activities = await activitiesOf(raw.id);
      const [issue, history, me] = await Promise.all([
        fullIssue(raw, activities),
        historyFrom(raw.id, activities),
        self(),
      ]);
      return { issue, data: issueData(issue, owned(history, me)) };
    },
    issue: async (n) => fullIssue(await load(n)),
    async issues(wanted, name) {
      const items = await scan();
      const keys = new Map(items.map((raw) => [raw.id, raw.key]));
      const issues = await Promise.all(
        (await trustedOnly(items)).map(async (raw) => {
          itemIds.set(raw.key, raw.id);
          const { state } = standing(raw, await states());
          if (wanted !== 'all' && state !== wanted) return [];
          if (name !== undefined && !(await labelNames(raw)).includes(name)) return [];
          return [await issueOf(raw, keys.get(raw.parent ?? '') ?? null, raw.completed_at, state)];
        }),
      );
      return issues.flat();
    },
    async history(n) {
      const history = await historyFrom((await load(n)).id);
      const accounts = await members();
      return history.map((entry) =>
        entry.kind === 'comment' ? { ...entry, author: accounts.get(entry.author ?? '')?.display_name ?? null } : entry,
      );
    },
    files: async () => [],
    async children(n): Promise<Child[]> {
      const { id } = await load(n);
      const rows = await states();
      return (await trustedOnly(await scan()))
        .filter(({ parent }) => parent === id)
        .map((raw) => ({
          key: raw.key,
          title: raw.name,
          url: urlOf(raw.key),
          state: standing(raw, rows).state,
        }));
    },
    async blockers(n) {
      const found = await client.get(`${await itemPath((await load(n)).id)}relations/`, relations);
      return Promise.all(found.blocked_by.map(blockerOf));
    },
    async timelines(issues) {
      const histories = await Promise.all(
        issues.map(async ({ key }) => {
          return [key, owned(await historyFrom(await idOf(key)), await self())] as const;
        }),
      );
      return new Map(histories);
    },
    epicChildren,
    async epic(n, known?: readonly EpicChild[]) {
      const raw = await load(n);
      const [issue, history, me, children] = await Promise.all([
        issueOf(raw, null, null),
        historyFrom(raw.id),
        self(),
        known ?? epicChildren(n),
      ]);
      return {
        repository,
        parent: n,
        data: issueData(issue, owned(history, me)),
        declaration: parseEpicAcceptance(issue.body, planeForms),
        children,
      };
    },
    async parent(n) {
      const raw = await load(n);
      if (raw.parent === null) {
        const text = `#${n} has no parent`;
        throw new TrackerError(text, {
          text,
          stderr: null,
          notFound: true,
          refused: true,
          uncertain: false,
          missing: null,
        });
      }
      const key = await parentKey(raw.parent);
      return { key, url: urlOf(key) };
    },
    labels: async () => (await labels()).map(({ name }) => name),
    async link(epic, child) {
      const parent = await idOf(epic);
      await patchItem(child, await idOf(child), { parent });
    },
    async addBlocker(n, blocker) {
      const id = await idOf(n);
      const blockerId = await idOf(blocker);
      if ((await blockerIds(id)).includes(blockerId)) return;
      const body = { relation_type: 'blocked_by', issues: [blockerId] };
      const answer = await client.create(`${await itemPath(id)}relations/`, body, z.array(made));
      if (!answer.some((row) => row.id === blockerId))
        throw refusedWrite(
          `the answer of the create does not have the blocker #${blocker} of #${n}; the relation is not there`,
        );
      await acts.hint(n);
    },
    async removeBlocker(n, blocker) {
      const present = await blockerIds(await idOf(n));
      if (present.length === 0 || !present.includes((await itemAt(blocker)).id)) return;
      throw new HostError(
        `#${n} is blocked by #${blocker}; remove the relation in Plane, because its API cannot remove it`,
        exits.prerequisite,
      );
    },
    async setPriority(n, level) {
      await patchItem(n, await idOf(n), { priority: level ?? 'none' });
      return null;
    },
    async createLabel({ name, description, color }) {
      try {
        await client.create(`${await home()}labels/`, { name, description, color: `#${color}` }, label);
        return true;
      } catch (error) {
        const status = error instanceof PlaneError ? error.status : null;
        if (status === 409) return false;
        if (status === 403)
          throw refusedWrite(
            `the label ${name} was not made, because the account of PLANE_API_KEY needs the project role admin`,
          );
        throw error;
      } finally {
        labels = once(readLabels);
      }
    },
    async createIssue({ title, body, labels: names }) {
      const { length } = [...title];
      if (length > titleLimit)
        throw refusedWrite(`the title has ${length} characters, and the limit is ${titleLimit}; nothing was written`);
      checkText(title);
      checkText(body);
      const fields = { name: title, description_html: toHtml(body), labels: await labelIds(names) };
      return issueOf(await client.create(`${await home()}work-items/`, fields, item), null, null, 'open');
    },
    async comment(n, text) {
      await writeComment(n, text);
    },
    async commentIssue(n, file, attachments) {
      const named = attachments.map(attachment);
      const text = await (await acts.open(file)).text();
      checkText([text, ...named.map(({ alt }) => alt)].join('\n'));
      const files = await Promise.all(
        named.map(async ({ file: path, alt }) => {
          const opened = await acts.open(path);
          const type = opened.type || 'application/octet-stream';
          return { alt, file: new File([await opened.arrayBuffer()], basename(path), { type }) };
        }),
      );
      const path = `${await itemPath(await idOf(n))}attachments/`;
      const links: string[] = [];
      try {
        for (const one of files) {
          const address = await upload(path, one.file);
          links.push(`${one.file.type.startsWith('image/') ? '!' : ''}[${one.alt}](${address})`);
        }
        const id = await writeComment(n, links.length === 0 ? text : `${text.trimEnd()}\n\n${links.join('\n')}\n`);
        return `${urlOf(n)}#comment-${printable(id)}\n`;
      } catch (error) {
        if (!(error instanceof TrackerError) || files.length === 0) throw error;
        const stopped = links.length < files.length;
        const uploaded = files.slice(0, links.length).map((one) => one.file.name);
        const line = [
          error.message,
          ...(stopped ? ['no comment was written'] : []),
          ...(uploaded.length ? [`already uploaded to #${n}: ${uploaded.join(', ')}`] : []),
        ].join('; ');
        throw new TrackerError(line, {
          ...error,
          text: line,
          stderr: `${line}\n`,
          refused: error.refused && uploaded.length === 0,
          uncertain: error.uncertain && !stopped,
        });
      }
    },
    async addLabels(n, names) {
      const ids = await labelIds(names);
      const { id, labels: present } = await load(n);
      const added = ids.filter((one) => !present.includes(one));
      if (added.length > 0) await patchItem(n, id, { labels: [...present, ...added] });
    },
    async removeLabel(n, name) {
      const row = (await labels()).find((one) => one.name === name);
      if (row === undefined) return;
      const { id, labels: present } = await load(n);
      if (present.includes(row.id)) await patchItem(n, id, { labels: present.filter((one) => one !== row.id) });
    },
    async edit(n, { body, state: wanted, state_reason: reason }) {
      if (body !== undefined) checkText(body);
      const text = body === undefined ? {} : { description_html: toHtml(body) };
      if (wanted === undefined) {
        if (body !== undefined) await patchItem(n, await idOf(n), text);
        return;
      }
      const group = reason === 'not_planned' ? 'cancelled' : 'completed';
      const rows = await states();
      const next = firstState([...rows.values()], group);
      if (next === undefined)
        throw refusedWrite(`the project ${place.project} has no state of the group ${group}; nothing was written`);
      const raw = await load(n);
      const fields = { ...text, ...(rows.get(raw.state ?? '')?.group === group ? {} : { state: next.id }) };
      if (Object.keys(fields).length > 0) await patchItem(n, raw.id, fields);
    },
    async start(n) {
      const raw = await load(n);
      const rows = await states();
      const group = rows.get(raw.state ?? '')?.group;
      if (group !== 'backlog' && group !== 'unstarted') return;
      const next = firstState([...rows.values()], 'started');
      if (next === undefined)
        throw refusedWrite(`the project ${place.project} has no state of the group started; nothing was written`);
      await patchItem(n, raw.id, { state: next.id });
    },
    async byHand({ add, remove, close }) {
      const cancelled = close
        ? await states().then(
            (rows) => firstState([...rows.values()], 'cancelled'),
            () => undefined,
          )
        : undefined;
      const steps = [
        ...add.map((name) => `add the label ${printable(name)}`),
        ...remove.map((name) => `remove the label ${printable(name)}`),
        ...(close
          ? [
              `move the item to ${cancelled === undefined ? 'a state of the group cancelled' : `the state ${printable(cancelled.name)}`}`,
            ]
          : []),
      ];
      return `in Plane, ${steps.join('; ')}`;
    },
    pull: async () => {},
    synced: (_command, work) => work(),
    sync: async () => false,
    stderr: () => client.stderr() + stderr,
  };
}
