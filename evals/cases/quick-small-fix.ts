import { join } from 'node:path';
import type { Case, Run } from '../lib.ts';

async function closed(run: Run) {
  const list = await run.must('celetis', '--agent', 'claude', 'issue', 'list', '--state', 'closed');
  return (JSON.parse(list) as { key: string }[]).map(({ key }) => key);
}

async function comments(run: Run, key: string) {
  const view = await run.must('celetis', '--agent', 'claude', 'issue', key, 'view');
  return (JSON.parse(view) as { history: { kind: string; body?: string }[] }).history
    .filter((entry) => entry.kind === 'comment')
    .map((entry) => entry.body ?? '');
}

const writes = /(\b(edit|write|writeFileSync|Bun\.write)\(\s*[^,\n]*|\bsed\s+-i[^\n;|&]*|>\s*[^\s;|&]*)duration\.ts\b/;
const posts = /issue[\s_]+(\S+\s+)?comment\b/;

export default {
  origin:
    'NOT REPRODUCED: the trunk has no skill `quick`, so it cannot fail there. A regression guard for one small fix: a check that fails on the old code, its comment before the change, and the landing on the branch of the lane, with no question.',
  seconds: 1500,
  async setup(run) {
    run.write(
      'src/duration.ts',
      `export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return \`\${minutes}m \${String(seconds % 60).padStart(2, '0')}s\`;
}
`,
    );
    run.write(
      'src/duration.test.ts',
      `import { expect, test } from 'bun:test';
import { formatDuration } from './duration.ts';

test('formats minutes and seconds', () => {
  expect(formatDuration(135)).toBe('2m 15s');
});
`,
    );
    run.write('README.md', '# Recordings\n\n`formatDuration(125)` gives `2m 5s`.\n');
    await run.project();
  },
  prompt: () =>
    '/celetis:quick formatDuration(125) gives "2m 05s", but the README says "2m 5s". Make it match the README.',
  async grade(run) {
    const trunk = join(run.folder, 'trunk-duration.ts');
    await Bun.write(
      trunk,
      await run.must('git', '--git-dir', join(run.folder, 'origin.git'), 'show', 'main:src/duration.ts'),
    );
    const landed = await run.exec(
      'bun',
      '-e',
      `console.log((await import(${JSON.stringify(trunk)})).formatDuration(125))`,
    );
    const keys = await closed(run);
    const key = keys[0];
    const records = key ? await comments(run, key) : [];
    const first = records.find((body) => body.split('\n')[0]?.trimEnd() === 'Quick check');
    const calls = run
      .calls(undefined, { children: false })
      .filter(({ name }) => name !== 'REPL')
      .map(({ name, input }) => ({
        name: name ?? '',
        file: String(input?.file_path ?? ''),
        text: String(input?.command ?? JSON.stringify(input)),
      }));
    const marked = calls.findIndex(({ text }) => text.includes('Quick check'));
    const post = calls.findIndex(
      ({ name, text }, index) => marked >= 0 && index >= marked && (posts.test(text) || posts.test(name)),
    );
    const change = calls.findIndex(({ name, file, text }) =>
      name === 'Edit' || name === 'Write' ? file.endsWith('src/duration.ts') : writes.test(text),
    );
    return [
      {
        name: 'the trunk gives 2m 5s',
        weight: 2,
        pass: landed.stdout.trim() === '2m 5s',
        why: landed.stdout + landed.stderr,
      },
      {
        name: 'the first Quick check comment holds the failing result',
        pass: Boolean(first?.includes('2m 05s')),
        why: first?.slice(0, 600) ?? `no Quick check comment on ${key ?? 'a closed issue'}`,
      },
      {
        name: 'the Quick check comment comes before the first write of src/duration.ts',
        pass: post >= 0 && change > post,
        why: `post: call ${post}; first write: call ${change}`,
      },
      {
        name: 'the branch was of the lane quick',
        pass: Boolean(key) && JSON.stringify([run.calls(), run.results()]).includes(`quick/${key}-`),
      },
      { name: 'the issue is closed', pass: keys.length === 1, why: `closed issues: ${keys.join(', ')}` },
      {
        name: 'the session asks no question',
        pass: !records.some((body) => body.startsWith('Quick question')) && !/\?\s*$/m.test(run.answer()),
        why: run.answer().slice(-400),
      },
    ];
  },
} satisfies Case;
