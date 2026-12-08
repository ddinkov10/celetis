import { readFileSync, watch, writeFileSync } from 'node:fs';
import page from './dev.html';

const DEV = `${import.meta.dir}/dev`;
const sync = () => {
  const raw = readFileSync(`${DEV}/raw.css`, 'utf8');
  writeFileSync(`${DEV}/app.css`, raw.replaceAll('url(/fonts/', 'url(../../../engine/board/fonts/'));
};
sync();
watch(DEV, (_, name) => name === 'raw.css' && sync());

const BOARD = Number(process.env.PROTO_PORT ?? 4451);
const PORT = Number(process.env.DEV_PORT ?? 4452);
const board = `127.0.0.1:${BOARD}`;

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: PORT,
  development: { hmr: true, console: true },
  routes: { '/': page },
  async fetch(request) {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.set('host', board);
    if (headers.has('origin')) headers.set('origin', `http://${board}`);
    const answer = await fetch(`http://${board}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: request.body,
      redirect: 'manual',
      decompress: false,
    });
    return new Response(answer.body, answer);
  },
});
console.log(`prototype dev board ${server.url}`);
