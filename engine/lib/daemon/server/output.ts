import type { AsyncLocalStorage } from 'node:async_hooks';
import { format } from 'node:util';
import type { Sink } from '../landing.ts';

export type Frame = { tag: string; last: string | null; sink: Sink | null };

export function routeOutput(frames: AsyncLocalStorage<Frame>): void {
  const decoder = new TextDecoder();
  const tagged = (text: string) => {
    const frame = frames.getStore();
    const tag = `${new Date().toISOString()} ${frame ? frame.tag : 'daemon'}`;
    const lines = (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n');
    for (const line of lines) if (frame && line.startsWith('daemon: ')) frame.last = line;
    return lines.map((line) => `${tag} ${line}`).join('\n');
  };
  const sink = (stream: 'out' | 'err', bytes: string | Uint8Array) => {
    if (bytes.length)
      frames.getStore()?.sink?.(stream, Buffer.from(bytes).toString('latin1'), typeof bytes === 'string');
  };
  const log = console.log;
  const error = console.error;
  console.log = (...args: unknown[]) => {
    const text = format(...args);
    sink('out', `${text}\n`);
    return Reflect.apply(log, console, [tagged(text)]);
  };
  console.error = (...args: unknown[]) => {
    const text = format(...args);
    sink('err', `${text}\n`);
    return Reflect.apply(error, console, [tagged(text)]);
  };
  const wrap = (stream: NodeJS.WriteStream, name: 'out' | 'err') => {
    const write = stream.write;
    stream.write = function (this: unknown, chunk: unknown, ...rest: unknown[]): boolean {
      const text = typeof chunk === 'string' ? chunk : chunk instanceof Uint8Array ? decoder.decode(chunk) : '';
      if (typeof chunk === 'string' || chunk instanceof Uint8Array) sink(name, chunk);
      return Reflect.apply(write, this, [text ? `${tagged(text)}\n` : chunk, ...rest]);
    };
  };
  wrap(process.stdout, 'out');
  wrap(process.stderr, 'err');
}
