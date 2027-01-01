import { HostError } from '../command/errors.ts';
import type { ExitCode } from '../contract/contract.ts';

export const removed = 'the engine version of this daemon was removed after an update; start the daemon again';

export const die = (message: string, code: ExitCode): never => {
  throw new HostError(`daemon: ${message}`, code);
};
