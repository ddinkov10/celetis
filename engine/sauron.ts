import { requestOpen } from './lib/chief/request.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput, locateCheckouts } from './lib/command/operation.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { eye, inColor } from './lib/daemon/eye.ts';
import { installRecorder } from './lib/state/events.ts';

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    if (args.length) throw new HostError(usage('sauron'), exits.usage);
    const { common, main } = await locateCheckouts(process.cwd());
    if (common === null || main === null) throw new HostError('chief: this folder is no Git checkout', exits.usage);
    const head = `${eye(inColor(process.stdout, process.env))}\n`;
    return await requestOpen({ common, main }, explicit, { form: 'chief', auto: true, head });
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

if (import.meta.main) {
  installRecorder('sauron');
  process.exitCode = await main(process.argv.slice(2));
}
