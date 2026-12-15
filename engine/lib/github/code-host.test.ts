import { describe, expect, test } from 'bun:test';
import { githubCodeHost } from './code-host.ts';
import type { Client } from './github.ts';

const sha = 'a'.repeat(40);
const pull = (url: string) => ({
  number: 7,
  html_url: url,
  head: { ref: 'feat/7-x', sha },
  base: { ref: 'main', sha },
  state: 'closed',
  merged_at: '2026-01-01T00:00:00Z',
  body: 'Closes #7',
  merge_commit_sha: sha,
});
const fields = { base: 'main', head: 'feat/7-x', title: 't', body: 'b' };

const hostAnswering = (raw: unknown) =>
  githubCodeHost({
    parsed: (_endpoint: string, parse: () => unknown) => parse(),
    json: (value: string) => JSON.parse(value),
    get: async (_endpoint: string, parse: (raw: unknown) => unknown) => parse(raw),
    getAll: async (_endpoint: string, parse: (raw: unknown) => unknown) => [parse(raw)],
    send: async () => JSON.stringify(raw),
    stderr: () => '',
  } as unknown as Client);

describe('the URL of a PR', () => {
  test('a printable URL is kept', async () => {
    const url = 'https://github.com/o/r/pull/7';
    expect((await hostAnswering(pull(url)).pull(7)).url).toBe(url);
    expect(await hostAnswering({ html_url: url }).createPull(fields)).toBe(url);
  });

  test.each([0x1b, 0x0a, 0x202e])('a URL with the character %i is malformed GitHub data', async (code) => {
    const url = `https://github.com/o/r/pull/7${String.fromCharCode(code)}`;
    await expect(hostAnswering(pull(url)).pull(7)).rejects.toThrow('malformed GitHub data');
    await expect(hostAnswering(pull(url)).pulls({ state: 'open' })).rejects.toThrow('malformed GitHub data');
    await expect(hostAnswering({ html_url: url }).createPull(fields)).rejects.toThrow('malformed GitHub data');
  });
});
