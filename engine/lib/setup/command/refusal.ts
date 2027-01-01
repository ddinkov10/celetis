import { CodeHostError } from '../../code-host/code-host.ts';
import { HostError } from '../../command/errors.ts';
import { type ExitCode, exits } from '../../contract/contract.ts';
import { TrackerError } from '../../tracker/tracker.ts';
import { ambiguousJSON } from '../wiring.ts';

export function fail(message: string, code: ExitCode = exits.prerequisite): never {
  throw new HostError(`setup: ${message}`, code);
}

export async function fromGitHub<T>(call: Promise<T>, message: string): Promise<T> {
  return call.catch((error: unknown) => {
    if (!(error instanceof TrackerError || error instanceof CodeHostError)) throw error;
    process.stderr.write(error.stderr ?? `${error.text}\n`);
    return fail(message, exits.blocked);
  });
}

export function checkJSONKeys(path: string, source: string): void {
  if (ambiguousJSON(source)) fail(`${path} is ambiguous; fix duplicate object keys first`);
}
