import { describe, expect, test } from 'bun:test';
import type { ChannelEntry } from '../config/core.ts';
import { azureSetup } from './azure.ts';
import { ChannelError, type ChannelTransport, channelOf } from './channel.ts';

const entry: ChannelEntry = { kind: 'azure-boards', url: 'https://dev.azure.com/lab/ABC', name: 'Test' };
const item = 'https://dev.azure.com/lab/ABC/_workitems/edit/1';
const key = 'secret-token';
const basic = btoa(`:${key}`);

type Call = { url: string; init: RequestInit };
type Answer = (url: string) => Response | Promise<Response>;

function transportOf(answer: Answer) {
  const calls: Call[] = [];
  const clock = { at: 1000 };
  const transport: ChannelTransport = {
    fetch: async (url, init) => {
      calls.push({ url, init });
      return answer(url);
    },
    now: () => clock.at,
  };
  return { calls, clock, transport };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });
const row = (id: number, text = 'hi', format = 'markdown') => ({
  id,
  text,
  format,
  createdDate: new Date(Date.UTC(2026, 0, 1, 0, id)).toISOString(),
  createdBy: { id: 'a' },
  modifiedBy: { id: 'b' },
});
const rejected = async (work: Promise<unknown>) => {
  const error = await work.then(
    () => null,
    (error: unknown) => error,
  );
  expect(error).toBeInstanceOf(ChannelError);
  return error as ChannelError;
};

const failures: [string, Answer][] = [
  ['302', () => new Response('<html>', { status: 302, headers: { location: 'https://x.test' } })],
  ['500', () => json({ message: 'x' }, 500)],
  [
    'a timeout',
    () => {
      throw new DOMException('timed out', 'TimeoutError');
    },
  ],
  [
    'a lost connection',
    () => {
      throw new Error('socket closed');
    },
  ],
  ['a page of HTML', () => new Response('<html>sign in</html>')],
];

describe('post', () => {
  test.each<[string, Answer]>([400, 404, 429].map((status) => [String(status), () => json({ message: 'no' }, status)]))(
    'at %s is refused',
    async (_name, answer) => {
      const error = await rejected(channelOf(entry, key, transportOf(answer).transport).post(item, null, 't'));
      expect(error.end).toBe('refused');
      expect(error.message).toContain('nothing was written');
    },
  );

  test.each(failures)('at %s is unclear', async (_name, answer) => {
    const error = await rejected(channelOf(entry, key, transportOf(answer).transport).post(item, null, 't'));
    expect(error.end).toBe('unclear');
    expect(error.message).toContain('read the comments before');
  });

  test('writes the mention as its own first line and converts the answer back', async () => {
    const { calls, transport } = transportOf(() => json(row(7, '@<me>\n\na &lt; b &amp;amp; c &amp; d')));
    const comment = await channelOf(entry, key, transport).post(item, 'me', 'a < b &amp; c & d');
    expect(JSON.parse(calls[0]?.init.body as string)).toEqual({ text: '@<me>\n\na < b &amp; c & d' });
    expect(comment).toEqual({
      id: 7,
      at: row(7).createdDate,
      author: 'a',
      editor: 'b',
      text: '@<me>\n\na < b &amp; c & d',
    });
    expect(calls[0]?.url).toBe(
      'https://dev.azure.com/lab/ABC/_apis/wit/workItems/1/comments?format=markdown&api-version=7.1-preview.4',
    );
    expect(calls[0]?.init.redirect).toBe('manual');
    expect(new Headers(calls[0]?.init.headers).get('Authorization')).toBe(`Basic ${basic}`);
  });

  test('sends no request for a work item of another project', async () => {
    const { calls, transport } = transportOf(() => json(row(1)));
    const other = 'https://dev.azure.com/lab/XYZ/_workitems/edit/1';
    expect((await rejected(channelOf(entry, key, transport).post(other, null, 't'))).end).toBe('refused');
    expect(calls).toHaveLength(0);
  });
});

