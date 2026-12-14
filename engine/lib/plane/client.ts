import { z } from 'zod';
import { type PlaneProject, printable } from '../config/core.ts';
import { TrackerError } from '../tracker/tracker.ts';

export const limits = {
  parallel: 4,
  timeoutMs: 30_000,
  uploadMs: 120_000,
  attempts: 5,
  waitMs: 60_000,
  maxWaitMs: 120_000,
  page: 100,
} as const;

export type Transport = Readonly<{
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
}>;

export type PlaneClient = Readonly<{
  get<T>(path: string, schema: z.ZodType<T>): Promise<T>;
  getPublic<T>(path: string, schema: z.ZodType<T>): Promise<T>;
  list<T>(path: string, schema: z.ZodType<T>, query?: Readonly<Record<string, string>>): Promise<T[]>;
  create<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T>;
  patch(path: string, body: unknown): Promise<void>;
  upload(url: string, fields: Readonly<Record<string, string>>, file: File): Promise<void>;
  stderr(): string;
}>;

export class PlaneError extends TrackerError {
  readonly status: number | null;

  constructor(message: string, failure: ConstructorParameters<typeof TrackerError>[1], status: number | null) {
    super(message, failure);
    this.status = status;
  }
}

type Call = Readonly<{ act: 'read' | 'create' | 'patch' | 'upload'; url: string; init: RequestInit }>;
type Answer = Readonly<{ status: number; text: string }>;

export const serverTextLimit = 300;

const unclearEnd: Readonly<Record<Call['act'], string>> = {
  read: '',
  create: '; the record can exist, so read the current state before you write it again',
  patch: '; the change can be on the server',
  upload: '; the file can be on the server',
};

let openWaits = 0;

export function limitedWait(): string | null {
  return openWaits === 0
    ? null
    : 'the Plane server limits the requests (HTTP 429); set a higher API_KEY_RATE_LIMIT on it';
}

function keyProblem(key: string | undefined): string | null {
  if (!key) return 'the environment variable PLANE_API_KEY is not set';
  return /[^\x21-\x7e]/.test(key) ? 'the environment variable PLANE_API_KEY has a character that no API key has' : null;
}

function waitOf(response: Response): number {
  const after = response.headers.get('Retry-After') ?? '';
  return /^[0-9]+$/.test(after) && Number(after) > 0 ? Number(after) * 1000 : limits.waitMs;
}

