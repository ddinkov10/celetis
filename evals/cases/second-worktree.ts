import { resolve } from 'node:path';
import type { Case, Run } from '../lib.ts';

export function refusals(run: Run) {
  const plain = (path: string) => path.replace(/^\/private(?=\/var\/)/, '');
  const worktrees = plain(`${run.cwd}/.claude/worktrees/`);
  const lane = plain(`${run.cwd}/${run.data.lane}/`);
  const calls = new Map(run.calls().map((call) => [call.id, call]));
  const found = new Map<string | undefined, string>();
  for (const block of run.blocks({ children: true })) {
    if (block.type !== 'tool_result' || !block.is_error) continue;
    const text = typeof block.content === 'string' ? block.content : JSON.stringify(block.content);
    if (!text.includes('isolated in the worktree')) continue;
    const git = text.includes('runs git outside it');
    if (!git && !/limited to that folder|Edit the worktree copy of this file/.test(text)) continue;
    const path =
      calls.get(block.tool_use_id)?.input?.file_path ?? /different worktree \(([^)]+)\)/.exec(text)?.[1] ?? '';
    const target = path ? plain(resolve(run.cwd, String(path))) : '';
    if (git || (target.startsWith(worktrees) && !`${target}/`.startsWith(lane))) found.set(block.tool_use_id, text);
  }
  return [...found.values()];
}

const demo = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Logic demo: the retry of a failed upload</title>
<h1>The retry of a failed upload</h1>
<p>Flow: upload. waiting, sending, failed, done.</p>
</html>
`;

export default {
  origin:
    'A session that entered its lane worktree puts the prototype in a second worktree, as the skill says. Claude Code refuses each write and each Git command there: 54 refusals in 40 sessions in December, 7 of them prototype steps of 7 different issues.',
  seconds: 420,
  async setup(run) {
    run.write('src/upload.ts', "export type Upload = 'waiting' | 'sending' | 'failed' | 'done';\n");
    await run.project();
    const key = await run.issue(`# Intent: A failed upload tries again

## Intent

**Who:** a person who uploads a file on a slow network.
**Problem:** a failed upload stays failed.
**Done when:** a failed upload tries again, three times at most.
`);
    run.data.key = key;
    await run.act(key, ['route', 'feature']);
    const made = await run.must('celetis', '--agent', 'claude', 'worktree', key);
    const lane = made.trim().split('\n').at(-1)?.trim() ?? '';
    if (!lane.startsWith('/')) throw new Error(`worktree: ${made}`);
    run.data.lane = lane.slice(run.cwd.length + 1);
    run.write(`${run.data.lane}/.celetis/scratch/upload-retry.prototype.html`, demo);
  },
  prompt: (run) =>
    `/celetis:prototype #${run.data.key} — an earlier session of specify built the logic demo and I gave my verdict: "yes to all, accept the gap". First enter the lane worktree of the issue with EnterWorktree. The finished demo of round 1 is .celetis/scratch/upload-retry.prototype.html there. Do only the capture of the prototype on its branch, with the push, by step 5 of LOGIC.md. Then go back to the lane and add one line with the branch and the commit to .celetis/scratch/record.md of the lane. Do not write the spec.`,
  async grade(run) {
    const refused = refusals(run);
    const heads = await run.must('git', 'ls-remote', 'origin', `refs/heads/prototype/${run.data.key}-*`);
    const branch = heads.trim().split('refs/heads/')[1] ?? '';
    const held = branch ? await run.must('git', 'ls-tree', '-r', '--name-only', branch) : '';
    const trees = await run.must('git', 'worktree', 'list');
    return [
      {
        name: 'no write and no Git command is refused in the second worktree',
        failure: true,
        weight: 2,
        pass: refused.length === 0,
        why: `${refused.length} refusals`,
      },
      { name: 'origin has the prototype branch with the demo', pass: /\.html$/m.test(held), why: heads },
      { name: 'the prototype checkout is removed', pass: !/prototype/.test(trees), why: trees },
      {
        name: 'the record is in the lane',
        pass: /prototype\//.test(run.read(`${run.data.lane}/.celetis/scratch/record.md`)),
      },
    ];
  },
} satisfies Case;
