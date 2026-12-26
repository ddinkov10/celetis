const stateFile = Bun.argv[2];
if (stateFile === undefined) {
  console.error('usage: fake-plane.ts <state file> [<port>]');
  process.exit(2);
}
const port = Number(Bun.argv[3] ?? 0);
const slug = 'lab';
const offset = '+02:00';
const roles = { admin: 20, member: 15, guest: 5 } as const;
type Role = keyof typeof roles;
const accounts: Record<string, { id: string; role: Role; first: string; email: string }> = {
  'fake-key': { id: '00000000-0000-4000-8000-0000000000a1', role: 'admin', first: 'Admin', email: 'admin@lab.test' },
  'member-key': {
    id: '00000000-0000-4000-8000-0000000000a2',
    role: 'member',
    first: 'Member',
    email: 'member@lab.test',
  },
  'guest-key': { id: '00000000-0000-4000-8000-0000000000a3', role: 'guest', first: 'Guest', email: 'guest@lab.test' },
};
const relationTypes: Record<string, string> = {
  blocking: 'blocked_by',
  blocked_by: 'blocking',
  duplicate: 'duplicate',
  relates_to: 'relates_to',
  start_after: 'start_before',
  start_before: 'start_after',
  finish_after: 'finish_before',
  finish_before: 'finish_after',
};
const mimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/svg+xml',
  'image/webp',
  'image/tiff',
  'image/bmp',
  'application/pdf',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/zip',
  'application/json',
  'application/octet-stream',
  'audio/mpeg',
  'audio/wav',
  'video/mp4',
  'video/webm',
]);
const sizeLimit = 5242880;

// biome-ignore lint/suspicious/noExplicitAny: the fake stores JSON records of a loose shape
type Row = Record<string, any>;
type State = {
  counter: number;
  projects: Row[];
  states: Row[];
  labels: Row[];
  items: Row[];
  comments: Row[];
  activities: Row[];
  relations: Record<string, Record<string, string[]>>;
  attachments: Row[];
  requests: { method: string; path: string; key: boolean }[];
  version: string;
  next: { status: number; retryAfter?: number; body?: unknown; count: number; match: string }[];
};

const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
const nextId = () => uuid(++state.counter);
const now = () => new Date(Date.now() + 2 * 3600 * 1000).toISOString().replace(/\.(\d{3})Z$/, `.$1000${offset}`);
const group = (id: string, name: string, g: string, sequence: number, def = false): Row => ({
  id,
  name,
  group: g,
  sequence,
  color: '#60646C',
  default: def,
});

function fresh(): State {
  const s = {
    counter: 100,
    projects: [] as Row[],
    states: [] as Row[],
    labels: [] as Row[],
    items: [] as Row[],
    comments: [] as Row[],
    activities: [] as Row[],
    relations: {},
    attachments: [] as Row[],
    requests: [],
    version: 'v1.5.1',
    next: [],
  } as State;
  const defs: [string, string, number, boolean][] = [
    ['Backlog', 'backlog', 15000, true],
    ['Todo', 'unstarted', 25000, false],
    ['In Progress', 'started', 35000, false],
    ['Done', 'completed', 45000, false],
    ['Cancelled', 'cancelled', 55000, false],
  ];
  const projectRows: [string, string, string][] = [
    ['ABC', 'Alpha', uuid(1)],
    ['XYZ', 'Xray', uuid(2)],
  ];
  let n = 10;
  for (const [identifier, name, id] of projectRows) {
    s.projects.push({
      id,
      identifier,
      name,
      cover_image: null,
      icon_prop: null,
      emoji: null,
      description: '',
      cover_image_url: null,
      archived_at: null,
    });
    for (const [sn, g, seq, def] of defs) s.states.push({ ...group(uuid(++n), sn, g, seq, def), project: id });
  }
  return s;
}

const saved = await Bun.file(stateFile)
  .text()
  .catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return '{}';
  });
let state = fresh();
state = { ...state, ...JSON.parse(saved) };

const save = () => Bun.write(stateFile, JSON.stringify(state, null, 2));
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const empty = (status: number) => new Response(null, { status });
const denied = () => json({ detail: 'You do not have permission to perform this action.' }, 403);
const missing = () => json({ error: 'The requested resource does not exist.' }, 404);
const bad = (body: unknown) => json(body, 400);

