import { isAbsolute, resolve, win32 } from 'node:path';
import { validateAgentOrder } from '../../agent/order.ts';
import { HostError } from '../../command/errors.ts';
import { ConfigError, type Host, type PlaneProject, validatePlane, validateWorktreeSetup } from '../../config/core.ts';
import { exits, usage } from '../../contract/contract.ts';
import type { Choice } from '../../services/services.ts';
import { fail } from './refusal.ts';

export type Options = {
  hosts: readonly Host[];
  choice: Choice;
  suite: string;
  setup: string;
  baseline: string;
  domainsFile: string;
  ignores: string[];
  trunk: string | null;
  priorityField: boolean;
};

export type Command =
  | { command: 'check' }
  | { command: 'status' }
  | { command: 'push' }
  | { command: 'remove' }
  | { command: 'lane'; path: string }
  | { command: 'write' | 'try'; options: Options };

function badUsage(): never {
  throw new HostError(usage('setup'), exits.usage);
}

function validateHosts(value: string): readonly Host[] {
  try {
    return validateAgentOrder(value.split(','));
  } catch (error) {
    if (error instanceof HostError) return badUsage();
    throw error;
  }
}

function planeProject(values: Readonly<Record<string, string>>): PlaneProject {
  try {
    return validatePlane({
      url: values['--plane-url'],
      workspace: values['--plane-workspace'],
      project: values['--plane-project'],
    });
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    return fail(`--${error.field.replace('.', '-')}: ${error.message}`, exits.usage);
  }
}

function options(argv: string[]): Options {
  const values: Record<string, string> = {};
  const ignores: string[] = [];
  const planeFlags = ['--plane-url', '--plane-workspace', '--plane-project'];
  const filled = ['--suite', '--setup-file', '--ignore', '--baseline-file', '--domains-file', '--trunk', ...planeFlags];
  const flags = ['--hosts', '--tracker', '--landing', ...filled];
  let priorityField = false;
  for (let i = 0; i < argv.length; i += 2) {
    while (argv[i] === '--priority-field') {
      priorityField = true;
      i++;
    }
    if (i === argv.length) break;
    const flag = argv[i] as string;
    const value = argv[i + 1];
    if (!flags.includes(flag) || value === undefined || (filled.includes(flag) && !value)) badUsage();
    if (flag === '--ignore') ignores.push(value);
    else values[flag] = value;
  }
  const hosts = values['--hosts'];
  const tracker = values['--tracker'];
  const landing = values['--landing'];
  if (!hosts) return badUsage();
  if (tracker !== 'github' && tracker !== 'local' && tracker !== 'plane') return badUsage();
  if (landing !== 'pr' && landing !== 'merge') return badUsage();
  if (tracker !== 'github' && (landing === 'pr' || priorityField)) return badUsage();
  if (planeFlags.filter((flag) => flag in values).length !== (tracker === 'plane' ? 3 : 0)) return badUsage();
  const suite = values['--suite'] ?? '';
  if ((landing === 'merge') !== !!suite) return badUsage();
  const setup = values['--setup-file'] ?? '';
  try {
    validateWorktreeSetup(setup);
  } catch (error) {
    fail(`--setup-file ${setup}: ${error instanceof Error ? error.message : String(error)}`, exits.usage);
  }
  const absolute = (value = '') => (!value || isAbsolute(value) || win32.isAbsolute(value) ? value : resolve(value));
  return {
    hosts: validateHosts(hosts),
    choice: tracker === 'plane' ? { tracker, landing: 'merge', plane: planeProject(values) } : { tracker, landing },
    suite,
    setup,
    baseline: absolute(values['--baseline-file']),
    domainsFile: absolute(values['--domains-file']),
    ignores,
    trunk: values['--trunk'] ?? null,
    priorityField,
  };
}

export function parseCommand(argv: string[]): Command {
  const [command, ...args] = argv;
  if (command === 'check' || command === 'status' || command === 'push') {
    if (args.length) return badUsage();
    return { command };
  }
  if (command === 'lane') {
    if (args.length !== 1 || !args[0]) return badUsage();
    return { command, path: args[0] };
  }
  if (command === 'try' && args[0] === '--remove') {
    if (args.length !== 1) return badUsage();
    return { command: 'remove' };
  }
  if (command === 'write' || command === 'try') {
    const parsed = options(args);
    if (command === 'try' && parsed.priorityField) return badUsage();
    return { command, options: parsed };
  }
  return badUsage();
}
