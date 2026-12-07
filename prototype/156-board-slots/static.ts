import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dir, '../..');
const board = join(root, 'engine/board');
const out = join(root, 'docs/superpowers/static');
const read = (path: string) => readFile(join(board, path), 'utf8');
const font = async (name: string) =>
  `url(data:font/woff2;base64,${(await readFile(join(board, 'fonts', name))).toString('base64')})`;

const css = (await read('app.css'))
  .replace('url(/fonts/geist.woff2)', await font('geist.woff2'))
  .replace('url(/fonts/geist-mono.woff2)', await font('geist-mono.woff2'));
const theme = await read('theme.js');
const fixture = await readFile(join(import.meta.dir, 'fixture.js'), 'utf8');
const script = (await read('board.js')).replaceAll('</script', '<\\/script');
const stub = `
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const answers = {
  '/api/board': () => json(window.protoFixture(Date.now())),
  '/api/queue': () => json({ record: null, owner: null, next: null, error: null, actions: { add: true, edit: false, continue: false, retry: false } }),
  '/api/update': () => json({ runtime: { revision: 'prototype-156', instance: 'prototype' }, update: { phase: 'current', offer: null, target: null, stage: null, completed: [], incomplete: [], error: null, recovery: null } }),
  '/api/coordinator': () => json({ view: window.protoFixture(Date.now()).coordinator, chat: null, dialog: null, readAt: null, error: null }),
};
window.fetch = async (input, init) => {
  const path = new URL(typeof input === 'string' ? input : input.url, 'http://board').pathname;
  if ((init?.method ?? 'GET') !== 'GET') return json({ error: 'prototype: this static page has no daemon' }, 409);
  return (answers[path] ?? (() => json({ error: 'no such path' }, 404)))();
};`;

const page = (key: number) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>Agent board, prototype #156, variant ${key}</title>
<link rel="icon" id="favicon" href="data:,">
<script>${theme}</script>
<script>window.protoVariant = ${key};${fixture}${stub}</script>
<style>${css}</style>
<script type="module">${script}</script>
</head>
<body></body>
</html>
`;

await mkdir(out, { recursive: true });
for (const key of [0, 1, 2, 3, 4]) await writeFile(join(out, `board-slots-v${key}.html`), await page(key));
console.log(`static pages in ${out}`);
