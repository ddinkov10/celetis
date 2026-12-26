import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, watch, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { bunArgs, childEnv } from '../lib/process/process.ts';
import page from './dev.html';

const usage = 'usage: dev.ts --board http://127.0.0.1:<port> [--port <n>]';
function fail(): never {
  console.error(usage);
  process.exit(2);
}

const parsed = (() => {
  try {
    return parseArgs({ options: { board: { type: 'string' }, port: { type: 'string', default: '0' } } }).values;
  } catch {
    return fail();
  }
})();
const board = /^http:\/\/(127\.0\.0\.1|localhost):(\d{1,5})\/?$/.exec(parsed.board ?? '');
if (!board) fail();
const boardPort = Number(board[2]);
const port = Number(parsed.port);
if (boardPort < 1 || boardPort > 65535 || !/^\d{1,5}$/.test(parsed.port) || port > 65535) fail();
const boardHost = `${board[1]}:${boardPort}`;

const root = dirname(dirname(import.meta.dir));
// Bun turns on React Fast Refresh only when the working directory resolves react.
process.chdir(dirname(import.meta.dir));
const styles = join(import.meta.dir, 'dev');
const raw = join(styles, 'raw.css');
const fonts = relative(styles, join(import.meta.dir, 'fonts')).replaceAll('\\', '/');
// Tailwind writes no output file whose content does not change, so a stale raw.css gives no first write.
rmSync(styles, { recursive: true, force: true });
mkdirSync(styles);

const firstStyles = Promise.withResolvers<void>();
const sync = () => {
  const css = existsSync(raw) ? readFileSync(raw, 'utf8') : '';
  if (!css) return;
  writeFileSync(join(styles, 'app.css'), css.replaceAll('url(/fonts/', `url(${fonts}/`));
  firstStyles.resolve();
};
watch(styles, (_, name) => name === 'raw.css' && sync());

const tailwind = spawn(
  process.execPath,
  bunArgs(join(root, 'engine/node_modules/@tailwindcss/cli/dist/index.mjs'), [
    '--cwd',
    'engine/board',
    '-i',
    join(import.meta.dir, 'page/app.css'),
    '-o',
    raw,
    '--watch=always',
  ]),
  { cwd: root, env: childEnv(), stdio: ['ignore', 'inherit', 'inherit'] },
);
tailwind.on('error', (error) => {
  console.error(`board dev: tailwind: ${error.message}`);
  process.exit(1);
});
tailwind.on('exit', (code, signal) => {
  console.error(`board dev: tailwind stopped (${signal ?? code})`);
  process.exit(1);
});
process.on('exit', () => tailwind.kill());
for (const name of ['SIGINT', 'SIGTERM'] as const) process.on(name, () => process.exit(0));

await firstStyles.promise;

const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  development: { hmr: true, console: true },
  routes: { '/': page },
  async fetch(request) {
    const host = request.headers.get('host');
    if (host !== `127.0.0.1:${server.port}` && host !== `localhost:${server.port}`)
      return new Response('the Host is not this server', { status: 403 });
    if (request.headers.get('origin') === 'null') return new Response('the Origin is opaque', { status: 403 });
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response('the dev server sends only GET and HEAD', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const url = new URL(request.url);
    if (url.pathname === '/api/timelines') {
      const real = Bun.file(join(root, '.celetis/scratch/timelines.json'));
      return new Response((await real.exists()) ? real : Bun.file(join(import.meta.dir, 'page/timeline/example.json')));
    }
    if (!url.pathname.startsWith('/api/')) return new Response('no such path', { status: 404 });
    const headers = new Headers(request.headers);
    headers.set('host', boardHost);
    try {
      const answer = await fetch(`http://127.0.0.1:${boardPort}${url.pathname}${url.search}`, {
        method: request.method,
        headers,
        redirect: 'manual',
        decompress: false,
      });
      return new Response(answer.body, answer);
    } catch {
      return new Response('the board does not answer', { status: 502 });
    }
  },
});
console.log(`board dev: http://127.0.0.1:${server.port}`);
