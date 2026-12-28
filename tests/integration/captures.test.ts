import { afterEach, expect, test } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { removeFixtures, setup } from '../fake-github.ts';

afterEach(removeFixtures);

const url = 'https://github.com/example/project';
const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 255]);

async function open(options: Parameters<typeof setup>[3] = { cloud: true }, mode: 'ok' | 'refuse422' = 'ok') {
  const opened = await setup(mode, [], 'A change.', options);
  const fixture = dirname(opened.project);
  const origin = join(fixture, 'origin.git');
  writeFileSync(join(opened.project, 'a.png'), image);
  writeFileSync(opened.note, 'After-fix capture: board, 1440x900\n');
  const comment = (attach = 'a.png#board') => opened.act('comment', opened.note, '--attach', attach);
  const git = (...args: string[]) => opened.run('git', '--git-dir', origin, ...args);
  const branch = () => git('for-each-ref', '--format=%(objectname)', 'refs/heads/celetis/captures');
  const files = async () => (await git('ls-tree', '-r', '--name-only', 'celetis/captures')).split('\n');
  const comments = (): string[] => JSON.parse(opened.store()).comments;
  const setMode = (next: string) => writeFileSync(join(fixture, 'gh', 'mode'), next);
  const calls = (): string[][] =>
    readFileSync(join(fixture, 'gh', 'calls.log'), 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line).args);
  const otherWriter = (guard: string) => {
    const marker = join(fixture, 'pushes');
    writeFileSync(
      join(opened.project, '.git', 'hooks', 'pre-push'),
      `#!/bin/sh
echo push >> '${marker}'
${guard.replaceAll('$MARKER', `'${marker}'`)}
export GIT_DIR='${origin}' GIT_AUTHOR_NAME=other GIT_AUTHOR_EMAIL=other@example.com
export GIT_COMMITTER_NAME=other GIT_COMMITTER_EMAIL=other@example.com
blob=$(wc -l < '${marker}' | git hash-object -w --stdin)
file=$(printf '100644 blob %s\\tb.png\\n' "$blob" | git mktree)
folder=$(printf '040000 tree %s\\t%s\\n' "$file" "$blob" | git mktree)
root=$(printf '040000 tree %s\\t2\\n' "$folder" | git mktree)
parent=$(git rev-parse -q --verify refs/heads/celetis/captures)
commit=$(git commit-tree "$root" \${parent:+-p "$parent"} -m other)
git update-ref refs/heads/celetis/captures "$commit"
`,
      { mode: 0o755 },
    );
    return () => readFileSync(marker, 'utf8').trim().split('\n').length;
  };
  return { ...opened, comment, git, branch, files, comments, setMode, calls, otherWriter };
}

test('the first capture ever', async () => {
  const { comment, git, branch, files, comments, run } = await open();
  const done = await comment();
  expect(done.code, done.stderr).toBe(0);
  expect(done.stdout).toBe(`${url}/issues/1#issuecomment-1\n`);
  const commit = await branch();
  expect(await git('log', '--format=%P', commit)).toBe('');
  const hash = await run('git', 'hash-object', 'a.png');
  expect(await files()).toEqual([`1/${hash}/a.png`]);
  expect(await git('rev-parse', `${commit}:1/${hash}/a.png`)).toBe(hash);
  expect(comments()).toEqual([
    `After-fix capture: board, 1440x900\n\n[board](${url}/blob/${commit}/1/${hash}/a.png?raw=true)\n`,
  ]);
});

test('a repeat makes no second image', async () => {
  const { comment, branch, comments } = await open();
  expect((await comment()).code).toBe(0);
  const commit = await branch();
  const again = await comment();
  expect(again.code, again.stderr).toBe(0);
  expect(await branch()).toBe(commit);
  expect(comments()).toHaveLength(2);
  expect(comments()[1]).toBe(comments()[0] as string);
});

test('two writers', async () => {
  const { comment, git, branch, files, comments, otherWriter } = await open();
  const pushes = otherWriter('[ "$(wc -l < $MARKER)" -gt 1 ] && exit 0');
  const done = await comment();
  expect(done.code, done.stderr).toBe(0);
  expect(pushes()).toBe(2);
  const names = await files();
  expect(names).toHaveLength(2);
  expect(names.map((name) => name.split('/').at(-1))).toEqual(['a.png', 'b.png']);
  expect((await git('log', '--format=%s', `${await branch()}^`)).split('\n')).toEqual(['other']);
  expect(comments()[0]).toContain(`/blob/${await branch()}/`);
});

test('a branch that never accepts', async () => {
  const { comment, comments, otherWriter } = await open();
  const pushes = otherWriter('');
  const done = await comment();
  expect(done.code, done.stdout + done.stderr).toBe(6);
  expect(pushes()).toBe(5);
  expect(comments()).toEqual([]);
});

test('a refused push with a tip that does not move', async () => {
  const { comment, comments, project } = await open();
  const marker = join(dirname(project), 'pushes');
  writeFileSync(join(project, '.git', 'hooks', 'pre-push'), `#!/bin/sh\necho push >> '${marker}'\nexit 1\n`, {
    mode: 0o755,
  });
  const done = await comment();
  expect(done.code, done.stdout + done.stderr).toBe(6);
  expect(readFileSync(marker, 'utf8')).toBe('push\n');
  expect(comments()).toEqual([]);
});

test.each([['none.png'], ['big.png']])('%s exits 2 before any write', async (file) => {
  const { comment, branch, comments, project } = await open();
  writeFileSync(join(project, 'big.png'), Buffer.alloc(10 * 1024 * 1024 + 1));
  const done = await comment(`${file}#board`);
  expect(done.code, done.stderr).toBe(2);
  expect(done.stderr).toContain(file);
  expect(await branch()).toBe('');
  expect(comments()).toEqual([]);
});

test('a refused post', async () => {
  const { comment, branch, comments, setMode } = await open({ cloud: true }, 'refuse422');
  const refused = await comment();
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain('#1: the comment write failed');
  const commit = await branch();
  expect(commit).not.toBe('');
  expect(comments()).toEqual([]);
  setMode('ok');
  const done = await comment();
  expect(done.code, done.stderr).toBe(0);
  expect(await branch()).toBe(commit);
});

test('a computer uploads with gh', async () => {
  const { comment, branch, calls } = await open({ cloud: false });
  const done = await comment();
  expect(done.code, done.stderr).toBe(0);
  const upload = calls().find((args) => args[0] === 'issue');
  expect(upload?.slice(0, 3)).toEqual(['issue', 'comment', '1']);
  expect(upload).toContain('--attach=a.png#board');
  expect(await branch()).toBe('');
});
