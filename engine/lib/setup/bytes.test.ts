import { expect, test } from 'bun:test';
import { decodeWiring, encodeWiring } from './bytes.ts';
import { managedInstructions, topPath } from './wiring.ts';

const hex = (text: string) => Buffer.from(text, 'hex');
const through = (source: Buffer) =>
  encodeWiring('AGENTS.md', '', managedInstructions('AGENTS.md', decodeWiring('AGENTS.md', '', source)));
const block = Buffer.from(managedInstructions('AGENTS.md', ''));

test('an appended block keeps the bytes before it', () => {
  const prefix = hex('2320436166e90a');
  expect(through(prefix)).toEqual(Buffer.concat([prefix, Buffer.from('\n'), block]));
});

test('a refreshed block keeps the bytes after it', () => {
  const suffix = hex('53756666697820ff0a');
  const old = Buffer.from('<!-- CELETIS:START -->\nold\n<!-- CELETIS:END -->\n');
  expect(through(Buffer.concat([old, suffix]))).toEqual(Buffer.concat([block, suffix]));
});

test('each byte file keeps all 256 byte values', () => {
  const all = Buffer.from(Array.from({ length: 256 }, (_, byte) => byte));
  const files = ['AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md', '.gitignore', '.gitattributes'].map(
    (path) => [path, ''] as const,
  );
  for (const [path, folder] of [...files, [topPath('apps/web'), 'apps/web'] as const])
    expect(encodeWiring(path, folder, decodeWiring(path, folder, all))).toEqual(all);
});

test('another file is UTF-8 text', () => {
  const bytes = Buffer.from('é€');
  expect(decodeWiring('.claude/settings.json', '', bytes)).toBe('é€');
  expect(encodeWiring('.claude/settings.json', '', 'é€')).toEqual(bytes);
});
