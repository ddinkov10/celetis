import type { Adapter } from '../../engine/board/adapter.ts';
import { startBoard } from '../../engine/board/start.ts';

const MAIN = "/Users/dinq/Dinq/PROJECTS/celetis";
const PORT = Number(process.env.PROTO_PORT ?? 4451);
const REVISION = '88189180b3d37ac0efe88d58c79ed16618e785f0';
const refuse = () => Promise.reject(new Error('prototype: no daemon'));
const adapter = new Proxy({} as Adapter, {
  get: (_, name) => {
    if (name === 'status')
      return () =>
        Promise.resolve({
          schema: 1,
          daemon: {
            schema: 1,
            pid: process.pid,
            start: new Date().toISOString(),
            revision: REVISION,
            main: MAIN,
            common: `${MAIN}/.git`,
            socket: `${MAIN}/.git/celetis/prototype.sock`,
          },
          board: `http://127.0.0.1:${PORT}`,
          auto: 'off',
          runs: [],
          landings: [],
          coordinator: false,
          slots: { working: 0, max: null, error: null, line: [] },
        });
    if (name === 'coordinator') return () => null;
    return refuse;
  },
});
const handle = await startBoard(MAIN, PORT, adapter, {
  env: { ...process.env, PORT: String(PORT) },
  revision: REVISION,
  successor: false,
  versioned: false,
  restarting: () => false,
  restart: () => {},
});
console.log(`prototype board ${handle.url}`);
setInterval(() => {}, 1 << 30);
