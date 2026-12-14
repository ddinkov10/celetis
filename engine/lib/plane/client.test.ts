import { beforeEach, expect, spyOn, test } from 'bun:test';
import { z } from 'zod';
import { TrackerError } from '../tracker/tracker.ts';
import { limitedWait, limits, type PlaneClient, planeClient } from './client.ts';

type Reply = Response | Error;
type Call = Readonly<{ url: string; init: RequestInit }>;

const key = 'secret-key';
const item = z.object({ id: z.string() });
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });
const busy = (after?: string) => json(429, { detail: 'slow' }, after === undefined ? {} : { 'Retry-After': after });
const html = (status: number) => new Response('<html>Sign in</html>', { status });

let calls: Call[];
let waits: number[];
let replies: Reply[];

beforeEach(() => {
  calls = [];
  waits = [];
  replies = [];
});

function client(
  given: {
    url?: string;
    key?: string | undefined;
    signal?: AbortSignal;
    fetch?: (url: string, init: RequestInit) => Promise<Response>;
    sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  } = {},
): PlaneClient {
  return planeClient(
    { url: given.url ?? 'http://h', workspace: 'w', project: 'ABC' },
    'key' in given ? given.key : key,
    {
      fetch: async (url, init) => {
        calls.push({ url, init });
        if (given.fetch) return given.fetch(url, init);
        const reply = replies.shift() ?? json(200, { id: 'a' });
        if (reply instanceof Error) throw reply;
        return reply;
      },
      sleep:
        given.sleep ??
        (async (ms) => {
          waits.push(ms);
        }),
    },
    given.signal,
  );
}

async function failure(act: Promise<unknown>): Promise<TrackerError> {
  const error = await act.then(
    () => null,
    (thrown: unknown) => thrown,
  );
  if (!(error instanceof TrackerError)) throw new Error(`need a TrackerError, got ${error}`);
  return error;
}

const untilAbort = ({ signal }: RequestInit) =>
  new Promise<never>((_resolve, reject) => {
    if (signal) signal.addEventListener('abort', () => reject(signal.reason));
    else reject(new Error('the call got no signal'));
  });

const header = (call: Call | undefined, name: string) => new Headers(call?.init.headers).get(name);

test('no key: no request, and the line names the variable', async () => {
  for (const missing of [undefined, '']) {
    const plane = client({ key: missing });
    const error = await failure(plane.get('users/me/', z.any()));
    expect(error.message).toContain('PLANE_API_KEY');
    expect(error.refused).toBe(true);
    expect(plane.stderr()).toBe(`${error.message}\n`);
  }
  expect(calls).toEqual([]);
});

test('a key that no header can carry: no request, so a create wrote nothing', async () => {
  const error = await failure(client({ key: 'secret\nkey' }).create('labels/', {}, item));
  expect(error.message).toContain('PLANE_API_KEY');
  expect(error.message).toContain('nothing was written');
  expect(error.message).not.toContain('secret');
  expect(error).toMatchObject({ refused: true, uncertain: false });
  expect(calls).toEqual([]);
});

test('an end slash and a sub-path', async () => {
  await client({ url: 'http://h/plane/' }).get('users/me/', z.any());
  expect(calls[0]?.url).toBe('http://h/plane/api/v1/users/me/');
});

test('a public read goes under the URL of the server, and holds no key', async () => {
  expect(await client({ url: 'http://h/plane/' }).getPublic('api/instances/', item)).toEqual({ id: 'a' });
  expect(calls.map(({ url }) => url)).toEqual(['http://h/plane/api/instances/']);
  expect(JSON.stringify(calls[0]?.init)).not.toContain(key);
  expect(header(calls[0], 'X-Api-Key')).toBeNull();
  expect(calls[0]?.init.redirect).toBe('manual');
});

test('a create sends the key and the body, and gives the parsed answer', async () => {
  replies = [json(201, { id: 'a', more: 1 })];
  expect(await client().create('labels/', { name: 'x' }, item)).toEqual({ id: 'a' });
  expect(calls).toHaveLength(1);
  expect(calls[0]?.init.method).toBe('POST');
  expect(header(calls[0], 'X-Api-Key')).toBe(key);
  expect(header(calls[0], 'Content-Type')).toBe('application/json');
  expect(calls[0]?.init.body).toBe('{"name":"x"}');
});

