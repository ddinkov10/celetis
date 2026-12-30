import { expect, test } from 'bun:test';
import type { ChannelTransport } from '../channel/channel.ts';
import type { ChannelEntry } from '../config/core.ts';
import { readChannels } from './channel.ts';

const entries: ChannelEntry[] = [
  { kind: 'azure-boards', url: 'https://dev.azure.com/lab/ABC', name: 'Alpha' },
  { kind: 'azure-boards', url: 'https://dev.azure.com/lab/XYZ', name: 'Xray', account: 'other' },
];
const transport = (answer: (url: string) => Response): ChannelTransport => ({
  fetch: async (url) => answer(url),
  now: () => 0,
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const good = (name: string) => (url: string) => {
  if (url.includes('connectionData')) return json({ authenticatedUser: { id: 'me', providerDisplayName: name } });
  return url.includes('/XYZ/') ? json({ message: 'none' }, 404) : json({ value: [] });
};
const accounts = ['setup: channel: Alpha: account of the key', 'setup: channel: Xray: account other'];

test('prints the accounts and names the project that the key cannot see', async () => {
  const report = await readChannels(entries, 'k', transport(good('Me')));
  expect(report.lines).toEqual(['setup: channel: account of the key: me', ...accounts]);
  expect(report.findings).toEqual([expect.objectContaining({ kind: 'optional', subject: 'channel Xray' })]);
  expect(report.findings[0]?.cause).toStartWith('cannot read its project: ');
});

test.each<[string, string | undefined, (url: string) => Response, string]>([
  ['no key', undefined, () => json({}), 'AZURE_DEVOPS_EXT_PAT is not set'],
  ['a wrong key', 'k', () => new Response('<html>', { status: 302 }), 'HTTP 302'],
])('%s is one optional finding', async (_name, key, answer, part) => {
  const report = await readChannels(entries, key, transport(answer));
  expect(report.lines).toEqual(accounts);
  expect(report.findings).toEqual([expect.objectContaining({ kind: 'optional', subject: 'channels' })]);
  expect(report.findings[0]?.cause).toContain(part);
});

test('an account with no name is an optional finding', async () => {
  const report = await readChannels(entries.slice(0, 1), 'k', transport(good('')));
  expect(report.lines[0]).toBe('setup: channel: account of the key: me');
  expect(report.findings).toEqual([expect.objectContaining({ kind: 'optional', subject: 'channels' })]);
  expect(report.findings[0]?.cause).toContain('no name');
});