function page(rows: Row[], url: URL): Response {
  const per = Number(url.searchParams.get('per_page') ?? 20);
  if (!Number.isInteger(per) || per <= 0) return bad({ detail: 'Invalid per_page parameter.' });
  const limit = Math.min(per, 1000);
  const cursor = url.searchParams.get('cursor');
  const at = cursor === null ? 0 : Number(cursor.split(':')[1]);
  if (!Number.isInteger(at) || at < 0) return bad({ detail: 'Invalid cursor parameter.' });
  const slice = rows.slice(at * limit, (at + 1) * limit);
  const more = rows.length > (at + 1) * limit;
  return json({
    grouped_by: null,
    sub_grouped_by: null,
    total_count: rows.length,
    next_cursor: `${limit}:${at + 1}:0`,
    prev_cursor: `${limit}:${at - 1}:1`,
    next_page_results: more,
    prev_page_results: at > 0,
    count: slice.length,
    total_pages: Math.max(1, Math.ceil(rows.length / limit)),
    total_results: rows.length,
    extra_stats: null,
    results: slice,
  });
}

function filterHtml(html: string): string {
  return html
    .split(/(<[^>]*>)/)
    .map((part) =>
      part.startsWith('<') ? part : part.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll(' ', '&nbsp;'),
    )
    .join('');
}

const idOfRole = (role: string) => Object.values(accounts).find((a) => a.role === role)?.id ?? '';
const project = (id: string) => state.projects.find((p) => p.id === id);
const ident = (item: Row) => `${project(item.project)?.identifier}-${item.sequence_id}`;
const itemById = (id: string) => state.items.find((i) => i.id === id);
const _actor = (key: string) => accounts[key]?.id;

function activity(item: Row, userId: string, row: Row) {
  state.activities.push({
    id: nextId(),
    verb: 'updated',
    field: null,
    old_value: null,
    new_value: null,
    comment: '',
    attachments: [],
    actor: userId,
    old_identifier: null,
    new_identifier: null,
    epoch: Math.floor(Date.now() / 1000),
    created_at: now(),
    updated_at: now(),
    issue: item.id,
    project: item.project,
    workspace: slug,
    issue_comment: null,
    ...row,
  });
}

function checkRefs(projectId: string, body: Row): Response | undefined {
  for (const id of body.labels ?? []) {
    if (!state.labels.some((l) => l.id === id && l.project === projectId))
      return bad({ labels: ['Invalid label for this project.'] });
  }
  if (
    body.state !== undefined &&
    body.state !== null &&
    !state.states.some((s) => s.id === body.state && s.project === projectId)
  ) {
    return bad({ state: ['Invalid state for this project.'] });
  }
  if (body.parent !== undefined && body.parent !== null && itemById(body.parent)?.project !== projectId)
    return bad({ non_field_errors: ['Parent is not valid issue_id please pass a valid issue_id'] });
  if (typeof body.name === 'string' && [...body.name].length > 255)
    return bad({ name: ['Ensure this field has no more than 255 characters.'] });
  return undefined;
}

function applyState(item: Row, stateId: string) {
  const to = state.states.find((s) => s.id === stateId);
  item.state = stateId;
  item.completed_at = to?.group === 'completed' ? now() : null;
}

function createItem(projectId: string, body: Row, userId: string, raw: boolean): Row {
  const seq = state.items.filter((i) => i.project === projectId).reduce((m, i) => Math.max(m, i.sequence_id), 0) + 1;
  const stamp = now();
  const html = body.description_html ?? '<p></p>';
  const item: Row = {
    id: nextId(),
    sequence_id: seq,
    name: body.name,
    description_html: raw ? html : filterHtml(html),
    state: null,
    labels: [...(body.labels ?? [])],
    assignees: [],
    parent: body.parent ?? null,
    priority: body.priority ?? 'none',
    created_by: userId,
    updated_by: userId,
    created_at: stamp,
    updated_at: stamp,
    completed_at: null,
    project: projectId,
    workspace: slug,
    sort_order: seq * 65535,
  };
  applyState(item, body.state ?? state.states.find((s) => s.project === projectId && s.default)?.id);
  state.items.push(item);
  activity(item, userId, { verb: 'created', comment: 'created the work item' });
  return item;
}

