import { createServer as createProxy } from 'node:http';
import { createServer as createTls } from 'node:https';
import type { AddressInfo } from 'node:net';
import { connect } from 'node:net';
import { resolve } from 'node:path';

const stateFile = Bun.argv[2];
if (!stateFile) {
  console.error('usage: bun scripts/fake-azure.ts <state file> [<port>]');
  process.exit(2);
}

const accounts = ['maintainer', 'colleague'];
const key = process.env.FAKE_AZURE_KEY ?? 'fake-key';
const authorization = `Basic ${btoa(`:${key}`)}`;

type Comment = {
  workItemId: number;
  id: number;
  at: string;
  by: string;
  editor: string;
  text: string;
  format: string;
  isDeleted?: boolean;
};
type State = { comments: Comment[]; next: string[] };

const saved = await Bun.file(stateFile)
  .text()
  .catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return '{}';
    throw error;
  });
const state: State = { comments: [], next: [], ...(JSON.parse(saved) as Partial<State>) };
const save = () => Bun.write(stateFile, JSON.stringify(state, null, 2));
let go = () => {};
const requests: { method: string; path: string; authorized: boolean; body: string }[] = [];

// Azure keeps the "<" of a mention and escapes each other one.
const stored = (text: string) => text.replaceAll('&', '&amp;').replace(/(?<!@)</g, '&lt;');
const shape = (row: Comment) => ({
  workItemId: row.workItemId,
  id: row.id,
  version: 1,
  text: row.text,
  format: row.format,
  createdBy: { id: row.by },
  createdDate: row.at,
  modifiedBy: { id: row.editor },
  modifiedDate: row.at,
  isDeleted: row.isDeleted,
});

function add(workItemId: number, by: string, text: string, format = 'markdown', editor = by): Comment {
  const row = {
    workItemId,
    id: state.comments.length + 1,
    at: new Date().toISOString(),
    by,
    editor,
    text: format === 'markdown' ? stored(text) : text,
    format,
  };
  state.comments.push(row);
  return row;
}

async function take(fits: (act: string) => boolean): Promise<string | undefined> {
  const at = state.next.findIndex(fits);
  if (at < 0) return undefined;
  const [act] = state.next.splice(at, 1);
  await save();
  return act;
}

async function bodyOf(request: AsyncIterable<Buffer>): Promise<string> {
  let body = '';
  for await (const chunk of request) body += chunk;
  return body;
}

const [certKey, cert] = [resolve(`${stateFile}.key`), resolve(`${stateFile}.pem`)];
const openssl = Bun.spawnSync([
  ...['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=dev.azure.com'],
  ...['-addext', 'subjectAltName=DNS:dev.azure.com', '-keyout', certKey, '-out', cert],
]);
if (!openssl.success) throw new Error(openssl.stderr.toString());

const api = createTls(
  { key: await Bun.file(certKey).text(), cert: await Bun.file(cert).text() },
  async (request, response) => {
    const url = new URL(request.url ?? '/', 'https://dev.azure.com');
    const method = request.method ?? 'GET';
    const body = await bodyOf(request);
    const authorized = request.headers.authorization === authorization;
    requests.push({ method, path: url.pathname + url.search, authorized, body });
    const send = (status: number, value: unknown) =>
      response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(value));

    if (!authorized) return response.writeHead(302, { 'Content-Type': 'text/html' }).end('<html>sign in</html>');
    const path = url.pathname.split('/').map(decodeURIComponent).join('/').toLowerCase();
    if (path === '/lab/_apis/connectiondata')
      return send(200, { authenticatedUser: { id: 'maintainer', providerDisplayName: 'Maintainer' } });
    if (path === '/lab/abc/_apis/wit/workitemtypes') return send(200, { count: 0, value: [] });
    const item = /^\/lab\/abc\/_apis\/wit\/workitems\/(\d+)\/comments$/.exec(path)?.[1];
    if (item === undefined) return send(404, { message: 'not found' });

    if (method === 'POST') {
      const ofPost = (act: string) => act !== 'twice' && act !== 'silent';
      let next = await take(ofPost);
      if (next === 'pause') {
        await new Promise<void>((done) => {
          go = done;
        });
        next = await take(ofPost);
      }
      if (next === 'hold') return;
      if (next === 'drop') return request.socket.destroy();
      if (next?.startsWith('refuse ')) return send(Number(next.slice(7)), { message: 'refused by the fake' });
      const row = add(Number(item), 'maintainer', (JSON.parse(body) as { text: string }).text);
      await save();
      if (next === 'drop-after-write') return request.socket.destroy();
      return send(200, shape(row));
    }
    if (await take((act) => act === 'silent')) return;
    let rows = state.comments.filter((row) => row.workItemId === Number(item)).toReversed();
    if (await take((act) => act === 'twice')) {
      rows = rows.flatMap((row) => [row, row]);
    }
    const from = Number(url.searchParams.get('continuationToken') ?? 0);
    const to = from + Number(url.searchParams.get('$top') ?? 200);
    const comments = rows.slice(from, to).map(shape);
    return send(200, {
      totalCount: rows.length,
      count: comments.length,
      comments,
      ...(to < rows.length ? { continuationToken: String(to) } : {}),
    });
  },
);
await new Promise<void>((done) => api.listen(0, '127.0.0.1', done));

const proxy = createProxy(async (request, response) => {
  const send = (status: number, value: unknown) =>
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(value));
  const at = `${request.method} ${request.url}`;
  const body = await bodyOf(request);
  if (at === 'GET /__fake/comments') return send(200, state.comments);
  if (at === 'GET /__fake/requests') return send(200, requests);
  if (at === 'POST /__fake/next') {
    if (!/^(refuse \d{3}|drop|drop-after-write|hold|pause|twice|silent)$/.test(body))
      return send(400, { message: 'unknown act' });
    state.next.push(body);
    await save();
    return send(200, state.next);
  }
  if (at === 'POST /__fake/go') {
    go();
    return send(200, {});
  }
  if (at === 'POST /__fake/delete') {
    const row = state.comments.find(({ id }) => id === Number(body));
    if (!row) return send(400, { message: 'unknown comment' });
    row.isDeleted = true;
    await save();
    return send(200, shape(row));
  }
  if (at === 'POST /__fake/comment') {
    const { item, by, text, editor, format } = JSON.parse(body) as Partial<Record<string, string>>;
    if (!Number(item) || !accounts.includes(by ?? '') || typeof text !== 'string')
      return send(400, { message: 'item, by, and text are required' });
    const row = add(Number(item), by as string, text, format, editor);
    await save();
    return send(200, shape(row));
  }
  return send(403, { message: 'the fake reaches no other host' });
});
proxy.on('connect', (request, socket, head) => {
  if (request.url !== 'dev.azure.com:443') {
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    return;
  }
  const upstream = connect((api.address() as AddressInfo).port, '127.0.0.1', () => {
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
});
await new Promise<void>((done) => proxy.listen(Number(Bun.argv[3] ?? 0), '127.0.0.1', done));
console.log(JSON.stringify({ proxy: `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`, ca: cert }));
