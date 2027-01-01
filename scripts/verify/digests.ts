import { convertConfig } from '../../engine/lib/config/convert.ts';
import { ConfigError, configErrors, configSchema, parseConfigText, readSchema } from '../../engine/lib/config/core.ts';
import {
  acceptHeader,
  type CommandName,
  capPrefix,
  commands,
  dispatchStatuses,
  exitClasses,
  type Flag,
  type Form,
  issueActs,
  headings as issueHeadings,
  issueStateKeys,
  labels,
  launcherForms,
  marker,
  pluginContract,
  pluginContractFile,
  servedContracts,
  servedContractsFile,
  setupStatusClosing,
  stepHeader,
  updateHint,
  usageText,
  worktreePathLine,
} from '../../engine/lib/contract/contract.ts';
import { hosts } from '../../engine/lib/host/names.ts';
import { type IssueKey, parseKey } from '../../engine/lib/tracker/key.ts';
import { levels, models, reviewerLevels } from '../../engine/lib/workflow/effort.ts';
import { autoLaneNames, lanes, steps } from '../../engine/lib/workflow/workflow.ts';
import { plugin } from './roles.ts';

const flagShape = ({ name, value, optional, repeats }: Flag) => ({
  name,
  value: value ?? null,
  optional,
  repeats: repeats ?? false,
});
const formShape = ({ words, flags, rest, passThrough, read, names, person }: Form) => ({
  words,
  flags: flags.map(flagShape),
  rest: rest ?? null,
  passThrough: passThrough !== undefined,
  read: read ?? null,
  names: names ?? null,
  person: person ?? false,
});

export function contractDigest(): string {
  const header = {
    issue: parseKey('1') as IssueKey,
    step: '<step>',
    host: '<host>',
    main: '<main>',
    pluginRoot: '<plugin>',
    landing: '<landing>',
  };
  const canonical = {
    exits: exitClasses.map(({ code, name }) => [code, name]),
    labels,
    headings: issueHeadings,
    markers: [marker('general'), marker('during-the-build')],
    keys: issueStateKeys,
    statuses: dispatchStatuses,
    lines: [
      capPrefix,
      updateHint,
      setupStatusClosing('<main>'),
      worktreePathLine('<path>'),
      stepHeader(header),
      stepHeader({ ...header, chief: true }),
      stepHeader({ ...header, recovery: true }),
      acceptHeader(header),
    ],
    commands: commands
      .map(({ command, agent, internal, sessionBound, exits, forms }) => ({
        command,
        agent,
        internal: internal ?? false,
        sessionBound: sessionBound ?? false,
        exits,
        forms: forms.map(formShape),
      }))
      .map((entry) => JSON.stringify(entry))
      .sort(),
    launcher: launcherForms.map(formShape),
    acts: Object.entries(issueActs)
      .map(([name, { words, flags, argument }]) => ({ name, words, flags: flags.map(flagShape), argument }))
      .sort((a, b) => (a.name < b.name ? -1 : 1)),
    usage: [...new Set<CommandName>(commands.map(({ command }) => command))]
      .sort()
      .map((command) => usageText(command)),
  };
  return new Bun.CryptoHasher('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function checkContractVersion(files: ReadonlyMap<string, string>): string[] {
  const pluginFile = `${plugin}${pluginContractFile}`;
  const needs = pluginContract(files.get(pluginFile) ?? '');
  if (needs === null)
    return [`verify: contract version: ${pluginFile} declares no valid contract version; write { "contract": <n> }`];
  const served = servedContracts(files.get(servedContractsFile) ?? '');
  if (served === null) return [`verify: contract version: ${servedContractsFile} declares no valid served versions`];
  const versions = [...served.keys()].sort((a, b) => a - b);
  const newest = versions[versions.length - 1] as number;
  const errors: string[] = [];
  if (!served.has(needs))
    errors.push(
      `verify: contract version: the plugin needs contract ${needs} and the engine serves ${versions.join(', ')}; serve ${needs} in ${servedContractsFile}, or set ${pluginFile} to a served version`,
    );
  const digest = contractDigest();
  if (served.get(newest) !== digest)
    errors.push(
      `verify: contract version: the declarations of engine/lib/contract/contract.ts changed, and contract ${newest} records another digest; raise the contract version: add { "contract": ${newest + 1}, "digest": "${digest}" } to ${servedContractsFile}, and set ${pluginFile} to ${newest + 1} when the plugin text needs it`,
    );
  return errors;
}

const configSchemaFile = 'engine/lib/config/schema.json';
const configSourceFile = 'engine/lib/config/core.ts';

function configDigest(source: string): string {
  const canonical = {
    source,
    hosts,
    levels,
    models,
    reviewerLevels,
    autoLaneNames,
    steps,
    lanes: Object.fromEntries(Object.entries(lanes).map(([name, { steps }]) => [name, steps])),
  };
  return new Bun.CryptoHasher('sha256').update(JSON.stringify(canonical)).digest('hex');
}

function schemaRecord(text: string): { schema: number; digest: string } | null {
  try {
    const record = JSON.parse(text);
    return Number.isInteger(record.schema) && record.schema >= 1 && /^[0-9a-f]{64}$/.test(record.digest)
      ? record
      : null;
  } catch {
    return null;
  }
}

export function checkConfigSchema(files: ReadonlyMap<string, string>): string[] {
  const prefix = 'verify: config schema: ';
  const record = schemaRecord(files.get(configSchemaFile) ?? '');
  if (record === null)
    return [`${prefix}${configSchemaFile} declares no valid schema record; write { "schema": <n>, "digest": "<hex>" }`];
  const errors: string[] = [];
  if (record.schema !== configSchema)
    errors.push(
      `${prefix}${configSchemaFile} records schema ${record.schema}, and configSchema of ${configSourceFile} is ${configSchema}; write one number in both`,
    );
  const digest = configDigest(files.get(configSourceFile) ?? '');
  if (record.digest !== digest)
    errors.push(
      `${prefix}the validation of .celetis.yaml changed, and schema ${configSchema} records another digest; when the accepted set changed, raise configSchema to ${configSchema + 1}, add its row to plugins/celetis/docs/configuration.md, "Schema versions", add its step to rules of engine/lib/config/convert.ts, keep schema of .celetis.yaml as it is, and run the gate again for the digest; else write { "schema": ${configSchema}, "digest": "${digest}" } in ${configSchemaFile}`,
    );
  const text = files.get('.celetis.yaml');
  if (text === undefined) return errors;
  const fieldLine = (error: InstanceType<typeof ConfigError>) =>
    `${prefix}.celetis.yaml: ${error.field}: ${error.message}`;
  const fieldLines: string[] = [];
  try {
    const found = readSchema(parseConfigText(text));
    if (found > configSchema) {
      errors.push(
        `${prefix}.celetis.yaml has schema ${found}, above configSchema ${configSchema} of ${configSourceFile}; set schema to the number that the installed engine reads, at most ${configSchema}`,
      );
      return errors;
    }
    fieldLines.push(...configErrors(parseConfigText(convertConfig(text, ['claude'])?.text ?? text)).map(fieldLine));
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    fieldLines.push(fieldLine(error));
  }
  if (fieldLines.length)
    errors.push(
      ...fieldLines,
      `${prefix}.celetis.yaml does not validate with schema ${configSchema} after the conversion of setup; add the step of the raise to rules of engine/lib/config/convert.ts, or edit the file by hand`,
    );
  return errors;
}