function patchItem(item: Row, body: Row, userId: string) {
  const stateName = (id: string) => state.states.find((s) => s.id === id)?.name;
  const labelName = (id: string) => state.labels.find((l) => l.id === id)?.name;
  if (typeof body.name === 'string' && body.name !== item.name) {
    activity(item, userId, {
      field: 'name',
      old_value: item.name,
      new_value: body.name,
      comment: `updated the name to ${body.name}`,
    });
    item.name = body.name;
  }
  if (typeof body.description_html === 'string') item.description_html = filterHtml(body.description_html);
  if (body.state !== undefined && body.state !== item.state) {
    activity(item, userId, {
      field: 'state',
      old_value: stateName(item.state),
      new_value: stateName(body.state),
      comment: `updated the state to ${stateName(body.state)}`,
      old_identifier: item.state,
      new_identifier: body.state,
    });
    applyState(item, body.state);
  }
  if (Array.isArray(body.labels)) {
    const before: string[] = item.labels;
    for (const id of body.labels.filter((l: string) => !before.includes(l))) {
      activity(item, userId, {
        field: 'labels',
        new_value: labelName(id),
        comment: 'added label ',
        new_identifier: id,
      });
    }
    for (const id of before.filter((l) => !body.labels.includes(l))) {
      activity(item, userId, {
        field: 'labels',
        old_value: labelName(id),
        comment: 'removed label ',
        old_identifier: id,
      });
    }
    item.labels = [...body.labels];
  }
  if (body.parent !== undefined && body.parent !== item.parent) {
    const name = (id: string | null) => {
      const parent = id === null ? undefined : itemById(id);
      return parent === undefined ? '' : ident(parent);
    };
    activity(item, userId, {
      field: 'parent',
      old_value: name(item.parent),
      new_value: name(body.parent),
      comment: 'updated the parent issue to',
      old_identifier: item.parent,
      new_identifier: body.parent,
    });
    item.parent = body.parent;
  }
  if (body.priority !== undefined) item.priority = body.priority;
  item.updated_at = now();
  item.updated_by = userId;
}

function relationsOut(item: Row): Row {
  const out: Row = {};
  for (const type of Object.keys(relationTypes)) {
    out[type] = (state.relations[item.id]?.[type] ?? []).map((id) => ({
      project_id: itemById(id)?.project,
      issue_id: id,
    }));
  }
  return out;
}

function addRelation(a: Row, type: string, b: Row, userId: string) {
  const list = state.relations[a.id] ?? {};
  state.relations[a.id] = list;
  const ids = list[type] ?? [];
  list[type] = ids;
  if (ids.includes(b.id)) return;
  ids.push(b.id);
  activity(a, userId, { field: type, new_value: ident(b), comment: `added ${type} relation` });
}

async function body(req: Request): Promise<Row> {
  try {
    return (await req.json()) as Row;
  } catch {
    return {};
  }
}

