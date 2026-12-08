import { readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, parse } from 'node:path';
import { hostNames, type LabRecord, labHomes, sameFolder } from './environment.ts';

const windows = process.platform === 'win32';

export type ControlAnswer = {
  home: string | null;
  userprofile: string | null;
  keys: string[];
  resolved: Record<string, string | null>;
};

function heldBy(bin: string, name: string): boolean {
  return Bun.which(name, { PATH: bin }) !== null;
}

function binNames(bin: string): string[] {
  return readdirSync(bin).flatMap((file) => {
    const { name, ext } = parse(file);
    const program = windows ? (/^\.(exe|cmd|bat)$/i.test(ext) ? name : null) : file;
    return program && heldBy(bin, program) ? [program] : [];
  });
}

export function controlNames(record: LabRecord): string[] {
  return [...new Set([...hostNames, ...record.bins.flatMap(binNames)])];
}

export function judgeControl(answer: ControlAnswer, record: LabRecord): string[] {
  const { home, profile } = labHomes(process.env, record);
  const lines: string[] = [];
  const same = (value: string | null, expected: string) => value !== null && sameFolder(value, expected);
  if (!same(answer.home, home)) lines.push(`herdr-lab: control: HOME is ${answer.home}, not ${home}`);
  if (windows && !same(answer.userprofile, profile))
    lines.push(`herdr-lab: control: USERPROFILE is ${answer.userprofile}, not ${profile}`);
  for (const name of controlNames(record)) {
    const path = answer.resolved[name] ?? null;
    const holders = record.bins.filter((bin) => heldBy(bin, name));
    const allowed = holders.length ? holders : record.bins;
    if (path === null) {
      if (holders.length) lines.push(`herdr-lab: control: ${name} does not resolve into a --bin folder`);
      continue;
    }
    if (name === 'claude' && record.host === 'claude' && !holders.length) continue;
    if (!allowed.some((bin) => sameFolder(dirname(path), bin)))
      lines.push(`herdr-lab: control: ${name} resolves to ${path}, not into a --bin folder`);
  }
  return lines;
}

if (import.meta.main) {
  const [file, ...names] = process.argv.slice(2);
  if (!file) {
    console.error('usage: control.ts <answer file> <name>...');
    process.exit(2);
  }
  const answer: ControlAnswer = {
    home: process.env.HOME ?? null,
    userprofile: process.env.USERPROFILE ?? null,
    keys: Object.keys(process.env).sort(),
    resolved: Object.fromEntries(names.map((name) => [name, Bun.which(name, { PATH: process.env.PATH })])),
  };
  writeFileSync(`${file}.part`, `${JSON.stringify(answer)}\n`);
  renameSync(`${file}.part`, file);
}
