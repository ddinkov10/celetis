import type { BigIntStats } from 'node:fs';
import { constants, lstat, open, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { z } from 'zod';
import type { RecordRow } from './compare.ts';
import type { SessionFile } from './mail.ts';

export type Position = Readonly<{ file: string; offset: number }>;
export type Scan = Position & Readonly<{ rows: number; partial: boolean }>;

const partSize = 1024 * 1024;
const turnTime = 50;

const claudeRow = z.looseObject({
  type: z.enum(['assistant', 'user']),
  isSidechain: z.literal(false).optional(),
  message: z.looseObject({ content: z.array(z.unknown()) }),
});
const toolCall = z.looseObject({ type: z.literal('tool_use'), name: z.string(), input: z.unknown() });
const toolResult = z.looseObject({
  type: z.literal('tool_result'),
  content: z.union([z.string(), z.array(z.unknown())]),
});
const textItem = z.looseObject({ type: z.literal('text'), text: z.string() });
const openCodeRow = z.looseObject({ tool: z.string(), input: z.unknown(), result: z.string().optional() });

function parsed(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

function resultText(content: string | unknown[]): string {
  if (typeof content === 'string') return content;
  return content.flatMap((item) => textItem.safeParse(item).data?.text ?? []).join('\n');
}

export function claudeRows(line: string): RecordRow[] {
  const row = claudeRow.safeParse(parsed(line)).data;
  if (!row) return [];
  return row.message.content.flatMap((item): RecordRow[] => {
    if (row.type === 'assistant') {
      const call = toolCall.safeParse(item).data;
      return call ? [{ kind: 'input', tool: call.name, input: call.input }] : [];
    }
    const result = toolResult.safeParse(item).data;
    return result ? [{ kind: 'result', text: resultText(result.content) }] : [];
  });
}

export function openCodeRows(line: string): RecordRow[] {
  const row = openCodeRow.safeParse(parsed(line)).data;
  if (!row) return [];
  const input: RecordRow = { kind: 'input', tool: row.tool, input: row.input };
  return row.result === undefined ? [input] : [input, { kind: 'result', text: row.result }];
}

export const missing = (error: unknown) => ['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '');

export async function names(folder: string): Promise<string[]> {
  try {
    return await readdir(folder);
  } catch (error) {
    if (missing(error)) return [];
    throw error;
  }
}

const identity = ({ dev, ino }: BigIntStats) => `${dev}:${ino}`;

export async function recordStat(path: string): Promise<{ file: string; size: number } | null> {
  try {
    const stat = await lstat(path, { bigint: true });
    return stat.isFile() ? { file: identity(stat), size: Number(stat.size) } : null;
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

export async function scanRecord(
  path: string,
  host: SessionFile['host'],
  from: number,
  row: (row: RecordRow) => void,
  signal?: AbortSignal,
): Promise<Scan> {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat({ bigint: true });
    if (!stat.isFile()) throw new Error('the session record is not a regular file');
    const buffer = Buffer.allocUnsafe(partSize);
    let rest: Buffer[] = [];
    let offset = from;
    let rows = 0;
    let turn = performance.now();
    for (let position = from; ; ) {
      signal?.throwIfAborted();
      const { bytesRead } = await handle.read(buffer, 0, partSize, position);
      if (bytesRead === 0) return { file: identity(stat), offset, rows, partial: rest.length > 0 };
      const part = buffer.subarray(0, bytesRead);
      let start = 0;
      for (let end = part.indexOf(10); end >= 0; end = part.indexOf(10, start)) {
        const line = rest.length ? Buffer.concat([...rest, part.subarray(start, end)]) : part.subarray(start, end);
        rest = [];
        start = end + 1;
        offset = position + start;
        rows++;
        if (host === 'opencode') openCodeRows(line.toString()).forEach(row);
        else if (line.includes('"tool_use"') || line.includes('"tool_result"'))
          claudeRows(line.toString()).forEach(row);
        if (performance.now() - turn > turnTime) {
          await nextTurn();
          turn = performance.now();
        }
      }
      if (start < bytesRead) rest.push(Buffer.from(part.subarray(start)));
      position += bytesRead;
    }
  } finally {
    await handle.close();
  }
}

export async function findRecord(
  { host, session, record }: Pick<SessionFile, 'host' | 'session' | 'record'>,
  openCodeRecord: string,
): Promise<string | null> {
  const found = async (path: string) => ((await recordStat(path)) ? path : null);
  if (host === 'opencode') return found(openCodeRecord);
  if (record === null) return null;
  if (await found(record)) return record;
  const projects = dirname(dirname(record));
  for (const name of await names(projects)) {
    const path = await found(join(projects, name, `${session}.jsonl`));
    if (path) return path;
  }
  return null;
}
