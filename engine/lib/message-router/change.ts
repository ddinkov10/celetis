import { git } from '../process/git.ts';
import type { IssueKey } from '../tracker/key.ts';
import { subjectKey } from '../workflow/workflow.ts';

export type Hunk = Readonly<{
  path: string;
  from?: string;
  line: number;
  old: readonly string[];
  new: readonly string[];
}>;
export type Change = Readonly<{
  commit: string;
  subject: string;
  issue: IssueKey | null;
  files: readonly string[];
  hunks: readonly Hunk[];
  unread?: boolean;
}>;

export function parseHunks(patch: string, paths: readonly string[]): Hunk[] {
  const lines = patch.split('\n');
  const hunks: Hunk[] = [];
  let section = -1;
  for (let index = 0; index < lines.length; index++) {
    const text = lines[index] ?? '';
    if (text.startsWith('diff --git ')) section++;
    const header = /^@@ -(\d+)(?:,(\d+))? \+\d+(?:,(\d+))? @@/.exec(text);
    if (!header) continue;
    let left = Number(header[2] ?? 1);
    let added = Number(header[3] ?? 1);
    const hunk = { path: paths[section] ?? '', line: Number(header[1]), old: [] as string[], new: [] as string[] };
    // The counts end the hunk: a removed line can look like a file header.
    while ((left > 0 || added > 0) && index + 1 < lines.length) {
      const line = lines[++index] ?? '';
      if (line.startsWith('-')) {
        hunk.old.push(line.slice(1));
        left--;
      } else if (line.startsWith('+')) {
        hunk.new.push(line.slice(1));
        added--;
      }
    }
    hunks.push(hunk);
  }
  return hunks;
}

type Entry = Readonly<{ path: string; from?: string; sections: number }>;

function parseNames(output: string): Entry[] {
  const fields = output.split('\0');
  const entries: Entry[] = [];
  for (let index = 0; fields[index]; ) {
    const status = fields[index++] ?? '';
    const first = fields[index++] ?? '';
    // A type change has two sections in the patch: the removal and the addition.
    if (status.startsWith('R')) entries.push({ path: fields[index++] ?? '', from: first, sections: 1 });
    else entries.push({ path: first, sections: status === 'T' ? 2 : 1 });
  }
  return entries;
}

async function generated(paths: readonly string[], cwd: string, signal?: AbortSignal): Promise<Set<string>> {
  if (paths.length === 0) return new Set();
  const input = paths.map((path) => `${path}\0`).join('');
  const fields = (await git(['check-attr', '-z', '--stdin', 'linguist-generated'], cwd, { input, signal })).split('\0');
  const marked = new Set<string>();
  for (let index = 0; index + 2 < fields.length; index += 3)
    if (fields[index + 2] === 'set' || fields[index + 2] === 'true') marked.add(fields[index] ?? '');
  return marked;
}

export async function readChange(
  commit: string,
  { main, root }: Readonly<{ main: string; root: string }>,
  signal?: AbortSignal,
): Promise<Change> {
  let unread = false;
  const read = async (args: string[]) => {
    try {
      // A landing can remove the lane worktree during the read, and that says nothing about the commit.
      return await git(args, main, { signal });
    } catch (error) {
      if (signal?.aborted) throw error;
      unread = true;
      return '';
    }
  };
  const diff = (...format: string[]) =>
    read(['diff-tree', '-r', '-M', '--no-commit-id', ...format, '--end-of-options', commit]);
  const [subject, names, patch] = await Promise.all([
    read(['log', '-1', '--format=%s', '--end-of-options', commit, '--']),
    diff('--name-status', '-z'),
    diff('-p', '-U0', '--no-color', '--no-ext-diff', '--no-textconv'),
  ]);
  const entries = parseNames(names);
  const marked = await generated(
    entries.map(({ path }) => path),
    root,
    signal,
  );
  const kept = entries.filter(({ path }) => !marked.has(path));
  const from = new Map(kept.flatMap((entry) => (entry.from === undefined ? [] : [[entry.path, entry.from]])));
  const hunks = parseHunks(
    patch,
    entries.flatMap(({ path, sections }) => Array<string>(sections).fill(path)),
  );
  return {
    commit,
    subject,
    issue: subjectKey(subject),
    files: kept.flatMap((entry) => (entry.from === undefined ? [entry.path] : [entry.from, entry.path])),
    hunks: hunks
      .filter(({ path }) => !marked.has(path))
      .map((hunk) => (from.has(hunk.path) ? { ...hunk, from: from.get(hunk.path) } : hunk)),
    unread,
  };
}
