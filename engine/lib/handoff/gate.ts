import { spawn } from 'node:child_process';
import { type FileHandle, mkdir, open, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { exits } from '../contract/contract.ts';
import { childEnv, run } from '../process/process.ts';
import { windowsExitCode } from '../process/windows.ts';
import { findBash, HandoffError } from './handoff.ts';

export type GateEnd =
  | { kind: 'exit'; code: number }
  | { kind: 'signal'; name: string }
  | { kind: 'unstarted'; reason: string };

type GateInput = Readonly<{ checkout: string; folder: string; task: string; command: readonly string[] }>;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

type Start = Readonly<{ file: string; args: string[]; argv0?: string; windowsVerbatimArguments?: true }>;

// The MSYS runtime expands an unquoted `*` or `@file`, and reads each \\ in quotes as one \.
const msysArgument = (arg: string) => `"${arg.replace(/["\\]/g, '\\$&')}"`;

// Bash converts a word such as `/c` to a Windows path for a native program, so it starts only the other programs.
export function gateStart(command: readonly string[], windows?: Readonly<{ bash: string; native?: string }>): Start {
  const [file = '', ...args] = command;
  if (!windows) return { file, args };
  if (windows.native) return { file: windows.native, args };
  return {
    file: windows.bash,
    args: ['-c', 'exec -- "$@"', 'gate', ...command].map(msysArgument),
    argv0: 'bash',
    windowsVerbatimArguments: true,
  };
}

async function openLog({ folder, task }: GateInput): Promise<{ file: FileHandle; log: string }> {
  try {
    await mkdir(folder, { recursive: true });
    await writeFile(`${dirname(folder)}/.gitignore`, '*\n', { flag: 'wx' }).catch(ignoreExisting);
    for (let k = 1; ; k++) {
      const log = `${folder}/gate-${task}-${k}.log`;
      const file = await open(log, 'wx').catch(ignoreExisting);
      if (file) return { file, log };
    }
  } catch (error) {
    throw new HandoffError(`cannot write a gate log in ${folder}: ${messageOf(error)}`, exits.blocked);
  }
}

function ignoreExisting(error: NodeJS.ErrnoException): undefined {
  if (error.code !== 'EEXIST') throw error;
}

function endOf(
  { file, args, ...quotes }: Start,
  cwd: string,
  env: NodeJS.ProcessEnv,
  output: number,
): Promise<GateEnd> {
  const ended = new Promise<GateEnd>((done, fail) => {
    const child = spawn(file, args, {
      cwd,
      env,
      stdio: ['ignore', output, output],
      ...quotes,
    });
    child.once('error', (error) => done({ kind: 'unstarted', reason: error.message }));
    const exitCode = process.platform === 'win32' && child.pid ? windowsExitCode(child.pid) : null;
    // A descendant can hold the log open after the gate ends, and close can wait for that descendant.
    child.once('exit', (code, name) => {
      try {
        done(name ? { kind: 'signal', name } : { kind: 'exit', code: exitCode ? exitCode() : (code ?? 1) });
      } catch (error) {
        fail(error);
      }
    });
  });
  return ended.catch((error) => ({ kind: 'unstarted', reason: messageOf(error) }));
}

// `type -P` finds no script without a shebang line, because such a file has no execute permission there.
const findProgram = `shopt -s nocasematch
word=$(cat)
found=$(type -P -- "$word") || { [[ $word == */* && -f $word ]] && found=$word; } || exit 1
[[ ! $found -ef $found.exe || $found == *.exe ]] || found+=.exe
cygpath -wp -- "$PATH" || exit 1
[[ $found != *.@(exe|com) ]] || grep -qF msys-2.0.dll -- "$found" || cygpath -aw -- "$found"`;

async function start({ checkout, command }: GateInput, output: number): Promise<GateEnd> {
  const env = childEnv();
  if (process.platform !== 'win32') return endOf(gateStart(command), checkout, env, output);
  const [word = ''] = command;
  if (/\.(?:cmd|bat)$/i.test(word))
    return { kind: 'unstarted', reason: `${word} is a batch file; run it as /bin/sh -c '<command>'` };
  const bash = await findBash();
  const found = await run(bash, ['-c', findProgram], { cwd: checkout, input: word });
  if (found.code !== 0) return { kind: 'unstarted', reason: `${word}: command not found` };
  const [path, native] = found.stdout.split('\n');
  return endOf(gateStart(command, { bash, native }), checkout, { ...env, PATH: path }, output);
}

const endLine = (end: GateEnd) => {
  if (end.kind === 'exit') return `exit status: ${end.code}`;
  return end.kind === 'signal' ? `signal: ${end.name}` : `not started: ${end.reason}`;
};

export async function runGate(input: GateInput): Promise<{ end: GateEnd; log: string }> {
  const { file, log } = await openLog(input);
  try {
    await file.write(`command: ${JSON.stringify(input.command)}\n`);
    const end = await start(input, file.fd);
    await file.write(`\n${endLine(end)}\n`);
    return { end, log };
  } finally {
    await file.close();
  }
}
