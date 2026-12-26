import * as sqlite from 'bun:sqlite';
import { mock } from 'bun:test';
import * as childProcess from 'node:child_process';
import * as dgram from 'node:dgram';
import * as fs from 'node:fs';
import * as fsPromises from 'node:fs/promises';
import * as http from 'node:http';
import * as http2 from 'node:http2';
import * as https from 'node:https';
import { createRequire } from 'node:module';
import * as net from 'node:net';
import * as nodeSqlite from 'node:sqlite';
import * as tls from 'node:tls';
import * as workerThreads from 'node:worker_threads';

const require = createRequire(import.meta.url);

const realChildProcess = { ...childProcess };
const realDgram = { ...dgram };
const realFs = { ...fs };
const realFsPromises = { ...fsPromises };
const realHttp = { ...http };
const realHttp2 = { ...http2 };
const realHttps = { ...https };
const realNet = { ...net };
const realTls = { ...tls };
const realNodeSqlite = { ...nodeSqlite };
const realSqlite = { ...sqlite };
const realWorkerThreads = { ...workerThreads };

const acts: string[] = [];
const gaps: string[] = [];

const deny = (act: string) => {
  acts.push(act);
  return function deniedAct(): never {
    throw new Error(
      `unit-guard: ${act} is a process, network, or file act; a unit test of this repository runs none (ADR-0029)`,
    );
  };
};

const replace = (target: string, apply: () => void): void => {
  try {
    apply();
  } catch (error) {
    gaps.push(`${target}: ${(error as Error).message}`);
  }
};

const mount = (name: string, entries: Record<string, unknown>): void => {
  const mocked = { ...entries };
  if (typeof mocked.default !== 'function') mocked.default = mocked;
  mock.module(name, () => mocked);
};

const patchReal = (name: string, entries: Record<string, unknown>): void => {
  replace(`${name} by require`, () => {
    const built = process.getBuiltinModule(name) as unknown as Record<string, unknown>;
    for (const real of new Set([require(name) as Record<string, unknown>, built]))
      for (const [key, value] of Object.entries(entries)) {
        if (typeof value === 'function') real[key] = value;
      }
  });
};

const denyFunctions = (prefix: string, namespace: Record<string, unknown>): Record<string, unknown> => {
  const mocked: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(namespace)) {
    mocked[name] = typeof value === 'function' ? deny(`${prefix}.${name}`) : value;
  }
  return mocked;
};

const denyMethod = (act: string, proto: object | undefined, name: string): void => {
  const denyAct = deny(act);
  replace(act, () => {
    if (proto === undefined) throw new Error('the module has no such class');
    Object.defineProperty(proto, name, { value: denyAct, writable: true, configurable: true });
  });
};

const fsPromisesMock = denyFunctions('fs/promises', realFsPromises);
fsPromisesMock.default = fsPromisesMock;

const fsMock = denyFunctions('fs', realFs);
fsMock.promises = fsPromisesMock;

const childProcessDenies = {
  spawn: deny('child_process.spawn'),
  spawnSync: deny('child_process.spawnSync'),
  exec: deny('child_process.exec'),
  execSync: deny('child_process.execSync'),
  execFile: deny('child_process.execFile'),
  execFileSync: deny('child_process.execFileSync'),
  fork: deny('child_process.fork'),
};

const netDenies = {
  connect: deny('net.connect'),
  createConnection: deny('net.createConnection'),
  createServer: deny('net.createServer'),
};

const httpDenies = {
  request: deny('http.request'),
  get: deny('http.get'),
  createServer: deny('http.createServer'),
};

const httpsDenies = {
  request: deny('https.request'),
  get: deny('https.get'),
  createServer: deny('https.createServer'),
};

const http2Denies = {
  connect: deny('http2.connect'),
  createServer: deny('http2.createServer'),
  createSecureServer: deny('http2.createSecureServer'),
};

const tlsDenies = {
  connect: deny('tls.connect'),
  createServer: deny('tls.createServer'),
};

const dgramDenies = {
  createSocket: deny('dgram.createSocket'),
};

const bunDenies: Record<string, () => never> = {
  spawn: deny('Bun.spawn'),
  spawnSync: deny('Bun.spawnSync'),
  $: deny('Bun.$'),
  file: deny('Bun.file'),
  write: deny('Bun.write'),
  connect: deny('Bun.connect'),
  listen: deny('Bun.listen'),
  serve: deny('Bun.serve'),
  udpSocket: deny('Bun.udpSocket'),
  mmap: deny('Bun.mmap'),
};

const databaseDeny = deny('bun:sqlite.Database');
const sqliteDenies = { Database: databaseDeny, default: databaseDeny };
const nodeSqliteDenies = { DatabaseSync: deny('node:sqlite.DatabaseSync'), backup: deny('node:sqlite.backup') };
const workerThreadsDenies = { Worker: deny('worker_threads.Worker') };

const fetchDeny = deny('fetch');
const webSocketDeny = deny('WebSocket');
const workerDeny = deny('Worker');

for (const [member, denyAct] of Object.entries(bunDenies)) {
  replace(`Bun.${member}`, () => {
    (Bun as unknown as Record<string, unknown>)[member] = denyAct;
  });
}

replace('fetch', () => {
  globalThis.fetch = fetchDeny as unknown as typeof fetch;
});
replace('WebSocket', () => {
  globalThis.WebSocket = webSocketDeny as unknown as typeof WebSocket;
});

replace('Worker', () => {
  globalThis.Worker = workerDeny as unknown as typeof Worker;
});

const moduleMocks: Array<[string, Record<string, unknown>]> = [
  ['node:child_process', { ...realChildProcess, ...childProcessDenies }],
  ['node:net', { ...realNet, ...netDenies }],
  ['node:http', { ...realHttp, ...httpDenies }],
  ['node:https', { ...realHttps, ...httpsDenies }],
  ['node:http2', { ...realHttp2, ...http2Denies }],
  ['node:tls', { ...realTls, ...tlsDenies }],
  ['node:dgram', { ...realDgram, ...dgramDenies }],
  ['node:worker_threads', { ...realWorkerThreads, ...workerThreadsDenies }],
  ['node:sqlite', { ...realNodeSqlite, ...nodeSqliteDenies }],
  ['bun:sqlite', { ...realSqlite, ...sqliteDenies }],
  ['node:fs', fsMock],
  ['node:fs/promises', fsPromisesMock],
];

for (const [name, entries] of moduleMocks) {
  replace(name, () => mount(name, entries));
  patchReal(name, entries);
}

denyMethod('Bun.Glob.scan', Bun.Glob.prototype, 'scan');
denyMethod('Bun.Glob.scanSync', Bun.Glob.prototype, 'scanSync');
denyMethod('net.Socket.connect', realNet.Socket?.prototype, 'connect');
denyMethod('net.Server.listen', realNet.Server?.prototype, 'listen');
denyMethod('dgram.Socket.bind', realDgram.Socket?.prototype, 'bind');
denyMethod('dgram.Socket.send', realDgram.Socket?.prototype, 'send');

if (gaps.length > 0) {
  throw new Error(`unit-guard: cannot replace ${gaps.join('; ')} of ${acts.length} acts`);
}
