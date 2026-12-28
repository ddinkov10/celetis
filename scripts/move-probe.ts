import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { findBody, type Move, parseList, passes, resultLine, summaryLine } from '../engine/lib/code-move/code-move.ts';
import { HostError } from '../engine/lib/command/errors.ts';
import { type ExitCode, exits } from '../engine/lib/contract/contract.ts';
import { gitPrefix, runGit } from '../engine/lib/process/git.ts';

async function git(args: string[], cwd: string): Promise<{ code: number; stdout: string }> {
  const result = await runGit([...gitPrefix, ...args], { cwd, bytes: args[0] === 'cat-file' });
  // rev-parse --verify --quiet gives exit 1 for a name that names nothing.
  if (result.code === 0 || (result.code === 1 && args[0] === 'rev-parse')) return result;
  throw new HostError(`git ${args[0]} failed: ${result.stderr.trim()}`, exits.blocked);
}

async function objectId(name: string, top: string, missing: string): Promise<string> {
  const found = await git(['rev-parse', '--verify', '--quiet', '--end-of-options', name], top);
  if (found.code !== 0) throw new HostError(missing, exits.prerequisite);
  return found.stdout.trim();
}

async function baseFile(base: string, path: string, top: string): Promise<string> {
  const missing = `the base has no file ${path}`;
  const id = await objectId(`${base}:${path}`, top, missing);
  if ((await git(['cat-file', '-t', id], top)).stdout.trim() !== 'blob')
    throw new HostError(missing, exits.prerequisite);
  return (await git(['cat-file', 'blob', id], top)).stdout;
}

async function read(path: string, encoding: 'latin1' | 'utf8', absent: ExitCode): Promise<string> {
  try {
    return await readFile(path, encoding);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code === 'ENOENT' ? absent : exits.blocked;
    throw new HostError(`cannot read ${path}: ${(error as Error).message}`, code);
  }
}

async function matchesOf(move: Move, base: string, top: string, index: number): Promise<number[]> {
  try {
    return findBody(
      move,
      await baseFile(base, move.from, top),
      await read(join(top, move.to), 'latin1', exits.prerequisite),
    );
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    const at = `move ${index + 1} (${move.from} ${move.lines.join('-')})`;
    throw new HostError(`${at}: ${error.message}`, error.code);
  }
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const [listPath] = argv;
    if (argv.length !== 1 || !listPath) throw new HostError('usage: scripts/move-probe.ts <list>', exits.usage);
    const list = parseList(await read(listPath, 'utf8', exits.blocked));
    const top = (await git(['rev-parse', '--show-toplevel'], process.cwd())).stdout.replace(/\n$/, '');
    const base = await objectId(`${list.base}^{commit}`, top, `the checkout has no commit ${list.base}`);
    const results: { move: Move; matches: number[] }[] = [];
    for (const [index, move] of list.moves.entries())
      results.push({ move, matches: await matchesOf(move, base, top, index) });
    for (const { move, matches } of results) console.log(resultLine(move, matches));
    const failed = results.filter(({ move, matches }) => !passes(move, matches)).length;
    console.log(summaryLine(results.length, failed));
    return failed === 0 ? exits.done : exits.checks;
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    console.error(`move-probe: ${error.message}`);
    return error.code;
  }
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
