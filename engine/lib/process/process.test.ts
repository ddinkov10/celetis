import { expect, test } from 'bun:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { streamBun } from './process.ts';

const target = (chunks: Buffer[]) => ({
  write(chunk: Buffer, done: () => void) {
    chunks.push(Buffer.from(chunk));
    done();
  },
});

test('the output of the suite keeps its bytes', async () => {
  const child = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    kill: () => true,
  });
  const out: Buffer[] = [];
  const err: Buffer[] = [];
  const code = streamBun('suite.ts', [], '.', new AbortController().signal, {
    start: () => child,
    stdout: target(out),
    stderr: target(err),
  });
  child.stdout.end(Buffer.from('66ff0a', 'hex'));
  child.stderr.end(Buffer.from('e90a', 'hex'));
  // An earlier close destroys the streams before their data flows.
  await Promise.all([finished(child.stdout), finished(child.stderr)]);
  child.emit('exit', 7, null);
  child.emit('close', 7, null);
  expect(await code).toBe(7);
  expect(Buffer.concat(out).toString('hex')).toBe('66ff0a');
  expect(Buffer.concat(err).toString('hex')).toBe('e90a');
});