async function handle(req: Request, url: URL, origin: string): Promise<Response> {
  const path = url.pathname;
  const method = req.method;

  if (path.startsWith('/__fake/')) return control(req, url, path, method);

  const uploadAt = path.match(/^\/upload\/([^/]+)$/);
  if (uploadAt) {
    if (method !== 'POST') return json({ detail: 'Method not allowed.' }, 405);
    if (req.headers.has('x-api-key')) return bad({ error: 'The upload address takes no API key.' });
    const asset = state.attachments.find((a) => a.id === uploadAt[1]);
    if (!asset) return missing();
    const form = await req.formData().catch(() => null);
    if (form === null) return bad({ error: 'The upload is not a form.' });
    const file = form.get('file');
    if (!(file instanceof Blob)) return bad({ error: 'The form has no file.' });
    asset.uploaded_bytes = file.size;
    return empty(204);
  }

  const queued = state.next.find((n) => n.count > 0 && `${method} ${path}`.includes(n.match));
  if (queued) {
    queued.count -= 1;
    await save();
    const headers: Record<string, string> =
      queued.retryAfter === undefined ? {} : { 'retry-after': String(queued.retryAfter) };
    return json(queued.body ?? { detail: 'Queued answer.' }, queued.status, headers);
  }

  if (path === '/api/instances/' && method === 'GET')
    return json({ config: {}, instance: { current_version: state.version } });

  const key = req.headers.get('x-api-key') ?? '';
  const me = accounts[key];
  if (!me) return json({ detail: 'Invalid API key.' }, 403);

  if (path === '/api/v1/users/me/') {
    return json({
      id: me.id,
      first_name: me.first,
      last_name: '',
      email: me.email,
      avatar: '',
      avatar_url: null,
      display_name: me.first.toLowerCase(),
    });
  }

  const base = `/api/v1/workspaces/${slug}/`;
  if (!path.startsWith(base)) return json({ error: 'Provided workspace does not exist' }, 404);
  const rest = path.slice(base.length);

  if (method === 'GET' && rest === 'projects-lite/') return page(state.projects, url);

  const byIdent = rest.match(/^work-items\/([A-Za-z0-9]+)-(\d+)\/$/);
  if (byIdent) {
    if (method !== 'GET') return json({ detail: 'Method not allowed.' }, 405);
    const p = state.projects.find((x) => x.identifier === byIdent[1]);
    const item = p && state.items.find((i) => i.project === p.id && i.sequence_id === Number(byIdent[2]));
    return item ? json(item) : json({ error: 'Work item not found' }, 404);
  }

  const m = rest.match(/^projects\/([^/]+)\/(.*)$/);
  if (!m) return missing();
  const p = project(m[1] ?? '');
  if (!p) return missing();
  if (me.role !== 'admin' && p.identifier !== 'ABC') return denied();
  const tail = m[2] ?? '';
  const write = method !== 'GET';
  const canWrite = me.role !== 'guest';
  const isAdmin = me.role === 'admin';

  if (tail === 'states/') {
    if (!write)
      return page(
        state.states.filter((s) => s.project === p.id && s.group !== 'triage').sort((a, b) => a.sequence - b.sequence),
        url,
      );
    if (!isAdmin) return denied();
    const input = await body(req);
    if (state.states.some((s) => s.project === p.id && s.name === input.name))
      return json({ error: 'State with the same name already exists in the project' }, 409);
    const row = { ...group(nextId(), input.name, input.group ?? 'backlog', input.sequence ?? 65000), project: p.id };
    state.states.push(row);
    await save();
    return json(row);
  }

  if (tail === 'labels/') {
    if (!write)
      return page(
        state.labels.filter((l) => l.project === p.id),
        url,
      );
    if (!isAdmin) return denied();
    const input = await body(req);
    const same = state.labels.find((l) => l.project === p.id && l.name === input.name);
    if (same) return json({ error: 'Label with the same name already exists in the project', id: same.id }, 409);
    const row = {
      id: nextId(),
      name: input.name,
      color: input.color ?? '',
      description: input.description ?? '',
      parent: null,
      sort_order: 65535,
      project: p.id,
    };
    state.labels.push(row);
    await save();
    return json(row, 201);
  }

  if (tail === 'project-members-lite/' && !write) {
    const rows = Object.values(accounts).map((a) => ({
      id: a.id,
      first_name: a.first,
      last_name: '',
      email: a.email,
      avatar: '',
      avatar_url: null,
      display_name: a.first.toLowerCase(),
      role: roles[a.role],
      is_active: true,
      is_bot: false,
    }));
    return page(rows, url);
  }

  if (tail === 'work-items/') {
    if (!write) {
      if (url.searchParams.has('pql') || url.searchParams.has('filters'))
        return bad({ detail: 'Filters are not supported.' });
      const rows = state.items.filter((i) => i.project === p.id);
      const ordered =
        url.searchParams.get('order_by') === 'sequence_id'
          ? rows.sort((a, b) => a.sequence_id - b.sequence_id)
          : rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return page(ordered, url);
    }
    if (!canWrite) return denied();
    const input = await body(req);
    if (typeof input.name !== 'string' || input.name === '') return bad({ name: ['This field is required.'] });
    const refs = checkRefs(p.id, input);
    if (refs) return refs;
    const item = createItem(p.id, input, me.id, false);
    await save();
    return json(item, 201);
  }

  const one = tail.match(/^work-items\/([^/]+)\/(.*)$/);
  if (!one) return missing();
  const item = state.items.find((i) => i.id === one[1] && i.project === p.id);
  if (!item) return missing();
  const sub = one[2] ?? '';

  if (sub === '') {
    if (!write) return json(item);
    if (method !== 'PATCH') return json({ detail: 'Method not allowed.' }, 405);
    if (!canWrite) return denied();
    const input = await body(req);
    const refs = checkRefs(p.id, input);
    if (refs) return refs;
    patchItem(item, input, me.id);
    await save();
    return json(item);
  }

  if (sub === 'comments/') {
    const rows = state.comments
      .filter((c) => c.issue === item.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (!write) return page(rows, url);
    const input = await body(req);
    const stamp = now();
    const row = {
      id: nextId(),
      comment_html: input.comment_html ?? '',
      actor: me.id,
      created_by: me.id,
      created_at: stamp,
      updated_at: stamp,
      issue: item.id,
      project: p.id,
      workspace: slug,
    };
    state.comments.push(row);
    await save();
    return json(row, 201);
  }

  if (sub === 'activities/' && !write) {
    return page(
      state.activities.filter((a) => a.issue === item.id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      url,
    );
  }

  if (sub === 'relations/') {
    if (!write) return json(relationsOut(item));
    if (!canWrite) return denied();
    const input = await body(req);
    if (!(input.relation_type in relationTypes)) return bad({ error: 'Invalid relation type.' });
    const others = (input.issues ?? [])
      .map((id: string) => itemById(id))
      .filter((x: Row | undefined) => x !== undefined) as Row[];
    for (const other of others) {
      addRelation(item, input.relation_type, other, me.id);
      addRelation(other, relationTypes[input.relation_type] ?? '', item, me.id);
    }
    await save();
    return json(
      others.map((o) => ({
        id: o.id,
        project_id: o.project,
        sequence_id: o.sequence_id,
        name: o.name,
        relation_type: input.relation_type,
        state_id: o.state,
      })),
      201,
    );
  }

  if (sub === 'attachments/' && method === 'POST') {
    const input = await body(req);
    if (!input.name || !(input.size > 0)) return bad({ error: 'Invalid request.', status: false });
    if (!mimeTypes.has(input.type)) return bad({ error: 'Invalid file type.', status: false });
    if (input.size > sizeLimit) return bad({ error: 'The file size is too large.', status: false });
    const row = {
      id: nextId(),
      attributes: { name: input.name, type: input.type, size: input.size },
      is_uploaded: false,
      issue: item.id,
      project: p.id,
    };
    state.attachments.push(row);
    await save();
    return json({
      upload_data: {
        url: `${origin}/upload/${row.id}`,
        fields: { key: `${p.id}/${row.id}`, 'Content-Type': input.type },
      },
      asset_id: row.id,
      attachment: row,
      asset_url: `/api/assets/v2/workspaces/${slug}/projects/${p.id}/issues/${item.id}/attachments/${row.id}/`,
    });
  }

  const att = sub.match(/^attachments\/([^/]+)\/$/);
  if (att && method === 'PATCH') {
    const row = state.attachments.find((a) => a.id === att[1] && a.issue === item.id);
    if (!row) return missing();
    row.is_uploaded = true;
    activity(item, me.id, {
      verb: 'created',
      field: 'attachment',
      new_value: row.attributes.name,
      comment: 'uploaded a new attachment',
    });
    await save();
    return empty(204);
  }

  return missing();
}

async function control(req: Request, _url: URL, path: string, method: string): Promise<Response> {
  if (path === '/__fake/state' && method === 'GET') return json(state);
  if (path === '/__fake/requests' && method === 'GET') return json(state.requests);
  const input = await body(req);
  if (path === '/__fake/item' && method === 'POST') {
    const p = state.projects.find((x) => x.identifier === (input.project ?? 'ABC'));
    if (!p) return missing();
    const item = createItem(p.id, { ...input, name: input.name ?? 'Item' }, idOfRole(input.author ?? 'admin'), true);
    await save();
    return json(item, 201);
  }
  if (path === '/__fake/comment' && method === 'POST') {
    const item = itemById(input.item) ?? state.items.find((i) => ident(i) === input.item);
    if (!item) return missing();
    const author = idOfRole(input.author ?? 'member');
    const stamp = now();
    const row = {
      id: nextId(),
      comment_html: input.comment_html ?? '',
      actor: author,
      created_by: author,
      created_at: stamp,
      updated_at: stamp,
      issue: item.id,
      project: item.project,
      workspace: slug,
    };
    state.comments.push(row);
    await save();
    return json(row, 201);
  }
  if (path === '/__fake/next' && method === 'POST') {
    state.next.push({
      status: input.status,
      retryAfter: input.retryAfter,
      body: input.body,
      count: input.count ?? 1,
      match: input.match ?? '',
    });
    await save();
    return json({ queued: state.next.length }, 201);
  }
  return missing();
}

const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/__fake/')) {
      state.requests.push({ method: req.method, path: url.pathname + url.search, key: req.headers.has('x-api-key') });
    }
    const res = await handle(req, url, `http://127.0.0.1:${server.port}`);
    return res;
  },
});
await save();
console.log(`fake-plane: http://127.0.0.1:${server.port}`);
