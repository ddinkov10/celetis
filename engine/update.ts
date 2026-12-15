import { styleText } from 'node:util';
import { confirm } from './lib/command/confirm.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput } from './lib/command/operation.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { requireBun } from './lib/host/host.ts';
import { runGit } from './lib/process/git.ts';
import { releaseParts } from './lib/release/release.ts';
import { installRecorder, markDefect } from './lib/state/events.ts';
import type { Changes, PartName } from './lib/update/changes.ts';
import { guideWarnings, majorNotice } from './lib/update/majors.ts';
import {
  failureLines,
  offerLines,
  type Paint,
  partName,
  partRow,
  question,
  safeText,
  updated,
  upToDate,
} from './lib/update/output.ts';
import { checkHost, checkProject } from './lib/update/project.ts';
import { executeUpdate, inspectUpdate, offerUpdate, type UpdateCheck } from './lib/update/updater.ts';

const paint: Paint = (style, text) => styleText(style, text);
const errorPaint: Paint = (style, text) => styleText(style, text, { stream: process.stderr });

async function check(cwd: string): Promise<ExitCode> {
  const checked = await inspectUpdate(cwd);
  console.log(JSON.stringify(checked.parts, null, 2));
  if (checked.error !== null) console.error(safeText(checked.error));
  return checked.parts.some((part) => 'error' in part) ? exits.blocked : exits.done;
}

export async function update(
  { check: checked, changes }: { check: UpdateCheck; changes: Changes[] },
  selected: string | undefined,
): Promise<ExitCode> {
  if (checked.error) {
    console.log(checked.parts.map((part) => partRow(part, [])).join('\n'));
    throw new HostError(
      checked.error,
      checked.parts.some((part) => 'error' in part) ? exits.blocked : exits.prerequisite,
    );
  }
  const engine = checked.parts.find((part) => part.part === 'engine');
  if (!engine || !('to' in engine)) throw new HostError('update: no installed engine was inspected', exits.blocked);
  const offer = checked.offer;
  if (!offer) {
    console.log(upToDate(checked.parts, paint));
    for (const notice of majorNotice(checked.parts, checked.newMajor)) console.log(notice);
    await checkProject(process.cwd(), checkHost(checked.parts, selected));
    return exits.done;
  }
  console.log(offerLines(checked.parts, changes, paint).join('\n'));
  for (const warning of guideWarnings(checked.parts)) console.log(warning);
  const answer = await confirm(question(checked.parts, changes, paint));
  if (answer === 'no-terminal')
    throw new HostError(
      'update: run celetis update in an interactive terminal to review and confirm the update',
      exits.prerequisite,
    );
  if (answer === 'no') {
    console.log(styleText('dim', 'Nothing changed.'));
    return exits.done;
  }
  const row: { started: boolean; open: PartName | null } = { started: false, open: null };
  const result = await executeUpdate(
    offer,
    ({ part, state }) => {
      if (state === 'started') {
        if (!row.started) process.stdout.write('Updating');
        row.started = true;
        row.open = part;
        return;
      }
      process.stdout.write(` ${styleText('green', '✓')} ${partName(part)}`);
      row.open = null;
    },
    process.pid,
  );
  if (row.open) process.stdout.write(` ${styleText('red', '✗')} ${partName(row.open)}`);
  if (row.started) process.stdout.write('\n');
  if (!result.ok) {
    const failed = row.open
      ? (await inspectUpdate(process.cwd(), offer.request).catch(() => null))?.parts.find(
          (part) => part.part === row.open,
        )
      : undefined;
    const lines = failureLines(
      {
        parts: checked.parts,
        error: result.error ?? '',
        open: row.open,
        now: failed,
        completed: result.completed,
        incomplete: result.incomplete,
      },
      errorPaint,
    );
    process.stderr.write(`${lines.join('\n')}\n`);
    return exits.blocked;
  }
  console.log(updated(checked.parts, changes, paint));
  for (const notice of majorNotice(checked.parts, result.newMajor)) console.log(notice);
  await checkProject(process.cwd(), checkHost(checked.parts, selected));
  return exits.done;
}

async function requested(text: string | undefined): Promise<string | null> {
  if (
    text === undefined ||
    text.startsWith('-') ||
    [...text].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  )
    return null;
  if (releaseParts(text) !== null) return text;
  if (/^v\d+\.\d+\.\d+/.test(text)) return null;
  const checked = await runGit(['check-ref-format', '--branch', text], { cwd: '/' });
  return checked.code === 0 && checked.stdout.trimEnd() === text ? text : null;
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    requireBun();
    const { args, explicit } = commandInput(argv);
    if (args.length === 1 && args[0] === 'check') return await check(process.cwd());
    const request = args.length === 2 && args[0] === '--to' ? await requested(args[1]) : null;
    if (args.length && request === null) throw new HostError(usage('update'), exits.usage);
    return await update(await offerUpdate(process.cwd(), request), explicit ?? process.env.CELETIS_AGENT);
  } catch (error) {
    markDefect(error);
    process.stderr.write(`${safeText(error instanceof Error ? error.message : String(error))}\n`);
    return error instanceof HostError ? error.code : exits.internal;
  }
}

if (import.meta.main) {
  installRecorder('update');
  process.exitCode = await main(process.argv.slice(2));
}
