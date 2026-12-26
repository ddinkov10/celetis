import { readlink, realpath } from 'node:fs/promises';
import { run } from '../../engine/lib/process/process.ts';
import { terminateWindowsProcess, windowsChildren, windowsProcess } from '../../engine/lib/process/windows.ts';

export function jobName(id: string): string {
  return `Local\\${id}`;
}

export function token(id: string): RegExp {
  return new RegExp(`(^|\\s)HC_SESSION=${id}(\\s|$)`);
}

export interface Row {
  pid: number;
  ppid: number;
  stat: string;
  args: string;
  environment: string | null;
}

export function environmentOf(withEnvironment: string, args: string): string | null {
  const text = withEnvironment.trimStart();
  const argv = args.trimStart();
  return text.startsWith(argv) ? text.slice(argv.length) : null;
}

export async function processTable(): Promise<Row[]> {
  const env = { ...process.env, LC_ALL: 'C' };
  const [full, plain] = await Promise.all([
    run('ps', ['ewwax', '-o', 'pid=,ppid=,stat=,command='], { env }),
    run('ps', ['wwax', '-o', 'pid=,command='], { env }),
  ]);
  if (full.code !== 0 || plain.code !== 0)
    throw new Error(`ps failed: ${(full.stderr || plain.stderr).trim().split('\n')[0]}`);
  const args = new Map<number, string>();
  for (const line of plain.stdout.split('\n')) {
    const match = /^\s*(\d+)\s(.*)$/.exec(line);
    if (match) args.set(Number(match[1]), match[2] ?? '');
  }
  const rows: Row[] = [];
  for (const line of full.stdout.split('\n')) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\S+)\s(.*)$/.exec(line);
    if (!match) continue;
    const pid = Number(match[1]);
    const argv = args.get(pid);
    rows.push({
      pid,
      ppid: Number(match[2]),
      stat: match[3] ?? '',
      args: argv ?? '',
      environment: argv === undefined ? null : environmentOf(match[4] ?? '', argv),
    });
  }
  return rows;
}

export function labProcesses(rows: Row[], id: string): Row[] {
  const parents = new Map(rows.map((row) => [row.pid, row.ppid]));
  const own = new Set<number>();
  for (let pid: number | undefined = process.pid; pid && !own.has(pid); pid = parents.get(pid)) own.add(pid);
  const lab = token(id);
  return rows.filter((row) => lab.test(row.environment ?? '') && !row.stat.includes('Z') && !own.has(row.pid));
}

async function openFile(pid: number, descriptor: 'cwd' | 'txt'): Promise<string | null> {
  if (process.platform === 'linux')
    return readlink(`/proc/${pid}/${descriptor === 'txt' ? 'exe' : 'cwd'}`).catch(() => null);
  const files = await run('lsof', ['-p', String(pid), '-Fn', '-a', '-d', descriptor], {
    env: { ...process.env, LC_ALL: 'C' },
  });
  const name = files.stdout.split('\n').find((line) => line.startsWith('n'));
  return files.code === 0 && name ? name.slice(1) : null;
}

export async function executableOf(row: Row): Promise<string[] | null> {
  const executable = await openFile(row.pid, 'txt');
  if (executable === null) return null;
  const script = row.args
    .trimStart()
    .split(/\s+/)
    .slice(1)
    .find((word) => !word.startsWith('-'));
  const real = script?.startsWith('/') ? await realpath(script).catch(() => null) : null;
  return real === null ? [executable] : [executable, real];
}

export function folderOf(pid: number): Promise<string | null> {
  return openFile(pid, 'cwd');
}

export function descendants(rows: Row[], pid: number): number[] {
  const tree = [pid];
  for (let index = 0; index < tree.length; index++)
    for (const row of rows) if (row.ppid === tree[index] && !tree.includes(row.pid)) tree.push(row.pid);
  return tree;
}

export function endWindowsTree(pid: number, start: string): { pid: number; start: string }[] {
  const tree = [{ pid, start }];
  for (let index = 0; index < tree.length; index++) {
    const parent = tree[index] as { pid: number; start: string };
    for (const child of windowsChildren(parent.pid) ?? []) {
      const shown = windowsProcess(child);
      if (shown.state === 'runs' && BigInt(shown.start) > BigInt(parent.start))
        tree.push({ pid: child, start: shown.start });
    }
  }
  for (const member of tree) terminateWindowsProcess(member.pid, member.start, 1);
  return tree;
}
