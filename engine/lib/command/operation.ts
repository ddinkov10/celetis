import { lstatSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { readAgentOrder } from '../agent/order.ts';
import { engineReader, readConfigSource } from '../config/config.ts';
import {
  type AgentChoice,
  type Config,
  ConfigError,
  formatConfigError,
  type Host,
  validateConfig,
} from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { selectHost } from '../host/host.ts';
import { hostChoices } from '../host/names.ts';
import { commonDir, mainCheckout, runGit } from '../process/git.ts';
import { findProject } from '../project/project.ts';
import { useGrammar } from '../tracker/grammar.ts';
import { HostError } from './errors.ts';

export type CheckoutIdentity = Readonly<{
  cwd: string;
  main: string | null;
  active: string | null;
  mainTop: string | null;
  activeTop: string | null;
  folder: string | null;
  common: string | null;
}>;
export type HostSelection = Readonly<{
  explicit?: string;
  environment?: string;
  saved?: Host;
}>;
export type Operation = Readonly<{
  checkout: CheckoutIdentity;
  selection: HostSelection;
  choice: AgentChoice;
  host: Host;
  mainConfig: Config | null;
  activeConfig: Config | null;
}>;
type RequiredConfig = 'host' | 'main' | 'active';

export function useProjectGrammar(): void {
  const { CELETIS_TRACKER: kind } = process.env;
  useGrammar(kind === 'local' || kind === 'plane' ? kind : 'github');
}

export function commandInput(argv: string[]): { args: string[]; explicit?: string } {
  useProjectGrammar();
  const args = [...argv];
  if (args[0] !== '--agent') return { args };
  if (args[1] === undefined) throw new HostError(`celetis: --agent needs ${hostChoices}`, exits.usage);
  const explicit = args[1];
  selectHost(explicit);
  return { args: args.slice(2), explicit };
}

export async function locateCheckouts(cwd: string, unwired?: 'stop'): Promise<CheckoutIdentity>;
export async function locateCheckouts(
  cwd: string,
  unwired: 'start',
): Promise<CheckoutIdentity & Readonly<{ others: readonly string[] }>>;
export async function locateCheckouts(
  cwd: string,
  unwired: 'stop' | 'start' = 'stop',
): Promise<CheckoutIdentity & Readonly<{ others?: readonly string[] }>> {
  cwd = await realpath(cwd);
  const found = await runGit(['rev-parse', '--show-toplevel'], { cwd });
  if (found.code !== 0) {
    if (found.code === 128 && found.stderr.startsWith('fatal: not a git repository'))
      return Object.freeze({
        cwd,
        main: null,
        active: null,
        mainTop: null,
        activeTop: null,
        folder: null,
        common: null,
        ...(unwired === 'start' && { others: [] }),
      });
    throw new HostError(found.stderr.trimEnd(), exits.blocked);
  }
  const [common, activeTop, mainTop] = await Promise.all([
    commonDir(cwd).then((path) => realpath(path)),
    realpath(found.stdout.replace(/\n$/, '')),
    mainCheckout(cwd),
  ]);
  const { root: active, others } = await findProject(cwd, activeTop, unwired);
  const folder = relative(activeTop, active).split(sep).join('/');
  return Object.freeze({
    cwd,
    main: folder ? join(mainTop, folder) : mainTop,
    active,
    mainTop,
    activeTop,
    folder,
    common,
    ...(unwired === 'start' && { others }),
  });
}

export async function createOperation(
  checkout: CheckoutIdentity,
  selection: HostSelection,
  required: RequiredConfig | ((host: Host) => RequiredConfig),
): Promise<Operation> {
  checkout = Object.freeze({ ...checkout });
  selection = Object.freeze({ ...selection });
  const configured = async <T>(path: string, read: () => T): Promise<T> => {
    try {
      return read();
    } catch (error) {
      if (error instanceof ConfigError)
        throw new HostError(formatConfigError(path, error, await engineReader(path)), exits.usage);
      throw error;
    }
  };
  const selected = selection.saved ?? selection.explicit ?? selection.environment;
  const choice: AgentChoice = Object.freeze(
    selected === undefined ? { kind: 'default' } : { kind: 'explicit', host: selectHost(selected) },
  );
  const host =
    choice.kind === 'explicit'
      ? choice.host
      : checkout.main === null || !lstatSync(join(checkout.main, '.celetis.yaml'), { throwIfNoEntry: false })
        ? 'claude'
        : ((await readAgentOrder(checkout.main)).order[0] as Host);
  const mode = typeof required === 'function' ? required(host) : required;
  let mainConfig: Config | null = null;
  let activeConfig: Config | null = null;
  if (mode !== 'host') {
    const main = checkout.main;
    if (main === null) throw new HostError('celetis: need a Git checkout', exits.usage);
    mainConfig = await configured(main, () => validateConfig(readConfigSource(main)));
    if (mode === 'active') {
      const active = checkout.active;
      if (active === null) throw new HostError('celetis: need an active Git checkout', exits.usage);
      activeConfig =
        active === main ? mainConfig : await configured(active, () => validateConfig(readConfigSource(active)));
    }
  }
  return Object.freeze({ checkout, selection, choice, host, mainConfig, activeConfig });
}
