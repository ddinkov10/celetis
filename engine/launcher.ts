import { writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { HostError } from './lib/command/errors.ts';
import { commandInput, locateCheckouts } from './lib/command/operation.ts';
import { readConfig } from './lib/config/config.ts';
import { ConfigError } from './lib/config/core.ts';
import {
  commands,
  type ExitCode,
  exits,
  helpText,
  launcherForms,
  updateHint,
  usageLine,
} from './lib/contract/contract.ts';
import { noticesOf } from './lib/contract/deprecated.ts';
import { requireBun } from './lib/host/host.ts';
import { bunArgs, childEnv } from './lib/process/process.ts';
import { engineRevision, manifestVersion } from './lib/release/release.ts';
import { selectEngine } from './lib/source/source.ts';
import { installRecorder, passOn } from './lib/state/events.ts';
import type { TrackerKind } from './lib/tracker/grammar.ts';
import { execConsumer } from './lib/update/lock.ts';

async function projectTracker(): Promise<TrackerKind> {
  try {
    const { main, mainTop, others } = await locateCheckouts(process.cwd(), 'start');
    if (main === null || mainTop === null) return 'github';
    return readConfig(others[0] === undefined ? main : join(mainTop, others[0])).tracker;
  } catch (error) {
    if (error instanceof HostError || error instanceof ConfigError) return 'github';
    throw error;
  }
}

const forms = [...commands.flatMap((each) => each.forms), ...launcherForms];
const helpWords = launcherForms.flatMap(({ words: [word] }) => (word && word !== '--version' ? [word] : []));

// A warning never changes the exit code, so a closed stderr is ignored.
function warn(line: string): void {
  try {
    writeSync(2, line);
  } catch {}
}

export async function main(argv: string[]): Promise<ExitCode> {
  installRecorder('launcher');
  try {
    requireBun();
    const { args, explicit } = commandInput(argv);
    const root = dirname(import.meta.dir);
    const selected = await selectEngine({
      argv: args,
      host: explicit ?? process.env.CELETIS_AGENT,
      cwd: process.cwd(),
      own: root,
    });
    if (selected.kind === 'pass')
      return passOn(
        await execConsumer(
          process.execPath,
          [process.execPath, ...bunArgs(join(selected.root, 'engine', 'celetis'), argv)],
          childEnv(),
        ),
      );
    for (const notice of noticesOf(args, forms)) warn(`celetis: ${notice}\n`);
    if (helpWords.includes(args[0] ?? '')) {
      console.log(helpText);
      return exits.done;
    }
    if (args.length === 1 && args[0] === '--version') {
      const version = await manifestVersion(root);
      const revision = await engineRevision(root);
      console.log(version === null ? revision : `${version} (${revision})`);
      return exits.done;
    }
    if (args.length === 0) {
      console.log(helpText);
      return exits.usage;
    }
    const name = args.shift() ?? '';
    const missing = new HostError(
      `celetis: the engine has no command ${name}\nceletis: celetis help lists the commands\n${updateHint}`,
      exits.usage,
    );
    const known = commands.find(({ command }) => command === name)?.command;
    if (!known) throw missing;
    if (known !== 'capscore' && args.at(-1) === '--help' && !args.includes('--')) {
      console.log(usageLine(known).replaceAll(' | ', '\n'));
      return exits.done;
    }
    const entry = join(import.meta.dir, `${name}.ts`);
    const forwarded = explicit === undefined ? args : ['--agent', explicit, ...args];
    // `entry` takes no issue key, and it reads no project file for a skill of another plugin.
    const env = name === 'entry' ? childEnv() : { ...childEnv(), CELETIS_TRACKER: await projectTracker() };
    return passOn(await execConsumer(process.execPath, [process.execPath, ...bunArgs(entry, forwarded)], env));
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
