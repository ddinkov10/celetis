import { realpathSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { run } from '../../engine/lib/process/process.ts';
import { openJob, processImage, windowsProcess } from '../../engine/lib/process/windows.ts';
import { type Exec, terminalState } from '../../engine/lib/terminal/terminal.ts';
import { type LabRecord, labEnvironment, type RealProgram, readLab, readSeeds, rootOf } from './environment.ts';
import {
  descendants,
  endWindowsTree,
  executableOf,
  folderOf,
  jobName,
  labProcesses,
  processTable,
} from './processes.ts';

const windows = process.platform === 'win32';
const id = process.argv[2] ?? '';
if (!id) {
  console.error('usage: watch.ts <id>');
  process.exit(2);
}
const root = rootOf(id);
const job = windows ? openJob(jobName(id)) : null;
if (windows && !job) process.exit(1);
console.log('ready');

const fold = (path: string) => (windows ? path.toLowerCase() : path);
const reported = new Set<string>();
const endedSeeds = new Set<string>();

function violation(line: string): Promise<void> {
  return appendFile(join(root, 'violations'), `${new Date().toISOString()} ${line}\n`);
}

function programOf(record: LabRecord, paths: string[]): RealProgram | null {
  const seen = new Set(paths.map(fold));
  return (
    record.programs.find((program) => {
      if (windows && !/\.exe$/i.test(program.path)) return false;
      let real = program.path;
      try {
        real = realpathSync.native(program.path);
      } catch {}
      return seen.has(fold(program.path)) || seen.has(fold(real));
    }) ?? null
  );
}

async function watchWindows(record: LabRecord): Promise<void> {
  for (const pid of job?.members() ?? []) {
    if (pid === process.pid) continue;
    const shown = windowsProcess(pid);
    if (shown.state !== 'runs' || reported.has(`${pid} ${shown.start}`)) continue;
    const image = processImage(pid);
    const program = image === null ? null : programOf(record, [image]);
    if (!program) continue;
    endWindowsTree(pid, shown.start);
    reported.add(`${pid} ${shown.start}`);
    await violation(`real program ${program.name} ${program.path} pid ${pid} in an unknown folder`);
  }
}

async function watchPosix(record: LabRecord): Promise<void> {
  const rows = await processTable();
  for (const row of labProcesses(rows, id)) {
    if (reported.has(`${row.pid} ${row.args}`)) continue;
    const paths = await executableOf(row);
    const program = paths === null ? null : programOf(record, paths);
    if (!program) continue;
    const folder = (await folderOf(row.pid)) ?? 'an unknown folder';
    for (const pid of descendants(rows, row.pid))
      try {
        process.kill(pid, 'SIGKILL');
      } catch {}
    reported.add(`${row.pid} ${row.args}`);
    await violation(`real program ${program.name} ${program.path} pid ${row.pid} in ${folder}`);
  }
}

async function watchSeeds(record: LabRecord): Promise<void> {
  const env = labEnvironment(process.env, record);
  const exec: Exec = (file, args, options) =>
    run(file === 'hc' ? (Bun.which('hc', { PATH: env.PATH }) ?? file) : file, args, {
      ...options,
      env,
      windowsHide: true,
    });
  for (const seed of await readSeeds(root)) {
    if (endedSeeds.has(seed) || (await terminalState(seed, exec)) !== 'ended') continue;
    endedSeeds.add(seed);
    await violation(`seed terminal ${seed} ended`);
  }
}

async function every(tick: (record: LabRecord) => Promise<void>): Promise<never> {
  for (;;) {
    const record = await readLab(root).catch(() => null);
    if (record) await tick(record).catch(() => {});
    await Bun.sleep(500);
  }
}

await Promise.all([every(windows ? watchWindows : watchPosix), every(watchSeeds)]);
