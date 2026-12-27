import { lstatSync, readdirSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { HostError } from './lib/command/errors.ts';
import { hookInput } from './lib/command/hook-input.ts';
import { commandInput } from './lib/command/operation.ts';
import { engineReader, readConfig } from './lib/config/config.ts';
import { ConfigError, checkSkills, describeConfigError, isOlder, skillName } from './lib/config/core.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { contractPart, entryParts, projectPart, stopInstruction } from './lib/contract/entry-text.ts';
import { findCheckout } from './lib/process/git.ts';
import { hasConfig, isFile, nearestRoot } from './lib/project/project.ts';
import { installRecorder } from './lib/state/events.ts';

const hookCall = z.looseObject({ cwd: z.string(), tool_input: z.looseObject({ skill: z.string() }) });

type Part = 'contract' | 'project';

const invalid = (cause: unknown) => new HostError('entry: the hook input is invalid', exits.usage, { cause });

const hasGit = (folder: string) => lstatSync(join(folder, '.git'), { throwIfNoEntry: false }) !== undefined;

export async function entryRoot(cwd: string): Promise<{ root: string | null } | { folders: string[] }> {
  const found = await findCheckout(cwd);
  if (found) return { root: nearestRoot(cwd, found.top, hasConfig) ?? found.top };
  const broken = nearestRoot(cwd, '/', hasGit);
  if (broken !== null) throw new HostError(`entry: Git cannot open ${join(broken, '.git')}`, exits.blocked);
  const folders = readdirSync(cwd, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(cwd, entry.name))
    .filter(hasGit)
    .sort();
  if (!folders.some(hasConfig)) return { root: null };
  const [only, ...others] = folders;
  return only !== undefined && others.length === 0 ? { root: only } : { folders };
}

async function customText(root: string, name: string, plugin: string): Promise<string> {
  try {
    const config = readConfig(root);
    await checkSkills(config, plugin, isFile);
    return config.custom?.[name] ?? '';
  } catch (error) {
    if (error instanceof ConfigError && (error.ioCode === 'ENOENT' || (name === 'setup' && isOlder(error)))) return '';
    throw error;
  }
}

const refusal = (reason: string) => ({ permissionDecision: 'deny', permissionDecisionReason: reason });

async function answer(part: Part, name: string, plugin: string, cwd: string) {
  const found = await entryRoot(cwd);
  if ('folders' in found)
    return refusal(
      `Celetis entry stopped: ${cwd} holds more than one checkout: ${found.folders.join(', ')}. Run cd <folder> in the shell for the project of this work, then invoke the skill again. A child agent reports this to its parent, which runs the cd before it starts the child.`,
    );
  const { root } = found;
  let custom = '';
  try {
    if (root !== null) custom = await customText(root, name, plugin);
  } catch (error) {
    if (!(error instanceof ConfigError) || root === null) throw error;
    const line = describeConfigError(error, await engineReader(root, 'claude'));
    return refusal(`Celetis entry stopped: ${root}/.celetis.yaml ${line}${stopInstruction}`);
  }
  if (part === 'project') return { additionalContext: projectPart(name, plugin, root, custom) };
  const procedures = join(plugin, 'references/procedures');
  const [entry, claude] = await Promise.all(
    ['entry.md', 'entry/claude.md'].map((file) => readFile(join(procedures, file), 'utf8')),
  );
  return { additionalContext: contractPart(name, entryParts(entry ?? '', claude ?? '').contract) };
}

async function hook(part: Part): Promise<ExitCode> {
  let call: z.infer<typeof hookCall>;
  try {
    call = hookCall.parse(JSON.parse(await hookInput()));
  } catch (error) {
    throw invalid(error);
  }
  const [namespace, name, ...rest] = call.tool_input.skill.split(':');
  if (namespace !== 'celetis' || name === undefined || rest.length > 0 || !skillName.test(name)) return exits.done;
  const plugin = process.env.CLAUDE_PLUGIN_ROOT;
  if (!plugin) throw invalid('CLAUDE_PLUGIN_ROOT is not set');
  const cwd = await realpath(call.cwd).catch((error: unknown) => {
    throw invalid(error);
  });
  const output = await answer(part, name, plugin, cwd);
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', ...output } }));
  return exits.done;
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    const [group, part] = args;
    if (explicit !== 'claude' || args.length !== 2 || group !== 'hook' || (part !== 'contract' && part !== 'project'))
      throw new HostError(usage('entry'), exits.usage);
    return await hook(part);
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

if (import.meta.main) {
  installRecorder('entry');
  process.exitCode = await main(process.argv.slice(2));
}
