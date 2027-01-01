import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from './lib/command/operation.ts';
import { ConfigError } from './lib/config/core.ts';
import { type ExitCode, exits } from './lib/contract/contract.ts';
import { hostAdapter, type Need, requireCan } from './lib/host/hosts.ts';
import { elsewhereLine } from './lib/project/project.ts';
import { Setup } from './lib/setup/command/command.ts';
import { hasConfig } from './lib/setup/command/config.ts';
import { parseCommand } from './lib/setup/command/options.ts';
import { setupStatus } from './lib/setup/status.ts';
import { installRecorder, markDefect } from './lib/state/events.ts';

const need: Need = { kind: 'setup', command: 'setup' };

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    const input = parseCommand(args);
    const selection = { explicit, environment: process.env.CELETIS_AGENT };
    if (input.command === 'status') {
      const status = await createOperation(await locateCheckouts(process.cwd()), selection, 'host');
      requireCan(status.host, need, 'celetis');
      return await setupStatus(status);
    }
    const checkout = await locateCheckouts(process.cwd(), 'start');
    if (checkout.others.length)
      throw new HostError(elsewhereLine(checkout.activeTop as string, checkout.others), exits.prerequisite);
    const config = input.command === 'lane' && checkout.main !== null && (await hasConfig(checkout.main));
    const operation = await createOperation(checkout, selection, config ? 'main' : 'host');
    requireCan(operation.host, need, 'celetis');
    await hostAdapter(operation.host).checkHome();
    return await new Setup(operation).execute(input);
  } catch (error) {
    if (!(error instanceof ConfigError)) markDefect(error);
    const message = error instanceof Error ? error.message : String(error);
    if (message) console.error(message);
    return error instanceof HostError ? error.code : exits.internal;
  }
}

if (import.meta.main) {
  installRecorder('setup');
  process.exitCode = await main(process.argv.slice(2));
}
