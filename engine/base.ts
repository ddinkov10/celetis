import { CodeHostError } from './lib/code-host/code-host.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from './lib/command/operation.ts';
import { type Config, printable } from './lib/config/core.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { hostAdapter } from './lib/host/hosts.ts';
import { services } from './lib/services/services.ts';
import { installRecorder } from './lib/state/events.ts';
import { trunkOf } from './lib/trunk/trunk.ts';
import { proposedBase } from './lib/workflow/base.ts';

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    if (args.length > 0) {
      console.error(usage('base'));
      return exits.usage;
    }
    const cwd = process.cwd();
    const operation = await createOperation(
      await locateCheckouts(cwd),
      { explicit, environment: process.env.CELETIS_AGENT },
      'main',
    );
    await hostAdapter(operation.host).checkHome();
    const { codeHost } = services(operation.mainConfig as Config, cwd);
    const { defaultBranch } = await codeHost.repository().catch((error: unknown) => {
      if (!(error instanceof CodeHostError)) throw error;
      throw new HostError(
        [(error.stderr ?? error.text).trimEnd(), `cannot read the default branch from ${codeHost.name}`]
          .filter(Boolean)
          .join('\n'),
        exits.blocked,
      );
    });
    const trunk = trunkOf(operation.mainConfig, defaultBranch);
    console.log(JSON.stringify({ base: await proposedBase(cwd, trunk), default: defaultBranch, trunk }));
    return exits.done;
  } catch (error) {
    if (error instanceof HostError) {
      if (error.message) console.error(printable(error.message.trimEnd()));
      return error.code;
    }
    throw error;
  }
}

if (import.meta.main) {
  installRecorder('base');
  process.exitCode = await main(process.argv.slice(2));
}
