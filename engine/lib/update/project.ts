import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { locateCheckouts } from '../command/operation.ts';
import { printable } from '../config/core.ts';
import { setupSuggestion } from '../contract/contract.ts';
import { readEngine } from '../install/installation.ts';
import { bunArgs, run } from '../process/process.ts';
import type { Part } from './offer.ts';

export function checkHost(parts: readonly Part[], selected: string | undefined): string | null {
  if (selected !== undefined) return selected;
  const found = parts.filter((part) => part.part !== 'engine' && 'installed' in part);
  return (found.find((part) => part.part === 'claude') ?? found[0])?.part ?? null;
}

export function projectOutput(main: string, code: number, report: Buffer): Buffer {
  const shownMain = printable(main);
  if (code === 0) {
    const found = report
      .toString('latin1')
      .split('\n')
      .filter((line) => line.startsWith(setupSuggestion));
    if (!found.length) return Buffer.alloc(0);
    return Buffer.concat([
      Buffer.from(
        `update: a setup run is suggested for this project: open a fresh session in ${shownMain} and run /celetis:setup\n`,
      ),
      ...found.flatMap((line) => [
        Buffer.from('  • '),
        Buffer.from(`${line.slice(setupSuggestion.length)}\n`, 'latin1'),
      ]),
    ]);
  }
  if (code !== 3)
    return Buffer.from(
      `update: the check of this project did not complete; run celetis setup status in ${shownMain}\n`,
    );
  return Buffer.concat([
    Buffer.from(
      `update: this project needs /celetis:setup: open a fresh session in ${shownMain}, run /celetis:setup, then run celetis daemon start\n`,
    ),
    report,
  ]);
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
        cwd: main,
        timeout: 60_000,
        bytes: true,
      });
      code = result.code;
      report = result.stdout;
    }
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
  }
  const output = projectOutput(main, code, Buffer.from(report, 'latin1'));
  if (output.length) await write(output);
}
