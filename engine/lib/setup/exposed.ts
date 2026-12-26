import { printable } from '../config/core.ts';
import type { SetupRecord } from './record.ts';
import { hasLine } from './wiring.ts';

export const folderExclude = (folder: string, line: string): string =>
  folder && line.replace(/\/$/, '').includes('/')
    ? `${folder.replace(/[\\*?[]/g, '\\$&')}/${line.replace(/^\//, '')}`
    : line;

export const retiredIgnores = (record: SetupRecord, gitignore: string, kept: readonly string[]): string[] =>
  (record.entries['.gitignore'] ?? []).filter(
    (entry): entry is string => typeof entry === 'string' && !kept.includes(entry) && hasLine(gitignore, entry),
  );

export function exposedFiles(before: string, after: string): string[] {
  const seen = new Set(before.split('\0'));
  return after.split('\0').filter((path) => path && !seen.has(path));
}

export const parentFolders = (paths: readonly string[]): string[] => [
  ...new Set(
    paths.flatMap((path) => {
      const parts = path.split('/').filter(Boolean);
      return parts.map((_, depth) => parts.slice(0, depth).join('/'));
    }),
  ),
];

export const withoutLines = (text: string, gone: readonly string[]): string =>
  text
    .split('\n')
    .filter((line) => !gone.some((entry) => hasLine(line, entry)))
    .join('\n');

export const exposedRefusal = (retired: readonly string[], files: readonly string[]): string =>
  [
    `git shows these untracked files when setup removes its old lines of .gitignore (${retired.join(' ')}):`,
    ...files.map((path) => `  ${printable(path)}`),
    'Move or delete them in the main checkout, then run setup again; follow https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md#move-the-old-working-files (plugins/celetis/docs/setup.md, "Move the old working files")',
  ].join('\n');
