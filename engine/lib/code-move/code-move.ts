import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';

const line = z.int().positive();
const moveShape = z.strictObject({
  from: z.string().min(1),
  lines: z.tuple([line, line]),
  to: z.string().min(1),
  indent: z.int().optional(),
  uses: z.int().positive().optional(),
  edits: z.array(z.strictObject({ old: z.string().min(1), new: z.string() })).optional(),
});
const listShape = z.strictObject({ base: z.string().min(1), moves: z.array(moveShape).min(1) });

export type Move = z.infer<typeof moveShape>;
export type MoveList = z.infer<typeof listShape>;

const refuse = (reason: string) => new HostError(reason, exits.usage);

export function parseList(text: string): MoveList {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw refuse(`the list is not JSON: ${(error as Error).message}`);
  }
  const parsed = listShape.safeParse(data);
  if (parsed.success) return parsed.data;
  throw refuse(parsed.error.issues.map((issue) => `${issue.path.join('.') || 'list'}: ${issue.message}`).join('; '));
}

function linesOf(text: string): string[] {
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

const latin1 = (text: string) => Buffer.from(text).toString('latin1');

// Each old text is found in the source body, so no edit matches the result of another edit.
function applyEdits(body: string, edits: NonNullable<Move['edits']>): string {
  const spans = edits.map((edit) => {
    const old = latin1(edit.old);
    const at = body.indexOf(old);
    if (at < 0 || body.indexOf(old, at + 1) >= 0)
      throw refuse(`the body does not hold the old text ${JSON.stringify(edit.old)} exactly one time`);
    return { at, end: at + old.length, text: latin1(edit.new) };
  });
  let result = '';
  let done = 0;
  for (const span of spans.sort((a, b) => a.at - b.at)) {
    if (span.at < done) throw refuse('two edits overlap');
    result += body.slice(done, span.at) + span.text;
    done = span.end;
  }
  return result + body.slice(done);
}

function indented(text: string, indent: number): string {
  if (text === '') return text;
  if (indent >= 0) return ' '.repeat(indent) + text;
  if (!text.startsWith(' '.repeat(-indent))) throw refuse(`a line has fewer than ${-indent} leading spaces`);
  return text.slice(-indent);
}

export function findBody(move: Move, source: string, target: string): number[] {
  const [first, last] = move.lines;
  const sourceLines = linesOf(source);
  if (first > last || last > sourceLines.length)
    throw refuse(`the range ${first}-${last} is not in the ${sourceLines.length} lines of the source`);
  const body = sourceLines.slice(first - 1, last).join('\n');
  const wanted = applyEdits(body, move.edits ?? [])
    .split('\n')
    .map((text) => indented(text, move.indent ?? 0));
  if (wanted.every((text) => text === '')) throw refuse('the body has only empty lines');
  const have = linesOf(target);
  return have.flatMap((_, at) => (wanted.every((text, offset) => have[at + offset] === text) ? [at + 1] : []));
}

export const passes = (move: Move, matches: readonly number[]): boolean => matches.length === (move.uses ?? 1);

export function resultLine(move: Move, matches: readonly number[]): string {
  const uses = move.uses ?? 1;
  const word = passes(move, matches) ? 'ok' : matches.length < uses ? 'MISSING' : 'EXTRA';
  const found = matches.length === 0 ? 'no line' : `lines ${matches.join(', ')}`;
  return `${word} ${move.from} ${move.lines.join('-')} edits=${move.edits?.length ?? 0} -> ${move.to}: ${matches.length} of ${uses} at ${found}`;
}

export const summaryLine = (bodies: number, failed: number): string => `move: ${bodies} bodies, ${failed} failed`;