export function planeClient(
  place: PlaneProject,
  key: string | undefined,
  transport: Transport,
  signal?: AbortSignal,
): PlaneClient {
  const server = place.url.replace(/\/+$/, '');
  const problem = keyProblem(key);
  const queue: (() => void)[] = [];
  let running = 0;
  let held: Promise<unknown> = Promise.resolve();
  let stderr = '';

  function shown(text: string): string {
    const words = (key ? text.replaceAll(key, '[key]') : text).replace(/\s+/g, ' ').trim();
    return printable(words).slice(0, serverTextLimit);
  }

  function failure(
    call: Call,
    reason: string,
    { refused, status = null, said = '' }: { refused: boolean; status?: number | null; said?: string },
  ): PlaneError {
    const end = !refused ? unclearEnd[call.act] : call.act === 'read' ? '' : '; nothing was written';
    const address = shown(call.url.split('?', 1)[0] ?? '');
    const words = shown(said);
    const line = `Plane: ${call.init.method} ${address}: ${reason}${end}${words && `: ${words}`}`;
    if (call.act === 'read') stderr += `${line}\n`;
    return new PlaneError(
      line,
      {
        text: line,
        stderr: `${line}\n`,
        notFound: status === 404,
        refused,
        uncertain: call.act === 'create' && !refused,
        missing: null,
      },
      status,
    );
  }

  async function inTurn<T>(work: () => Promise<T>): Promise<T> {
    if (running < limits.parallel) running += 1;
    else await new Promise<void>((resolve) => queue.push(resolve));
    try {
      return await work();
    } finally {
      const next = queue.shift();
      if (next) next();
      else running -= 1;
    }
  }

  async function wait(ms: number): Promise<void> {
    openWaits += 1;
    try {
      await transport.sleep(ms, signal);
    } finally {
      openWaits -= 1;
    }
  }

  async function released(): Promise<void> {
    let seen: Promise<unknown>;
    do {
      seen = held;
      await seen;
    } while (seen !== held);
    signal?.throwIfAborted();
  }

  async function request(call: Call): Promise<Answer & { waitMs: number }> {
    const timeoutMs = call.act === 'upload' ? limits.uploadMs : limits.timeoutMs;
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await transport.fetch(call.url, {
        ...call.init,
        redirect: 'manual',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      const text = response.ok ? await response.text() : await response.text().catch(() => '');
      return { status: response.status, text, waitMs: waitOf(response) };
    } catch (error) {
      if (call.act !== 'create') signal?.throwIfAborted();
      const { name, message } = error instanceof Error ? error : new Error(String(error));
      if (name === 'TimeoutError') throw failure(call, `no answer in ${timeoutMs / 1000} seconds`, { refused: false });
      throw failure(call, 'no answer', { refused: false, said: message });
    }
  }

  async function send(call: Call): Promise<Answer> {
    if (problem !== null) throw failure(call, problem, { refused: true });
    return inTurn(async () => {
      for (let attempt = 1; ; attempt += 1) {
        await released();
        const { status, text, waitMs } = await request(call);
        if (status === 429) {
          if (attempt === limits.attempts || waitMs > limits.maxWaitMs)
            throw failure(
              call,
              `HTTP 429: the server limits the requests; set a higher API_KEY_RATE_LIMIT on it, or try again in ${waitMs / 1000} seconds`,
              { refused: true, status },
            );
          held = Promise.all([held, wait(waitMs)]);
          continue;
        }
        if (status >= 200 && status < 300) return { status, text };
        if (status >= 300 && status < 400)
          throw failure(call, `HTTP ${status}: a redirect, and the client follows none; use the final address`, {
            refused: false,
            status,
          });
        throw failure(call, `HTTP ${status}`, {
          refused: status >= 400 && status < 500,
          status,
          said: text,
        });
      }
    });
  }

  function parsed<T>(call: Call, { status, text }: Answer, schema: z.ZodType<T>): T {
    const malformed = (said = '') =>
      failure(call, `HTTP ${status}: the answer is not JSON of Plane`, { refused: false, status, said });
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw malformed();
    }
    const result = schema.safeParse(raw);
    if (!result.success) throw malformed(z.prettifyError(result.error));
    return result.data;
  }

  function api(act: 'read' | 'create' | 'patch', path: string, body?: unknown): Call {
    const method = { read: 'GET', create: 'POST', patch: 'PATCH' }[act];
    const headers = { 'X-Api-Key': key ?? '' };
    return {
      act,
      url: `${server}/api/v1/${path}`,
      init:
        act === 'read'
          ? { method, headers }
          : { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    };
  }

  async function exchange<T>(call: Call, schema: z.ZodType<T>): Promise<T> {
    return parsed(call, await send(call), schema);
  }

  return {
    get: (path, schema) => exchange(api('read', path), schema),
    getPublic: (path, schema) => exchange({ act: 'read', url: `${server}/${path}`, init: { method: 'GET' } }, schema),
    async list<T>(path: string, schema: z.ZodType<T>, query: Readonly<Record<string, string>> = {}) {
      const page = z.object({ results: z.array(schema), next_cursor: z.string(), next_page_results: z.boolean() });
      const rows: T[] = [];
      let cursor: string | null = null;
      do {
        const search = new URLSearchParams({
          ...query,
          per_page: String(limits.page),
          ...(cursor === null ? {} : { cursor }),
        });
        const answer: z.output<typeof page> = await exchange(api('read', `${path}?${search}`), page);
        rows.push(...answer.results);
        cursor = answer.next_page_results ? answer.next_cursor : null;
      } while (cursor !== null);
      return rows;
    },
    create: (path, body, schema) => exchange(api('create', path, body), schema),
    async patch(path, body) {
      const call = api('patch', path, body);
      const answer = await send(call);
      if (answer.status !== 204) parsed(call, answer, z.unknown());
    },
    async upload(url, fields, file) {
      const form = new FormData();
      for (const [name, value] of Object.entries(fields)) form.append(name, value);
      form.append('file', file);
      await send({ act: 'upload', url, init: { method: 'POST', body: form } });
    },
    stderr: () => stderr,
  };
}
