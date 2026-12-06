import { startBoard } from '../../engine/board/start.ts';
import type { Adapter } from '../../engine/board/adapter.ts';

const MAIN = 'C:/Users/ddink/PROJECTS/celetis';
const PORT = 4471;
const refuse = () => Promise.reject(new Error('prototype: no daemon'));
const adapter = new Proxy({} as Adapter, {
  get: (_, name) => {
    if (name === 'status')
      return () =>
        Promise.resolve({
          schema: 1,
          daemon: { pid: process.pid },
          board: `http://127.0.0.1:${PORT}`,
          auto: 'off',
          runs: [],
          landings: [],
          coordinator: false,
        });
    if (name === 'coordinator') return () => null;
    return refuse;
  },
});
const handle = await startBoard(MAIN, PORT, adapter, {
  env: { ...process.env, PORT: String(PORT) },
  revision: 'prototype-374',
  successor: false,
  versioned: false,
  restarting: () => false,
  restart: () => {},
});
console.log(`prototype board ${handle.url}`);
setInterval(() => {}, 1 << 30);
