import { run } from '../../engine/lib/process/process.ts';
import { baselineFile, exceptionsFile } from '../../engine/lib/release/baseline.ts';

const noMergeBase =
  'verify: sentences: origin/HEAD or the merge base of HEAD and origin/HEAD is missing; run git remote set-head origin --auto, then run the gate again';

export async function baseTexts(root: string): Promise<ReadonlyMap<string, string> | string> {
  const merged = await run('git', ['merge-base', 'HEAD', 'origin/HEAD'], { cwd: root });
  const base = merged.stdout.trim();
  if (merged.code || !base) return noMergeBase;
  const listed = await run('git', ['ls-tree', '-r', '-z', base], { cwd: root });
  if (listed.code) throw new Error(listed.stderr);
  const blobs = new Map<string, string[]>();
  for (const entry of listed.stdout.split('\0')) {
    const [, sha, path] = /^\d+ blob ([0-9a-f]+)\t(.+)$/s.exec(entry) ?? [];
    if (sha && path && (path.endsWith('.md') || path === baselineFile || path === exceptionsFile))
      blobs.set(sha, [...(blobs.get(sha) ?? []), path]);
  }
  const shas = [...blobs.keys()];
  const batch = await run('git', ['cat-file', '--batch'], {
    cwd: root,
    input: shas.map((sha) => `${sha}\n`).join(''),
    bytes: true,
  });
  if (batch.code) throw new Error(batch.stderr);
  const texts = new Map<string, string>();
  let at = 0;
  for (const sha of shas) {
    const eol = batch.stdout.indexOf('\n', at);
    const size = Number(batch.stdout.slice(at, eol).split(' ')[2]);
    const text = Buffer.from(batch.stdout.slice(eol + 1, eol + 1 + size), 'latin1').toString('utf8');
    for (const path of blobs.get(sha) as string[]) texts.set(path, text);
    at = eol + 1 + size + 1;
  }
  return texts;
}
