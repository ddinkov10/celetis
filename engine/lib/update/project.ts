import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { locateCheckouts } from '../command/operation.ts';
import { readEngine } from '../install/installation.ts';
import { bunArgs, run } from '../process/process.ts';
import type { Part } from './offer.ts';

export function checkHost(parts: readonly Part[], selected: string | undefined): string | null {
  if (selected !== undefined) return selected;
  const found = parts.filter((part) => part.part !== 'engine' && 'installed' in part);
  return (found.find((part) => part.part === 'claude') ?? found[0])?.part ?? null;
}

export function needLine(main: string, code: number): string | null {
  if (code === 0) return null;
  return code === 3
    ? `update: this project needs /celetis:setup: open a fresh session in ${main}, run /celetis:setup, then run celetis daemon start`
    : `update: the check of this project did not complete; run celetis setup status in ${main}`;
}

const write = (data: string | Uint8Array) => new Promise<void>((done) => process.stdout.write(data, () => done()));

export async function checkProject(cwd: string, host: string | null): Promise<void> {
  if (host === null) return;
  let main = cwd;
  let code = 1;
  let report = '';
  try {
    const checkout = await locateCheckouts(cwd, 'start');
    if (checkout.main === null || !existsSync(join(checkout.main, '.celetis.yaml'))) return;
    main = checkout.main;
    const engine = await readEngine();
    if (engine !== null) {
      const result = await run(process.execPath, bunArgs(engine.entry, ['--agent', host, 'setup', 'status']), {
        cwd,
        timeout: 60_000,
        bytes: true,
      });
      code = result.code;
      report = result.stdout;
    }
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
  }
  const line = needLine(main, code);
  if (line === null) return;
  await write(`${line}\n`);
  if (code === 3) await write(Buffer.from(report, 'latin1'));
}
