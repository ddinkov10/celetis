import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import { fetchBranches, originTip } from '../workflow/origin.ts';

export type Capture = Readonly<{ alt: string; name: string; path: string; bytes: Uint8Array }>;

export const capturesBranch = 'celetis/captures';

const attempts = 5;

export const isImage = (name: string) => /\.(png|jpe?g|gif|webp)$/i.test(name);

export function captureLine(
  repository: string,
  commit: string,
  { alt, name, path }: Pick<Capture, 'alt' | 'name' | 'path'>,
): string {
  const text = alt.replace(/\s+/g, ' ').replace(/[!-/:-@[-`{-~]/g, '\\$&');
  const file = path
    .split('/')
    .map((segment) =>
      encodeURIComponent(segment).replace(/[()'!*]/g, (mark) => `%${mark.charCodeAt(0).toString(16).toUpperCase()}`),
    )
    .join('/');
  return `${isImage(name) ? '!' : ''}[${text}](${repository}/blob/${commit}/${file}?raw=true)`;
}

async function git(args: readonly string[], cwd: string, signal?: AbortSignal, input?: string | Uint8Array) {
  const result = await runGit(args, { cwd, signal, input });
  signal?.throwIfAborted();
  if (result.code !== 0)
    throw new HostError(result.stderr.trimEnd() || `git ${args[0]} failed (exit ${result.code})`, exits.blocked);
  return result.stdout.trimEnd();
}

export async function capturePath(n: string, name: string, bytes: Uint8Array, cwd: string): Promise<string> {
  return `${n}/${await git(['hash-object', '--stdin'], cwd, undefined, bytes)}/${name}`;
}

type File = Readonly<{ segments: readonly string[]; blob: string }>;

async function treeWith(
  from: string | null,
  files: readonly File[],
  cwd: string,
  signal?: AbortSignal,
): Promise<string> {
  const listed = from === null ? '' : await git(['ls-tree', '-z', '--full-tree', from], cwd, signal);
  const entries = new Map(
    listed
      .split('\0')
      .filter(Boolean)
      .map((entry) => [entry.slice(entry.indexOf('\t') + 1), entry.slice(0, entry.indexOf('\t'))]),
  );
  const folders = new Map<string, File[]>();
  for (const { segments, blob } of files) {
    const [name = '', ...rest] = segments;
    if (rest.length === 0) entries.set(name, `100644 blob ${blob}`);
    else folders.set(name, [...(folders.get(name) ?? []), { segments: rest, blob }]);
  }
  for (const [name, inside] of folders) {
    const folder = entries.get(name)?.split(' ')[2] ?? null;
    entries.set(name, `040000 tree ${await treeWith(folder, inside, cwd, signal)}`);
  }
  const input = [...entries].map(([name, entry]) => `${entry}\t${name}\0`).join('');
  return git(['mktree', '-z'], cwd, signal, input);
}

export async function storeCaptures(captures: readonly Capture[], cwd: string, signal?: AbortSignal): Promise<string> {
  const files: File[] = [];
  for (const { path, bytes } of captures) {
    const blob = await git(['hash-object', '-w', '--stdin'], cwd, signal, bytes);
    files.push({ segments: path.split('/'), blob });
  }
  let tip = await originTip(capturesBranch, cwd, signal);
  for (let attempt = 1; ; attempt++) {
    if (tip !== null) await fetchBranches([capturesBranch], cwd, signal);
    const tree = await treeWith(tip, files, cwd, signal);
    if (tip !== null && tree === (await git(['rev-parse', `${tip}^{tree}`], cwd, signal))) return tip;
    const parent = tip === null ? [] : ['-p', tip];
    const commit = await git(['commit-tree', '--no-gpg-sign', tree, ...parent, '-m', 'Add captures'], cwd, signal);
    const pushed = await runGit(['push', '-q', 'origin', `${commit}:refs/heads/${capturesBranch}`], { cwd, signal });
    signal?.throwIfAborted();
    if (pushed.code === 0) return commit;
    const next = await originTip(capturesBranch, cwd, signal);
    if (next === commit) return commit;
    if (next === tip || attempt === attempts)
      throw new HostError(pushed.stderr.trimEnd() || `git push failed (exit ${pushed.code})`, exits.blocked);
    tip = next;
  }
}
