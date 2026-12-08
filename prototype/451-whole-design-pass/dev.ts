import page from './dev.html';

const DEV = `${import.meta.dir}/dev`;
const BOARD = Number(process.env.PROTO_PORT ?? 4451);
const PORT = Number(process.env.DEV_PORT ?? 4452);
const board = `127.0.0.1:${BOARD}`;
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: PORT,
  development: { hmr: true, console: true },
  routes: {
    '/': page,
    '/proto/1.css': () => new Response(Bun.file(`${DEV}/raw.css`)),
    '/proto/0.css': () => new Response(Bun.file(`${DEV}/today.css`)),
  },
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