test('a redirect is an error, and no second request gets the key', async () => {
  replies = [new Response(null, { status: 302, headers: { Location: 'http://other/' } })];
  const error = await failure(client().get('users/me/', z.any()));
  expect(calls).toHaveLength(1);
  expect(calls[0]?.init.redirect).toBe('manual');
  expect(error.message).toContain('http://h');
  expect(error.message).toContain('redirect');
  expect(error.refused).toBe(false);
});

test('a list follows the cursor', async () => {
  replies = [
    json(200, { results: [{ id: 'a' }, { id: 'b' }], next_cursor: '100:1:0', next_page_results: true }),
    json(200, { results: [{ id: 'c' }], next_cursor: '100:2:0', next_page_results: false }),
  ];
  const rows = await client().list('projects/p/work-items/', item, { order_by: 'sequence_id' });
  expect(rows.map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  const queries = calls.map(({ url }) => Object.fromEntries(new URL(url).searchParams));
  expect(queries).toEqual([
    { order_by: 'sequence_id', per_page: '100' },
    { order_by: 'sequence_id', per_page: '100', cursor: '100:1:0' },
  ]);
});

test('429 waits for Retry-After and sends again', async () => {
  replies = [busy('7'), json(201, { id: 'a' })];
  expect(await client().create('labels/', { name: 'x' }, item)).toEqual({ id: 'a' });
  expect(waits).toEqual([7000]);
  expect(calls.map(({ init }) => init.body)).toEqual(['{"name":"x"}', '{"name":"x"}']);
});

test.each([undefined, 'soon', '0', '-5', '1.5'])('429 with Retry-After %p waits 60 seconds', async (after) => {
  replies = [busy(after)];
  await client().get('users/me/', item);
  expect(waits).toEqual([60_000]);
});

test('five 429 answers stop', async () => {
  replies = Array.from({ length: 6 }, () => busy('1'));
  const error = await failure(client().create('labels/', {}, item));
  expect(calls).toHaveLength(5);
  expect(waits).toHaveLength(4);
  expect(error).toMatchObject({ refused: true, uncertain: false });
  expect(error.message).toContain('API_KEY_RATE_LIMIT');
  expect(error.message).toContain('nothing was written');
});

test('a wait over 120 seconds stops at once', async () => {
  replies = [busy('121')];
  const error = await failure(client().get('users/me/', item));
  expect(calls).toHaveLength(1);
  expect(waits).toEqual([]);
  expect(error.message).toContain('API_KEY_RATE_LIMIT');
});

test('one wait holds each later request of the same client', async () => {
  const wait = Promise.withResolvers<void>();
  const plane = client({ sleep: () => wait.promise });
  replies = [busy('7')];
  const first = plane.get('a/', item);
  await Bun.sleep(0);
  const later = plane.get('b/', item);
  await Bun.sleep(0);
  expect(calls).toHaveLength(1);
  wait.resolve();
  await Promise.all([first, later]);
  expect(calls.map(({ url }) => url.slice(-3)).sort()).toEqual(['/a/', '/a/', '/b/']);
});

test('4xx of a create: nothing was written', async () => {
  replies = [json(400, { name: ['this name is too long'] })];
  const error = await failure(client().create('labels/', {}, item));
  expect(calls).toHaveLength(1);
  expect(error).toMatchObject({ refused: true, uncertain: false, notFound: false });
  expect(error.message).toContain('HTTP 400');
  expect(error.message).toContain('nothing was written');
  expect(error.message).toContain('this name is too long');
});

test('the text of the server is printable and stops after 300 characters', async () => {
  replies = [new Response(`\x1b[31m${'x'.repeat(400)}`, { status: 400 })];
  const { message } = await failure(client().create('labels/', {}, item));
  expect(message).not.toContain('\x1b');
  expect(message).toContain('x'.repeat(250));
  expect(message).not.toContain('x'.repeat(300));
});

test('the upload address of the server is printable and stops after 300 characters', async () => {
  replies = [new Response('', { status: 403 })];
  const url = `http://h/\x1b[31m${'x'.repeat(400)}?a=1\nsignature=s1`;
  const { message } = await failure(client().upload(url, {}, new File(['hi'], 'a.png')));
  expect(message).not.toContain('\x1b');
  expect(message).toContain('x'.repeat(250));
  expect(message).not.toContain('x'.repeat(300));
  expect(message).not.toContain('s1');
  expect(message).toContain(': HTTP 403; nothing was written');
});

const unclear: Record<string, () => Reply> = {
  '500': () => json(500, { error: 'broken' }),
  timeout: () => new DOMException('The operation timed out.', 'TimeoutError'),
  reset: () => new TypeError('The socket connection was closed unexpectedly'),
  '302': () => new Response(null, { status: 302 }),
  '201 with HTML': () => html(201),
  '201 with other JSON': () => json(201, { id: 5 }),
  '201 with a broken body': () =>
    new Response(new ReadableStream({ start: (stream) => stream.error(new Error('reset')) }), { status: 201 }),
};

test.each(Object.keys(unclear))('%s of a create can exist', async (name) => {
  replies = [(unclear[name] as () => Reply)()];
  const plane = client();
  const error = await failure(plane.create('labels/', {}, item));
  expect(calls).toHaveLength(1);
  expect(error).toMatchObject({ refused: false, uncertain: true });
  expect(error.message).toContain('can exist');
  expect(error.message).toContain('read');
  expect(error.message).not.toContain('nothing was written');
  expect(plane.stderr()).toBe('');
});

test('an abort during a create can exist, and an abort before it sends nothing', async () => {
  const abort = new AbortController();
  const plane = client({
    signal: abort.signal,
    fetch: (_url, init) => {
      const end = untilAbort(init);
      abort.abort(new Error('stop'));
      return end;
    },
  });
  const error = await failure(plane.create('labels/', {}, item));
  expect(error).toMatchObject({ refused: false, uncertain: true });
  expect(error.message).toEndWith(': stop');
  expect(await plane.create('labels/', {}, item).catch((error: unknown) => error)).toBe(abort.signal.reason);
  expect(calls).toHaveLength(1);
});

test.each([
  ['an API call', 30_000, (plane: PlaneClient) => plane.get('a/', item)],
  ['an upload', 120_000, (plane: PlaneClient) => plane.upload('http://files/u', {}, new File(['hi'], 'a.png'))],
] as const)('%s stops after %i ms', async (_name, ms, act) => {
  const timeout = spyOn(AbortSignal, 'timeout');
  try {
    for (const signal of [undefined, new AbortController().signal]) {
      const clock = new AbortController();
      timeout.mockReset().mockReturnValue(clock.signal);
      const plane = client({
        signal,
        fetch: (_url, init) => {
          const end = untilAbort(init);
          clock.abort(new DOMException('The operation timed out.', 'TimeoutError'));
          return end;
        },
      });
      const error = await failure(act(plane));
      expect(timeout.mock.calls).toEqual([[ms]]);
      expect(error.message).toContain(`no answer in ${ms / 1000} seconds`);
    }
  } finally {
    timeout.mockRestore();
  }
});

test('a patch takes 204 and JSON, and refuses a sign-in page', async () => {
  replies = [new Response(null, { status: 204 }), json(200, { id: 'a' }), html(200)];
  const plane = client();
  await plane.patch('a/', { name: 'x' });
  await plane.patch('a/', { name: 'x' });
  expect((await failure(plane.patch('a/', { name: 'x' }))).message).toContain('is not JSON of Plane');
  expect(calls[0]?.init.method).toBe('PATCH');
});

test('500 of a patch is not uncertain', async () => {
  replies = [json(500, {})];
  const error = await failure(client().patch('a/', {}));
  expect(calls).toHaveLength(1);
  expect(error).toMatchObject({ refused: false, uncertain: false });
  expect(error.message).not.toContain('nothing was written');
});

test('200 with HTML names the address', async () => {
  replies = [html(200)];
  const plane = client();
  const error = await failure(plane.get('users/me/', item));
  expect(error.message).toContain('http://h');
  expect(error.message).toContain('is not JSON of Plane');
  expect(plane.stderr()).toBe(`${error.message}\n`);
});

test('404 is notFound', async () => {
  replies = [json(404, {}), json(403, {})];
  expect(await failure(client().get('a/', item))).toMatchObject({ notFound: true, refused: true, uncertain: false });
  expect(await failure(client().get('a/', item))).toMatchObject({ notFound: false, refused: true });
});

test('at most four requests run at the same time', async () => {
  let open = 0;
  let most = 0;
  const plane = client({
    fetch: async () => {
      open += 1;
      most = Math.max(most, open);
      await Bun.sleep(1);
      open -= 1;
      return json(200, { id: 'a' });
    },
  });
  const rows = await Promise.all(Array.from({ length: 10 }, () => plane.get('a/', item)));
  expect(rows).toHaveLength(10);
  expect(most).toBe(limits.parallel);
});

test('an upload has no key', async () => {
  replies = [new Response(null, { status: 204 })];
  const file = new File(['hi'], 'a.png', { type: 'image/png' });
  await client().upload('http://files/uploads', { key: 'w/a.png', policy: 'p' }, file);
  const [call] = calls;
  expect(call?.url).toBe('http://files/uploads');
  expect(call?.init.redirect).toBe('manual');
  expect(header(call, 'X-Api-Key')).toBeNull();
  const form = call?.init.body as FormData;
  expect([...form.keys()]).toEqual(['key', 'policy', 'file']);
  expect(await (form.get('file') as File).text()).toBe('hi');
});

test('a failed upload is no uncertain create, and its line has no query', async () => {
  replies = [new Response('denied', { status: 403 }), new Response('', { status: 503 })];
  const file = new File(['hi'], 'a.png');
  const refused = await failure(client().upload('http://files/u?signature=s1', {}, file));
  expect(refused).toMatchObject({ refused: true, uncertain: false });
  expect(refused.message).toContain('http://files/u');
  expect(refused.message).not.toContain('s1');
  expect(await failure(client().upload('http://files/u', {}, file))).toMatchObject({
    refused: false,
    uncertain: false,
  });
});

test('limitedWait names the limit only during a 429 wait', async () => {
  const wait = Promise.withResolvers<void>();
  expect(limitedWait()).toBeNull();
  replies = [busy('7')];
  const read = client({ sleep: () => wait.promise }).get('a/', item);
  await Bun.sleep(0);
  expect(limitedWait()).toContain('API_KEY_RATE_LIMIT');
  wait.resolve();
  await read;
  expect(limitedWait()).toBeNull();

  const abort = new AbortController();
  replies = [busy('7')];
  const stopped = client({
    signal: abort.signal,
    sleep: (_ms, signal) =>
      new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason));
      }),
  })
    .get('a/', item)
    .catch((error: unknown) => error);
  await Bun.sleep(0);
  expect(limitedWait()).toContain('API_KEY_RATE_LIMIT');
  abort.abort(new Error('stop'));
  expect(await stopped).toBe(abort.signal.reason);
  expect(limitedWait()).toBeNull();
});

test('no line holds the key', async () => {
  const echo = `the key ${key} is bad`;
  const given: (() => Reply)[] = [
    ...Object.values(unclear),
    () => new Response(echo, { status: 401 }),
    () => new Response(echo, { status: 500 }),
    () => new Error(echo),
    () => busy('121'),
    () => html(200),
  ];
  for (const reply of given) {
    const plane = client();
    const acts = [
      () => plane.get('a/', item),
      () => plane.list('a/', item),
      () => plane.create('a/', {}, item),
      () => plane.patch('a/', {}),
      () => plane.upload('http://files/u', {}, new File(['hi'], 'a.png')),
    ];
    for (const act of acts) {
      replies = [reply()];
      const error: unknown = await act().then(
        () => null,
        (thrown: unknown) => thrown,
      );
      if (error === null) continue;
      if (!(error instanceof TrackerError)) throw error;
      expect(`${error.message}${error.text}${error.stderr}${error.stack}`).not.toContain(key);
    }
    expect(plane.stderr()).not.toBe('');
    expect(plane.stderr()).not.toContain(key);
  }
});