describe('a read', () => {
  test.each<[string, Answer]>([
    failures[0] as [string, Answer],
    ['401', () => json({}, 401)],
    ['a page of HTML', () => new Response('<html>sign in</html>')],
  ])('at %s is refused', async (_name, answer) => {
    const error = await rejected(channelOf(entry, key, transportOf(answer).transport).list(item, null));
    expect(error.end).toBe('refused');
  });

  test.each<[string, Answer]>([
    failures[2] as [string, Answer],
    failures[3] as [string, Answer],
    ...[429, 500, 503].map((status): [string, Answer] => [String(status), () => json({}, status)]),
  ])('at %s is unclear', async (_name, answer) => {
    const error = await rejected(channelOf(entry, key, transportOf(answer).transport).list(item, null));
    expect(error.end).toBe('unclear');
  });

  test('that the client holds back for a Retry-After is unclear', async () => {
    const { calls, transport } = transportOf(() => json({ comments: [] }, 200, { 'Retry-After': '20' }));
    const channel = channelOf(entry, key, transport);
    await channel.list(item, null);
    const error = await rejected(channel.list(item, null));
    expect(error.end).toBe('unclear');
    expect(error.message).toContain('20 seconds');
    expect(calls).toHaveLength(1);
  });

  test.each([
    ['a &gt; b', 'a > b'],
    ['&quot;a&quot;', '"a"'],
    ['&#39;a&#39;', "'a'"],
    ['&amp;gt;', '&gt;'],
  ])('converts %s back', async (sent, typed) => {
    const { transport } = transportOf(() => json({ comments: [row(1, sent)] }));
    const [comment] = await channelOf(entry, key, transport).list(item, null);
    expect(comment?.text).toBe(typed);
  });

  test('hides the key and its Base64 form', async () => {
    const { transport } = transportOf(() => new Response(`bad ${key} Basic ${basic}`, { status: 401 }));
    const error = await rejected(channelOf(entry, key, transport).account());
    expect(error.message).toContain('401');
    expect(error.message).not.toContain(key);
    expect(error.message).not.toContain(basic);
  });

  test.each([undefined, '', 'a b'])('with the key %p sends nothing', async (bad) => {
    const { calls, transport } = transportOf(() => json({}));
    const error = await rejected(channelOf(entry, bad, transport).account());
    expect(error.end).toBe('refused');
    expect(error.message).toContain('AZURE_DEVOPS_EXT_PAT');
    expect(calls).toHaveLength(0);
  });

  test('stops at the Retry-After of an answer with HTTP 200', async () => {
    const { calls, clock, transport } = transportOf(() =>
      json({ authenticatedUser: { id: 'me' } }, 200, { 'Retry-After': '20' }),
    );
    const channel = channelOf(entry, key, transport);
    expect(await channel.account()).toBe('me');
    clock.at += 5000;
    const error = await rejected(channel.post(item, null, 't'));
    expect([error.end, error.wait]).toEqual(['refused', 15_000]);
    expect(error.message).toContain('15 seconds; nothing was written');
    expect(calls).toHaveLength(1);
    clock.at += 15_000;
    await channel.account();
    expect(calls).toHaveLength(2);
  });

  test('stops at the first page with a comment older than since, oldest first, with no deleted one', async () => {
    const rows = Array.from({ length: 120 }, (_, i) => row(120 - i));
    rows[1] = { ...row(119), isDeleted: true } as ReturnType<typeof row>;
    const { calls, transport } = transportOf((url) => {
      const at = Number(new URL(url).searchParams.get('continuationToken') ?? 0);
      return json({
        comments: rows.slice(at, at + 50),
        ...(at + 50 < rows.length ? { continuationToken: String(at + 50) } : {}),
      });
    });
    const found = await channelOf(entry, key, transport).list(item, row(30).createdDate);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toContain('$top=50&order=desc');
    expect(found.map(({ id }) => id)).toEqual(Array.from({ length: 91 }, (_, i) => i + 30).filter((id) => id !== 119));
  });

  test('reads an html comment as Markdown', async () => {
    const { transport } = transportOf(() =>
      json({ comments: [row(1, '<p><strong>yes</strong> a &lt; b</p>', 'html')] }),
    );
    const [comment] = await channelOf(entry, key, transport).list(item, null);
    expect(comment?.text).toBe('**yes** a < b');
  });
});

describe('the reads of setup', () => {
  test('gives the account with its name', async () => {
    const { transport } = transportOf(() => json({ authenticatedUser: { id: 'me', providerDisplayName: 'Me' } }));
    expect(await azureSetup(entry, key, transport).account()).toEqual({ id: 'me', name: 'Me' });
  });

  test('reads the project of the entry', async () => {
    const { calls, transport } = transportOf(() => json({ count: 0, value: [] }));
    await azureSetup(entry, key, transport).project();
    expect(calls[0]?.url).toBe('https://dev.azure.com/lab/ABC/_apis/wit/workitemtypes?api-version=7.1');
  });
});
