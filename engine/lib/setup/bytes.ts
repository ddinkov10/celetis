import { topPath } from './wiring.ts';

// latin1 maps each byte to one code point and back, so a user's bytes survive a string edit.
const encoding = (path: string, folder: string) =>
  ['AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md', '.gitignore', '.gitattributes'].includes(path) ||
  (folder !== '' && path === topPath(folder))
    ? 'latin1'
    : 'utf8';

export const decodeWiring = (path: string, folder: string, bytes: Buffer): string =>
  bytes.toString(encoding(path, folder));

export const encodeWiring = (path: string, folder: string, text: string): Buffer =>
  Buffer.from(text, encoding(path, folder));
