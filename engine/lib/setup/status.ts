import { lstat, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { HostError } from '../command/errors.ts';
import type { Operation } from '../command/operation.ts';
import { engineReader, readConfig } from '../config/config.ts';
import {
  type Config,
  ConfigError,
  describeConfigError,
  type Host,
  type PlaneProject,
  printable,
} from '../config/core.ts';
import { deprecatedFields, fieldNotices } from '../config/deprecated.ts';
import { type ExitCode, exits, labels } from '../contract/contract.ts';
import { loggedIn } from '../github/github.ts';
import { runGit } from '../process/git.ts';
import { run } from '../process/process.ts';
import { type Choice, planeConnection, services } from '../services/services.ts';
import { fits } from '../state/schemas.ts';
import { readChannels } from './channel.ts';
import { domainsFinding } from './domains.ts';
import { checkoutLine, type Finding, findingLine, importTarget, isStop, statusReport, type Target } from './finding.ts';
import { planeFindings, planePlace, readPlane } from './plane.ts';
import { missingOptions, noField, unreadFields } from './priority-field.ts';
import { parseSetupLock, placedRecord, type SetupRecord } from './record.ts';
import {
  ambiguousJSON,
  attributes,
  badAllow,
  claimedSuperpowers,
  claudeImport,
  codexRestriction,
  codexRules,
  configFile,
  destinationProblem,
  hasLine,
  holdsEntry,
  ignoreLines,
  instructionFiles,
  isOpencodePolicy,
  lines,
  lockFile,
  managedInstructions,
  markerPair,
  markerRepair,
  normal,
  opencodeConfig,
  opencodeJsonc,
  opencodeList,
  opencodePlugin,
  opencodePluginText,
  opencodePolicy,
  projectFile,
  ruleList,
  settings,
  settingsForm,
  settingsObject,
  superpowersItems,
  superpowersPin,
  topPath,
  trackingProblem,
} from './wiring.ts';

export const freshChoice: Choice = { tracker: 'github', landing: 'pr' };

const localSettings = '.claude/settings.local.json';
const marketEntry = ['extraKnownMarketplaces', 'celetis'];

type Origin = Readonly<{ host: string; repository: string }>;

function validConfig(checkout: string): Config | null {
  try {
    return readConfig(checkout);
  } catch (error) {
    if (error instanceof ConfigError) return null;
    throw error;
  }
}

const fixed: Target = { kind: 'fixed' };
const fileAt = (path: string): Target => ({ kind: 'file', path });

function originRepository(url: string): (Origin & { ssh: boolean }) | null {
  const scp = /^(?:[^@/:]+@)?([^/:]+):(?!\/)([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  let origin: Origin & { ssh: boolean };
  if (scp) origin = { host: scp[1] as string, repository: `${scp[2]}/${scp[3]}`, ssh: true };
  else {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (!['https:', 'http:', 'ssh:', 'git:'].includes(parsed.protocol) || parts.length !== 2) return null;
    origin = {
      host: parsed.hostname,
      repository: `${parts[0]}/${(parts[1] as string).replace(/\.git$/, '')}`,
      ssh: parsed.protocol === 'ssh:',
    };
  }
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(origin.host) ? origin : null;
}

async function readOrigin(url: string, cwd: string): Promise<Origin | null> {
  const origin = originRepository(url);
  if (!origin?.ssh) return origin;
  const config = await run('ssh', ['-G', origin.host], { cwd });
  const host = (config.code === 0 && /^hostname (\S+)$/m.exec(config.stdout)?.[1]) || origin.host;
  return { host, repository: origin.repository };
}

export async function originHost(cwd: string): Promise<string | null> {
  const result = await runGit(['remote', 'get-url', 'origin'], { cwd });
  return result.code === 0 ? ((await readOrigin(result.stdout.trim(), cwd))?.host ?? null) : null;
}

class Status {
  readonly findings: Finding[] = [];
  saved: SetupRecord | null = null;
  rulesThere = false;
  constructor(
    readonly root: string,
    readonly host: Host,
    readonly tracking: boolean,
    readonly folder = '',
  ) {}

  readonly stops = (finding: Finding): boolean => isStop(finding, this.saved, this.rulesThere);

  add(finding: Finding): void {
    this.findings.push(finding);
  }

  async read(path: string, target = fileAt(path)): Promise<Buffer | null | undefined> {
    const problem =
      (await destinationProblem(this.root, path)) ?? (this.tracking ? await trackingProblem(this.root, path) : null);
    if (problem) {
      this.add({ kind: problem.kind, subject: path, cause: problem.message, target });
      return undefined;
    }
    try {
      return await readFile(join(this.root, path));
    } catch (error) {
      const { code, message } = error as NodeJS.ErrnoException;
      if (code === 'ENOENT') return null;
      this.add({ kind: 'blocked', subject: path, cause: `cannot read the file: ${code ?? message}` });
      return undefined;
    }
  }

  json(path: string, source: Buffer): unknown {
    const text = source.toString('utf8');
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      this.add({ kind: 'invalid', subject: path, cause: 'is no valid JSON; repair it by hand', target: fileAt(path) });
      return undefined;
    }
    if (ambiguousJSON(text)) {
      this.add({
        kind: 'invalid',
        subject: path,
        cause: 'is ambiguous; remove the duplicate object keys by hand',
        target: fileAt(path),
      });
      return undefined;
    }
    return value;
  }

  async origin(needsGitHub: boolean): Promise<Origin | null> {
    const result = await runGit(['remote', 'get-url', 'origin'], { cwd: this.root });
    if (result.code === 2) {
      this.add({
        kind: 'missing',
        subject: 'origin',
        cause: needsGitHub
          ? 'no remote origin; add the GitHub repository of the project as origin'
          : 'no remote origin; add the remote of the project as origin',
        target: fixed,
      });
      return null;
    }
    if (result.code !== 0) {
      this.add({
        kind: 'blocked',
        subject: 'origin',
        cause: `cannot read the remote origin: git exited ${result.code}`,
      });
      return null;
    }
    if (!needsGitHub) return null;
    const origin = await readOrigin(result.stdout.trim(), this.root);
    if (origin === null) {
      this.add({
        kind: 'invalid',
        subject: 'origin',
        cause: 'the remote origin is no GitHub repository URL; set origin to the GitHub repository',
        target: fixed,
      });
      return null;
    }
    const { host } = origin;
    if (host !== 'github.com' && !(await loggedIn(host, this.root))) {
      this.add({
        kind: 'invalid',
        subject: 'origin',
        cause: `the host ${host} of origin is no GitHub host that gh is logged in to; set origin to the GitHub repository`,
        target: fixed,
      });
      return null;
    }
    return { host, repository: origin.repository };
  }

  async config(): Promise<Config | null> {
    const tracking = await trackingProblem(this.root, configFile);
    if (tracking) this.add({ kind: tracking.kind, subject: configFile, cause: tracking.message, target: fixed });
    try {
      return readConfig(this.root);
    } catch (error) {
      if (!(error instanceof ConfigError)) throw error;
      if (error.ioCode === 'ENOENT')
        this.add({
          kind: 'missing',
          subject: configFile,
          cause: 'no file; setup writes schema, tracker, landing, and suite with merge',
          target: fixed,
        });
      else if (error.ioCode)
        this.add({ kind: 'blocked', subject: configFile, cause: `${error.field}: ${error.message}` });
      else {
        const line = describeConfigError(error, await engineReader(this.root));
        this.add({
          kind: 'invalid',
          subject: configFile,
          cause: error.schema === undefined ? `${line}; repair it by hand` : line,
          target: fixed,
        });
      }
      return null;
    }
  }

  async configured(field: string, reference: string): Promise<void> {
    try {
      await projectFile(this.root, reference);
    } catch (error) {
      const { code, message } = error as NodeJS.ErrnoException;
      if (code === 'ENOENT')
        this.add({
          kind: 'missing',
          subject: reference,
          cause: `${field} names no file; add the file to the project`,
          target: fixed,
        });
      else if (code === 'EACCES' || code === 'EPERM')
        this.add({ kind: 'blocked', subject: reference, cause: `cannot read the file: ${code}` });
      else this.add({ kind: 'invalid', subject: reference, cause: `${field}: ${message}`, target: fixed });
    }
  }

  async instructions(): Promise<void> {
    let files: Awaited<ReturnType<typeof instructionFiles>>;
    try {
      files = await instructionFiles(this.root, this.host === 'claude');
    } catch (error) {
      this.add({
        kind: 'blocked',
        subject: 'instruction files',
        cause: (error as Error).message.replace(/^setup: /, ''),
      });
      const agents = await lstat(join(this.root, 'AGENTS.md')).catch((error: NodeJS.ErrnoException) =>
        error.code === 'ENOENT' ? null : undefined,
      );
      if (agents === undefined || agents?.isSymbolicLink()) return;
      files = { destination: 'AGENTS.md', imports: [], links: [] };
    }
    const path = files.destination;
    const bytes = await this.read(path, { kind: 'block' });
    const source = bytes?.toString('latin1');
    const pair = source === undefined ? null : markerPair(source);
    if (bytes === null || pair?.kind === 'none')
      this.add({ kind: 'missing', subject: path, cause: 'no Celetis block; setup adds it', target: { kind: 'block' } });
    else if (pair?.kind === 'invalid') this.add({ kind: 'invalid', subject: path, cause: markerRepair, target: fixed });
    else if (source !== undefined && managedInstructions(path, source) !== source)
      this.add({
        kind: 'different',
        subject: path,
        cause: 'the Celetis block is not the current pointer; setup refreshes it',
      });
    if (this.host !== 'claude') return;
    const absent = this.folder !== '' && !(await lstat(join(this.root, 'CLAUDE.md')).catch(() => null));
    for (const file of absent ? [...files.imports, 'CLAUDE.md'] : files.imports) {
      const text = await this.read(file);
      if (text === undefined || (text === null && !absent)) continue;
      const required = claudeImport(file);
      const found = lines(text?.toString('utf8') ?? '')
        .map(normal)
        .filter((line) => /^@(?:\.\.?\/)*AGENTS\.md$/.test(line));
      const wrong = found.filter((line) => line !== required);
      if (wrong.length)
        this.add({
          kind: 'different',
          subject: file,
          cause: `${wrong.join(', ')} is a wrong import; the owner must replace it with ${required}; setup preserves the file`,
        });
      else if (!found.length)
        this.add({
          kind: 'missing',
          subject: file,
          cause: `no ${required} import; setup adds it`,
          target: importTarget(this.folder, file, required),
        });
    }
    for (const link of files.links)
      this.add({
        kind: 'invalid',
        subject: link,
        cause: 'is an unrelated symbolic link; the owner must review this instruction file so that it loads AGENTS.md',
        target: fixed,
      });
  }

  async claude(): Promise<void> {
    const source = await this.read(settings);
    if (source === null) {
      this.add({
        kind: 'missing',
        subject: settings,
        cause: 'no file; setup writes the required entries',
        target: fileAt(settings),
      });
      return;
    }
    if (source === undefined) return;
    const doc = this.json(settings, source);
    if (doc === undefined) return;
    if (!fits(settingsObject, doc)) {
      this.add({
        kind: 'invalid',
        subject: settings,
        cause: 'is no JSON object; repair it by hand',
        target: fileAt(settings),
      });
      return;
    }
    if (badAllow(doc.permissions))
      this.add({
        kind: 'invalid',
        subject: settings,
        cause: 'permissions.allow is no array; repair it by hand',
        target: fileAt(settings),
      });
    const invalid = new Set<string>();
    for (const form of settingsForm()) {
      const parentKey = form.path[0] as string;
      const key = form.path[1] as string;
      const name = form.path.join('.');
      const entry = form.item === undefined ? { path: form.path } : { path: form.path, item: form.item };
      if (!Object.hasOwn(doc, parentKey)) {
        this.add({
          kind: 'missing',
          subject: settings,
          cause: `${name} ${form.item === undefined ? 'is missing' : `lacks ${form.item}`}; setup adds it`,
          target: { kind: 'part', path: settings, entry },
        });
        continue;
      }
      const parent = doc[parentKey];
      if (!fits(settingsObject, parent)) {
        if (!invalid.has(parentKey))
          this.add({
            kind: 'invalid',
            subject: settings,
            cause: `${parentKey} is no object; repair it by hand`,
            target: fileAt(settings),
          });
        invalid.add(parentKey);
        continue;
      }
      const present = Object.hasOwn(parent, key);
      const value = parent[key];
      if (form.item !== undefined) {
        if (present && !fits(ruleList, value)) {
          if (!invalid.has(name))
            this.add({
              kind: 'invalid',
              subject: settings,
              cause: `${name} is no array; repair it by hand`,
              target: fileAt(settings),
            });
          invalid.add(name);
        } else if (!fits(ruleList, value) || !value.includes(form.item))
          this.add({
            kind: 'missing',
            subject: settings,
            cause: `${name} lacks ${form.item}; setup adds it`,
            target: { kind: 'part', path: settings, entry },
          });
      } else if (!present)
        this.add({
          kind: 'missing',
          subject: settings,
          cause: `${name} is missing; setup adds it`,
          target: { kind: 'part', path: settings, entry },
        });
      else if (!isDeepStrictEqual(value, form.value))
        this.add({
          kind: 'different',
          subject: settings,
          cause: this.saved?.entries[settings]?.some((entry) => isDeepStrictEqual(entry, { path: form.path }))
            ? `${name} differs from the required form; setup refreshes the recorded owned value`
            : `${name} differs from the required form; setup preserves it; repair it by hand`,
        });
    }
    if (holdsEntry(doc, 'extraKnownMarketplaces', 'celetis'))
      this.add({
        kind: 'different',
        subject: settings,
        cause: `extraKnownMarketplaces.celetis overrides the marketplace pin of the user settings; ${
          this.saved?.entries[settings]?.some((entry) => isDeepStrictEqual(entry, { path: marketEntry }))
            ? 'setup removes an entry that its record owns'
            : 'remove it by hand'
        }`,
      });
    await this.local();
  }

  async local(): Promise<void> {
    if ((await destinationProblem(this.root, localSettings)) !== null) return;
    let doc: unknown;
    try {
      doc = JSON.parse(await readFile(join(this.root, localSettings), 'utf8'));
    } catch {
      return;
    }
    if (holdsEntry(doc, 'extraKnownMarketplaces', 'celetis'))
      this.add({
        kind: 'different',
        subject: localSettings,
        cause: 'extraKnownMarketplaces.celetis overrides the marketplace pin of the user settings; remove it by hand',
      });
  }

  async codex(): Promise<void> {
    this.rulesThere = await stat(join(this.root, codexRules)).then(
      (found) => found.isFile(),
      () => false,
    );
    const source = await this.read(codexRules);
    if (source === null)
      this.add({
        kind: 'missing',
        subject: codexRules,
        cause: 'no file; setup writes the dedicated restriction',
        target: fileAt(codexRules),
      });
    else if (source !== undefined && source.toString('utf8') !== codexRestriction)
      this.add({
        kind: 'different',
        subject: codexRules,
        cause: this.saved?.files.includes(codexRules)
          ? 'differs from the required form; setup refreshes the recorded owned file'
          : 'differs from the required form; setup preserves it; the owner must review the direct-merge restriction and obsolete allows (plugins/celetis/docs/setup.md, "Review old wiring")',
      });
  }

  async opencode(): Promise<void> {
    if (await this.read(opencodeJsonc, fixed))
      this.add({
        kind: 'invalid',
        subject: opencodeJsonc,
        cause: `setup does not edit JSONC; move its content into ${opencodeConfig} or remove it by hand`,
        target: fixed,
      });
    const plugin = await this.read(opencodePlugin);
    if (plugin === null)
      this.add({
        kind: 'missing',
        subject: opencodePlugin,
        cause: 'no file; setup writes the Celetis plugin of OpenCode',
        target: fileAt(opencodePlugin),
      });
    else if (plugin !== undefined && plugin.toString('utf8').replaceAll('\r\n', '\n') !== (await opencodePluginText()))
      this.add({
        kind: 'different',
        subject: opencodePlugin,
        cause: this.saved?.files.includes(opencodePlugin)
          ? 'differs from the required form; setup refreshes the recorded owned file'
          : 'differs from the required form; setup preserves it; repair it by hand',
      });
    const source = await this.read(opencodeConfig);
    if (source === null) {
      this.add({
        kind: 'missing',
        subject: opencodeConfig,
        cause: 'no file; setup writes the direct-merge policy and the Superpowers plugin',
        target: fileAt(opencodeConfig),
      });
      return;
    }
    if (source === undefined) return;
    const doc = this.json(opencodeConfig, source);
    if (doc === undefined) return;
    if (!fits(settingsObject, doc)) {
      this.add({
        kind: 'invalid',
        subject: opencodeConfig,
        cause: 'is no JSON object; repair it by hand',
        target: fileAt(opencodeConfig),
      });
      return;
    }
    const list = (key: 'policies' | 'plugins'): unknown[] | null => {
      const value = opencodeList(doc, key);
      if (!value)
        this.add({
          kind: 'invalid',
          subject: opencodeConfig,
          cause: `${key} is no array; repair it by hand`,
          target: fileAt(opencodeConfig),
        });
      return value;
    };
    const policies = list('policies');
    if (policies && !policies.some(isOpencodePolicy))
      this.add({
        kind: 'missing',
        subject: opencodeConfig,
        cause: 'policies lacks the direct-merge deny; setup adds it',
        target: { kind: 'part', path: opencodeConfig, entry: { path: ['policies'], item: opencodePolicy } },
      });
    const plugins = list('plugins');
    if (!plugins) return;
    const items = superpowersItems(plugins, claimedSuperpowers(this.saved?.entries[opencodeConfig] ?? []));
    const differs = (index: number, repair: string) =>
      this.add({
        kind: 'different',
        subject: opencodeConfig,
        cause: `plugins: ${JSON.stringify(plugins[index])} differs from ${superpowersPin}; ${repair}`,
      });
    if (items.kind === 'none')
      this.add({
        kind: 'missing',
        subject: opencodeConfig,
        cause: `plugins lacks ${superpowersPin}; setup adds it`,
        target: { kind: 'part', path: opencodeConfig, entry: { path: ['plugins'], item: superpowersPin } },
      });
    else if (items.kind === 'ambiguous')
      this.add({
        kind: 'invalid',
        subject: opencodeConfig,
        cause: 'plugins holds more than one Superpowers item; remove the extra copy by hand',
        target: fileAt(opencodeConfig),
      });
    else if (items.kind === 'claimed') differs(items.index, 'setup refreshes the recorded owned item');
    else
      for (const { index, repeat } of items.extra)
        if (repeat)
          this.add({
            kind: 'different',
            subject: opencodeConfig,
            cause: `plugins: ${JSON.stringify(plugins[index])} repeats ${superpowersPin}; setup preserves it; repair it by hand`,
          });
        else differs(index, 'setup preserves it; repair it by hand');
  }

  async requiredLines(path: string, required: readonly string[]): Promise<void> {
    const source = await this.read(path);
    if (source === undefined) return;
    const text = source?.toString('utf8') ?? '';
    for (const line of required)
      if (!hasLine(text, line))
        this.add({
          kind: 'missing',
          subject: path,
          cause: `no line ${line}; setup adds it`,
          target: { kind: 'part', path, entry: line },
        });
  }

  async record(): Promise<void> {
    const source = await this.read(lockFile, fixed);
    if (source === undefined) return;
    if (source === null) {
      this.add({ kind: 'missing', subject: lockFile, cause: 'no record of setup; setup writes it', target: fixed });
      return;
    }
    try {
      this.saved = placedRecord(
        parseSetupLock(new TextDecoder('utf-8', { fatal: true }).decode(source), lockFile),
        this.folder,
      );
    } catch {
      this.add({
        kind: 'invalid',
        subject: lockFile,
        cause: 'is no valid setup lock; restore it from Git or remove it by hand',
        target: fixed,
      });
    }
  }

  recordedHosts(main: string): void {
    if (validConfig(main)?.agents.order.includes(this.host) === false)
      this.add({
        kind: 'missing',
        subject: configFile,
        cause: `agents.order lacks ${this.host}; run setup with ${this.host}`,
        target: fixed,
      });
  }

  hostPart(): Promise<void> {
    const parts: Record<Host, () => Promise<void>> = {
      claude: () => this.claude(),
      codex: () => this.codex(),
      opencode: () => this.opencode(),
    };
    return parts[this.host]();
  }

  async plane(place: PlaneProject): Promise<void> {
    const client = planeConnection(place);
    const read = await readPlane(place, process.env.PLANE_API_KEY, client);
    if (read.server === 'no-answer') process.stderr.write(client.stderr());
    this.findings.push(...planeFindings(place, read));
  }

  async tracker({ host, repository: name }: Origin, choice: Choice): Promise<void> {
    const { tracker, codeHost } = services(choice, this.root, undefined, {
      ...process.env,
      GH_HOST: host,
      GH_REPO: name,
    });
    try {
      await codeHost.repository();
    } catch {
      this.add({
        kind: 'blocked',
        subject: name,
        cause: `cannot read the ${codeHost.name} repository of origin${choice.landing === 'pr' ? ' with gh' : ''}`,
      });
      return;
    }
    let found: readonly string[];
    try {
      found = await tracker.labels();
    } catch {
      this.add({
        kind: 'blocked',
        subject: `${name} labels`,
        cause: 'cannot read the labels of the GitHub repository with gh',
      });
      return;
    }
    for (const label of labels) {
      if (found.includes(label)) continue;
      const variant = found.find((other) => other.toLowerCase() === label);
      if (variant === undefined) {
        this.add({
          kind: 'missing',
          subject: `label ${label}`,
          cause: 'the repository has no such label; setup makes it',
          target: { kind: 'label' },
        });
      } else
        this.add({
          kind: 'invalid',
          subject: `label ${label}`,
          cause: `the repository has ${variant}; rename it to ${label} by hand`,
          target: { kind: 'label' },
        });
    }
    if (tracker.priorityOptions === undefined) return;
    const cause = await tracker.priorityOptions().then(
      (options) => (options === null ? noField : missingOptions(options)),
      () => unreadFields,
    );
    if (cause !== null) this.add({ kind: 'optional', subject: 'issue field Priority', cause });
  }
}

export async function setupStatus(operation: Operation): Promise<ExitCode> {
  const { checkout, host } = operation;
  const out = (line: string) => process.stdout.write(`${line}\n`);
  if (checkout.active === null || checkout.main === null) {
    out(`setup: host ${host}`);
    out(`setup: missing: checkout: ${checkout.cwd} is in no Git checkout`);
    out('Enter the main checkout of the project, then run /celetis:setup there');
    return exits.prerequisite;
  }
  out(checkoutLine(checkout.active));
  out(`setup: host ${host}`);
  const status = new Status(checkout.active, host, true, checkout.folder ?? '');
  const config = await status.config();
  if (config?.trunk !== undefined) out(`setup: trunk: ${printable(config.trunk)}`);
  const configFindings = status.findings.splice(0);
  const origin = await status.origin(config === null || config.tracker === 'github');
  status.findings.push(...configFindings);
  if (config?.landing === 'merge') await status.configured('suite', config.suite);
  if (config?.worktreeSetup) await status.configured('worktreeSetup', config.worktreeSetup);
  await status.record();
  status.recordedHosts(checkout.main);
  const domainless = config === null ? null : domainsFinding(config.domains);
  if (domainless !== null) status.add(domainless);
  await status.instructions();
  await status.hostPart();
  const ignored = ignoreLines(status.folder);
  await status.requiredLines('.gitignore', ignored.project);
  if (status.folder) await status.requiredLines(topPath(status.folder), ignored.top);
  await status.requiredLines('.gitattributes', attributes);
  if (origin !== null) await status.tracker(origin, config ?? freshChoice);
  const place = planePlace(config, validConfig(checkout.main));
  if (place !== null) await status.plane(place);
  const channels = validConfig(checkout.main)?.channels ?? [];
  const transport = { fetch: (url: string, init: RequestInit) => fetch(url, init), now: () => Date.now() };
  const channelReads = await readChannels(channels, process.env.AZURE_DEVOPS_EXT_PAT, transport);
  status.findings.push(...channelReads.findings);
  for (const line of channelReads.lines) out(line);
  const { lines: report, code } = statusReport(
    status.findings,
    status.stops,
    checkout.main,
    config === null ? [] : fieldNotices(config, deprecatedFields),
  );
  for (const line of report) out(line);
  return code;
}

export async function requireWired(main: string, host: Host, prefix: string): Promise<void> {
  const status = new Status(main, host, false);
  await status.record();
  status.recordedHosts(main);
  await status.hostPart();
  const stops = status.findings.filter(status.stops);
  if (!stops.length) return;
  throw new HostError(
    [
      `${prefix}: the project is not wired for ${host}`,
      ...stops.map(findingLine),
      `Run /celetis:setup with ${host} in the main checkout: ${main}`,
    ].join('\n'),
    exits.prerequisite,
  );
}
