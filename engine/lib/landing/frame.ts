import { constants } from 'node:os';
import { CodeHostError } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { createOperation, type HostSelection, locateCheckouts } from '../command/operation.ts';
import type { Config } from '../config/core.ts';
import { type ExitClass, type ExitCode, exits, signalExit } from '../contract/contract.ts';
import { hostAdapter, requireCan } from '../host/hosts.ts';
import { runGit } from '../process/git.ts';
import { type Services, services } from '../services/services.ts';
import { TrackerError } from '../tracker/tracker.ts';
import { trunkOf } from '../trunk/trunk.ts';

export const described = (error: unknown) => (error instanceof Error ? error.message : String(error));
export type Landed = Readonly<{ trunk: string }>;
export type LandingEnd = Readonly<{
  status: ExitCode;
  defect: Readonly<{ error: unknown }> | null;
  landed: Landed | null;
}>;

export type LandingTools = Readonly<{
  main: string;
  top: string;
  folder: string;
  common: string;
  config: Config;
  cloud: boolean;
  signal: AbortSignal;
  git(args: string[], refusal?: readonly [ExitClass, string], at?: string): Promise<string>;
  gitRaw(args: string[], at?: string): Promise<{ code: number; stdout: string; stderr: string }>;
  tracked<T>(call: (services: Services) => Promise<T>, quiet?: boolean): Promise<T>;
  checked<T>(call: (services: Services) => Promise<T>, message: string): Promise<T>;
  die(outcome: ExitClass, message: string): never;
  interrupted(): void;
  stopped(): ExitCode;
  emitError(error: unknown): void;
  sameSettings(defaultBranch: string): Promise<Config>;
  setCleanup(text: string): void;
  setLanded(landed: Landed | null): void;
  keepLanded(): void;
}>;
class Classified extends HostError {}
const suiteOf = (config: Config | undefined) => (config?.landing === 'merge' ? config.suite : undefined);

export async function framed(
  selection: HostSelection,
  main: string,
  signal: AbortSignal,
  work: (tools: LandingTools) => Promise<LandingEnd>,
): Promise<LandingEnd> {
  let cleanup = '';
  let landed: Landed | null = null;
  let onTrunk = false;
  const stopped = () =>
    signal.reason instanceof HostError ? signal.reason.code : signalExit(constants.signals.SIGTERM);
  const die = (outcome: ExitClass, message: string): never => {
    throw new Classified(`land: ${outcome}: ${message}`, exits[outcome]);
  };
  const interrupted = () => {
    if (signal.aborted) throw new HostError('', stopped());
  };
  const emitError = (error: unknown) => {
    const text = described(error);
    if (text) process.stderr.write(text.endsWith('\n') ? text : `${text}\n`);
  };
  try {
    const operation = await createOperation(await locateCheckouts(main), selection, 'main');
    try {
      requireCan(operation.host, { kind: 'landing', command: 'land' }, 'celetis');
    } catch (error) {
      throw new Classified((error as HostError).message, exits.prerequisite);
    }
    const common = operation.checkout.common as string;
    const config = operation.mainConfig as Config;
    await hostAdapter(operation.host).checkHome();
    const gitRaw = async (args: string[], at = main) => {
      interrupted();
      return runGit(args, { cwd: at, signal });
    };
    const git = async (args: string[], refusal?: readonly [ExitClass, string], at = main) => {
      const result = await gitRaw(args, at);
      if (result.code !== 0) {
        if (refusal) {
          emitError(result.stderr);
          die(...refusal);
        }
        throw new HostError(result.stderr.trimEnd(), exits.blocked);
      }
      process.stderr.write(result.stderr);
      return result.stdout.trimEnd();
    };
    const tracked = async <T>(call: (services: Services) => Promise<T>, quiet = false): Promise<T> => {
      interrupted();
      const gh = services(config, main, signal);
      let result: T;
      try {
        result = await call(gh);
      } catch (error) {
        interrupted();
        if (!(error instanceof TrackerError || error instanceof CodeHostError)) throw error;
        if (!quiet && error.stderr === null) process.stderr.write(gh.tracker.stderr());
        throw new HostError(error.text, exits.blocked);
      }
      if (!quiet) process.stderr.write(gh.tracker.stderr());
      return result;
    };
    const checked = async <T>(call: (services: Services) => Promise<T>, message: string): Promise<T> => {
      try {
        return await tracked(call);
      } catch (error) {
        interrupted();
        emitError(error);
        return die('blocked', message);
      }
    };
    const sameSettings = async (defaultBranch: string): Promise<Config> => {
      const fresh = await createOperation(await locateCheckouts(main), operation.selection, 'main');
      if (fresh.mainConfig?.landing !== config.landing || suiteOf(fresh.mainConfig) !== suiteOf(config))
        die('blocked', 'the landing mechanism changed; invoke landing again');
      if (trunkOf(fresh.mainConfig, defaultBranch) !== trunkOf(config, defaultBranch))
        die('blocked', 'the trunk changed; invoke landing again');
      if (fresh.checkout.main !== operation.checkout.main || fresh.checkout.common !== common)
        die('blocked', 'the checkout changed; invoke landing again');
      return fresh.mainConfig as Config;
    };
    return await work({
      main,
      top: operation.checkout.mainTop as string,
      folder: operation.checkout.folder as string,
      common,
      config,
      cloud: hostAdapter(operation.host).cloudSession(process.env),
      signal,
      git,
      gitRaw,
      tracked,
      checked,
      die,
      interrupted,
      stopped,
      emitError,
      sameSettings,
      setCleanup: (text) => {
        cleanup = text;
      },
      setLanded: (value) => {
        landed = value;
      },
      keepLanded: () => {
        onTrunk = true;
      },
    });
  } catch (error) {
    const defect = error instanceof HostError || signal.aborted ? null : { error };
    const kept = onTrunk ? landed : null;
    if (cleanup) {
      if (!signal.aborted) emitError(error);
      if (signal.aborted || !(error instanceof Classified && error.code === exits.cleanup))
        console.error(`land: cleanup: ${cleanup}`);
      return { status: exits.cleanup, defect, landed };
    }
    if (signal.aborted) return { status: stopped(), defect, landed: kept };
    if (error instanceof Classified || !(error instanceof HostError)) {
      emitError(error);
      return { status: error instanceof HostError ? error.code : exits.internal, defect, landed: kept };
    }
    const outcome: ExitClass = error.code === exits.usage ? 'usage' : 'blocked';
    emitError(`land: ${outcome}: ${error.message}`);
    return { status: exits[outcome], defect, landed: kept };
  }
}
