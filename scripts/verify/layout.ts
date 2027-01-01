import { posix } from 'node:path';
import { unitTests } from './roles.ts';

export function checkLayout(paths: readonly string[]): string[] {
  const errors: string[] = [];
  const tests = unitTests(paths);
  const folders = new Map<string, Map<string, string[]>>();
  for (const path of paths) {
    if (tests.has(path)) continue;
    const folder = posix.dirname(path);
    if (folder === 'engine/lib')
      errors.push(`${path}: A file sits directly in engine/lib/; move it into a feature folder (rule 1, ADR-0114).`);
    if (!/^engine\/(?:lib|board)\/.+\.tsx?$/.test(path)) continue;
    const word = posix.basename(path).split(/-|\.tsx?$/)[0] ?? '';
    const words = folders.get(folder) ?? new Map<string, string[]>();
    words.set(word, [...(words.get(word) ?? []), path]);
    folders.set(folder, words);
  }
  for (const words of folders.values())
    for (const [word, group] of words)
      if (group.length > 1)
        errors.push(
          `${group.join(', ')}: These files of one folder share the first word ${word}; give them a folder of their own (rule 5, ADR-0114).`,
        );
  return errors;
}
