import { constants as fsConstants } from 'node:fs';
import { access, lstat, mkdir, mkdtemp, readFile, rm, rmdir, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, posix, relative, resolve, sep, win32 } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { localOrderFile, readLocalOrder, removeLocalOrder, validateAgentOrder } from './lib/agent/order.ts';
import { CodeHostError } from './lib/code-host/code-host.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts, type Operation } from './lib/command/operation.ts';
import { engineReader, readConfig, readConfigText } from './lib/config/config.ts';
import { type Conversion, convertConfig } from './lib/config/convert.ts';
import {
  type Config,
  ConfigError,
  configErrors,
  configSchema,
  formatConfigError,
  type Host,
  type PlaneProject,
  parseConfigText,
  parseDomainsText,
  printable,
  validateConfig,
  validatePlane,
  validateWorktreeSetup,
} from './lib/config/core.ts';
import { type ConfigEdit, type ConfigPath, editConfig } from './lib/config/edit.ts';
import { type ExitCode, exits, labels, usage } from './lib/contract/contract.ts';
import { hostAdapter, type Need, requireCan } from './lib/host/hosts.ts';
import { checkClaudePolicy } from './lib/plugin/policy.ts';
import { runGit, spawnGit } from './lib/process/git.ts';
import { elsewhereLine } from './lib/project/project.ts';
import { engineRelease } from './lib/release/release.ts';
import { type Choice, missingKey, services } from './lib/services/services.ts';
import { domainsUpdate } from './lib/setup/domains.ts';
import {
  exposedFiles,
  exposedRefusal,
  folderExclude,
  parentFolders,
  retiredIgnores,
  withoutLines,
} from './lib/setup/exposed.ts';
import { editJSON, jsonStyle, layoutJSON } from './lib/setup/json-layout.ts';
import { labelStyles, sameLabel } from './lib/setup/labels.ts';
import { creationWarning, missingOptions, pinSteps, unreadFields } from './lib/setup/priority-field.ts';
import {
  movedEntries,
  ownedOrder,
  parseOldRecord,
  parseSetupLock,
  placedRecord,
  type SetupEntry,
  type SetupRecord,
  setupLockText,
} from './lib/setup/record.ts';
import { freshChoice, originHost, setupStatus } from './lib/setup/status.ts';
import {
  allowRules,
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
  normal,
  oldRecord,
  opencodeConfig,
  opencodeJsonc,
  opencodeList,
  opencodePlugin,
  opencodePluginText,
  opencodePolicy,
  ruleList,
  settings,
  settingsForm,
  settingsObject,
  superpowersItems,
  superpowersPackage,
  superpowersPin,
  topIgnore,
  topPath,
  trackingProblem,
} from './lib/setup/wiring.ts';
import { installRecorder, markDefect, passOn } from './lib/state/events.ts';
import { fits } from './lib/state/schemas.ts';
import { laneFolder, laneFolderName, repositoryLayout, withLock } from './lib/state/state.ts';
import { TrackerError } from './lib/tracker/tracker.ts';
import { setupTrunk } from './lib/trunk/trunk.ts';
import { markerOf, removeCheckout, runSetup, setupFile, worktrees } from './lib/workflow/worktree.ts';

const subject = 'chore(celetis): wire the project for the celetis lanes';
const setupPaths = [
  configFile,
  lockFile,
  oldRecord,
  codexRules,
  opencodePlugin,
  settings,
  '.gitignore',
  '.gitattributes',
  'AGENTS.md',
  'CLAUDE.md',
  '.claude/CLAUDE.md',
];
type Options = {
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
type Command =
  | { command: 'check' }
  | { command: 'status' }
  | { command: 'push' }
  | { command: 'remove' }
  | { command: 'lane'; path: string }
  | { command: 'write' | 'try'; options: Options };
type WiringChange = { kind: 'write'; contents: string | Buffer } | { kind: 'delete' };
const shown = (value: unknown) => (typeof value === 'object' ? JSON.stringify(value) : value);
const appendLine = (text: string, line: string) =>
  hasLine(text, line) ? text : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
function fail(message: string, code: ExitCode = exits.prerequisite): never {
  throw new HostError(`setup: ${message}`, code);
}
async function fromGitHub<T>(call: Promise<T>, message: string): Promise<T> {
  return call.catch((error: unknown) => {
    if (!(error instanceof TrackerError || error instanceof CodeHostError)) throw error;
    process.stderr.write(error.stderr ?? `${error.text}\n`);
    return fail(message, exits.blocked);
  });
}
function badUsage(): never {
  throw new HostError(usage('setup'), exits.usage);
}
function checkJSONKeys(path: string, source: string): void {
  if (ambiguousJSON(source)) fail(`${path} is ambiguous; fix duplicate object keys first`);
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

function parseCommand(argv: string[]): Command {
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

async function hasConfig(checkout: string): Promise<boolean> {
  return (
    (await lstat(join(checkout, configFile)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    })) !== null
  );
}

class Setup {
  constructor(readonly operation: Operation) {
    this.cwd = operation.checkout.cwd;
    this.config = operation.mainConfig;
  }

  cwd: string;
  config: Config | null;
  answers: Choice | null = null;
  top = '';
  folder = '';
  testLane = '';
  trunk = '';
  writeTrunk = false;
  trunkAnswer: string | null = null;
  trunkForm: 'check' | 'write' = 'write';
  trunkFacts: { branch: string; default: string; named: string | null } | null = null;
  ahead = 0;
  diagnostic = false;
  domains: Readonly<Record<string, string>> | null = null;
  files = new Map<string, WiringChange>();
  previous: SetupRecord = { files: [], entries: {} };
  previousHosts: readonly Host[] | null = null;
  teamOrder: readonly Host[] | null = null;
  migrating = false;
  owned: { files: string[]; entries: Record<string, SetupEntry[]> } = { files: [], entries: {} };
  affected = new Set(setupPaths);

  async savedConfig(): Promise<Config | null> {
    if (this.config !== null) return this.config;
    if (await hasConfig(this.cwd))
      try {
        return readConfig(this.cwd);
      } catch (error) {
        if (!(error instanceof ConfigError)) throw error;
      }
    return null;
  }
  async choice(): Promise<Choice> {
    return this.answers ?? (await this.savedConfig()) ?? freshChoice;
  }
  async onOrigin(branch: string): Promise<boolean> {
    const result = await runGit(['ls-remote', '--exit-code', '--heads', 'origin', `refs/heads/${branch}`], {
      cwd: this.cwd,
    });
    if (result.code === 2) return false;
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    return true;
  }

  output(text: string): void {
    (this.diagnostic ? process.stderr : process.stdout).write(text);
  }
  warn(message: string): void {
    this.output(`setup: warning: ${message}\n`);
  }
  review(path: string, evidence: string): void {
    this.warn(
      `${path}: ${evidence}; the owner must review this old wiring; setup preserves the content; follow https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md#review-old-wiring (plugins/celetis/docs/setup.md, "Review old wiring")`,
    );
  }
  async git(args: string[]): Promise<string> {
    const result = await runGit(args, { cwd: this.cwd });
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    process.stderr.write(result.stderr);
    return result.stdout.trimEnd();
  }
  async live(args: string[], message?: string): Promise<void> {
    const code = await spawnGit(args, { cwd: this.cwd, stdio: ['inherit', this.diagnostic ? 2 : 1, 2] });
    if (code !== 0) {
      if (message) fail(message, exits.blocked);
      throw new HostError('', exits.blocked);
    }
  }
  async checkMain(): Promise<void> {
    try {
      this.top = resolve(await this.git(['rev-parse', '--show-toplevel']));
    } catch (error) {
      throw new HostError(
        error instanceof Error ? error.message : String(error),
        error instanceof HostError ? error.code : exits.blocked,
      );
    }
    if (
      (await this.git(['rev-parse', '--path-format=absolute', '--git-dir'])) !==
      (await this.git(['rev-parse', '--path-format=absolute', '--git-common-dir']))
    )
      fail(`run setup in the main checkout, not in a linked worktree: ${this.top}`);
    this.folder = this.operation.checkout.folder ?? '';
    this.cwd = join(this.top, this.folder);
    this.testLane = join(laneFolder(this.top), 'setup-try');
    if (!this.folder) return;
    this.affected.add(topPath(this.folder));
    this.output(`setup: project root ${this.cwd}\n`);
  }
  async checkTrunk(): Promise<void> {
    await this.checkMain();
    const choice = await this.choice();
    const { codeHost } = services(choice, this.cwd);
    const message =
      choice.landing === 'pr'
        ? `origin is not a ${codeHost.name} repository that gh can read`
        : `cannot read the default branch from ${codeHost.name}`;
    let repo: Awaited<ReturnType<typeof codeHost.repository>>;
    if (choice !== freshChoice) repo = await fromGitHub(codeHost.repository(), message);
    else
      try {
        repo = await codeHost.repository();
      } catch (first) {
        if (!(first instanceof TrackerError || first instanceof CodeHostError)) throw first;
        repo = await services({ ...freshChoice, landing: 'merge' }, this.cwd)
          .codeHost.repository()
          .catch(() => fromGitHub(Promise.reject(first), message));
      }
    const defaultBranch = repo.defaultBranch;
    const branch = await this.git(['branch', '--show-current']);
    const named = (await this.savedConfig())?.trunk ?? null;
    const decision = setupTrunk({
      branch,
      defaultBranch,
      named,
      answer: this.trunkAnswer,
      onOrigin: named !== null || branch === '' || branch === defaultBranch || (await this.onOrigin(branch)),
      form: this.trunkForm,
    });
    if (decision.kind === 'refused') fail(printable(decision.line), exits[decision.exit]);
    this.trunk = decision.kind === 'ask' ? decision.branch : decision.trunk;
    this.writeTrunk = decision.kind === 'wired' && decision.write;
    this.trunkFacts = { branch, default: defaultBranch, named };
    await this.live(['fetch', '-q', 'origin', this.trunk], `cannot fetch ${this.trunk} from origin`);
    if (Number(await this.git(['rev-list', '--count', `HEAD..origin/${this.trunk}`])) !== 0)
      fail(`the local ${this.trunk} is behind origin/${this.trunk} or has diverged from it; run git pull first`);
    this.ahead = Number(await this.git(['rev-list', '--count', `origin/${this.trunk}..HEAD`]));
    if (this.ahead) {
      this.warn(
        `the local ${this.trunk} is ${this.ahead} commit${this.ahead === 1 ? '' : 's'} ahead of origin/${this.trunk}; the push carries ${this.ahead === 1 ? 'it' : 'them'}:`,
      );
      this.output(`${await this.git(['log', '--reverse', '--format=  %s', `origin/${this.trunk}..HEAD`])}\n`);
    }
  }
  async changedPaths(): Promise<string[]> {
    const result = await runGit(
      ['--literal-pathspecs', 'status', '--porcelain', '-z', '--untracked-files=all', '--', ...this.affected],
      {
        cwd: this.cwd,
      },
    );
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    const rows = result.stdout.split('\0');
    const paths: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i] as string;
      if (!row) continue;
      paths.push(posix.relative(this.folder, row.slice(3)));
      if (row[0] === 'R' || row[0] === 'C') i++;
    }
    return paths;
  }
  async checkStaged(): Promise<void> {
    const result = await runGit(['diff', '--cached', '--quiet'], { cwd: this.cwd });
    if (result.code !== 0) fail('the index holds staged changes; commit or unstage them first');
  }
  private async checkSetupSource(reference: string): Promise<void> {
    await setupFile(this.cwd, reference);
    const tracked = await runGit(
      ['--literal-pathspecs', 'ls-files', '--stage', '--error-unmatch', '-z', '--', reference],
      { cwd: this.cwd },
    );
    if (tracked.code !== 0) fail(`cannot check ${reference} in the index: ${tracked.stderr.trimEnd()}`, exits.blocked);
    const [entry, path] = tracked.stdout.split('\t');
    if (!/^100(?:644|755) [0-9a-f]+ 0$/.test(entry ?? '') || path !== `${reference}\0`)
      fail(`${reference} is no regular tracked file; commit it on ${this.trunk} first`);
    for (const cached of [true, false]) {
      const result = await runGit(
        [
          '--literal-pathspecs',
          'diff',
          '--no-ext-diff',
          '--quiet',
          ...(cached ? ['--cached', 'HEAD'] : []),
          '--',
          reference,
        ],
        { cwd: this.cwd },
      );
      if (result.code === 1)
        fail(
          `${reference} differs in the ${cached ? 'index from local trunk HEAD' : 'working tree from the index'}; commit it first`,
        );
      if (result.code !== 0) fail(`cannot check ${reference}: ${result.stderr.trimEnd()}`, exits.blocked);
    }
    const hash = await runGit(['hash-object', `--path=${reference}`, '--', reference], { cwd: this.cwd });
    if (hash.code !== 0) fail(`cannot check ${reference}: ${hash.stderr.trimEnd()}`, exits.blocked);
    if (hash.stdout.trimEnd() !== entry?.split(' ')[1])
      fail(`${reference} differs in the working tree from the index; commit it first`);
  }
  async check(reference = ''): Promise<void> {
    await this.checkTrunk();
    if (reference) await this.checkSetupSource(reference);
    if (/^i\/(?:crlf|mixed)/.test(await this.git(['ls-files', '--eol', '--', configFile])))
      fail(`the index holds ${configFile} with CRLF line endings; convert it to LF and commit it first`);
    const record = await this.readRecord();
    for (const path of [...record.files, ...Object.keys(record.entries)]) this.affected.add(path);
    if ((this.previousHosts ?? this.teamOrder)?.includes('opencode')) this.affected.add(opencodeConfig);
    const dirty = await this.changedPaths();
    if (dirty.length) fail(`commit or drop the uncommitted changes of these files first: ${dirty.join(' ')}`);
    await this.checkStaged();
    await this.checkExposed(record);
  }
  private async checkExposed(record: SetupRecord): Promise<void> {
    const retired = retiredIgnores(record, await this.get('.gitignore'), ignoreLines(this.folder).project);
    if (!retired.length) return;
    const listing = ['ls-files', '-z', '-o', '--exclude-standard'];
    const candidates = exposedFiles(
      await this.git(listing),
      await this.git([...listing, ...retired.map((line) => `--exclude=!${folderExclude(this.folder, line)}`)]),
    );
    if (!candidates.length) return;
    const files = await this.notIgnoredWithout(retired, candidates);
    if (files.length) fail(exposedRefusal(retired, files));
  }
  // `--exclude=!` also overrides the other ignore rules, so ask git again with only the retired lines gone.
  private async notIgnoredWithout(retired: readonly string[], paths: readonly string[]): Promise<string[]> {
    const gitDir = await this.git(['rev-parse', '--path-format=absolute', '--git-dir']);
    // A relative core.excludesFile would resolve against the mirror.
    const configured = await runGit(['config', '--path', '--get', 'core.excludesFile'], { cwd: this.cwd });
    if (configured.code > 1) fail(`cannot check the ignore rules: ${configured.stderr.trimEnd()}`, exits.blocked);
    const excludes = configured.stdout.trim();
    const settings = excludes ? ['-c', `core.excludesFile=${resolve(this.cwd, excludes)}`] : [];
    const mirror = await mkdtemp(join(tmpdir(), 'celetis-ignore.'));
    const placed = (path: string) => posix.join(this.folder, path);
    try {
      for (const above of parentFolders([`${this.folder}/`]).filter((folder) => folder !== this.folder)) {
        await mkdir(join(mirror, above), { recursive: true });
        const file = posix.join(posix.relative(this.folder, above), '.gitignore');
        await writeFile(
          join(mirror, above, '.gitignore'),
          await this.get(file),
          this.byteFile(file) ? 'latin1' : 'utf8',
        );
      }
      for (const folder of parentFolders(paths)) {
        await mkdir(join(mirror, this.folder, folder), { recursive: true });
        const file = folder ? `${folder}/.gitignore` : '.gitignore';
        const rules = await this.get(file);
        const kept = folder ? rules : withoutLines(rules, retired);
        await writeFile(join(mirror, this.folder, file), kept, this.byteFile(file) ? 'latin1' : 'utf8');
      }
      for (const path of paths.filter((item) => item.endsWith('/')))
        await mkdir(join(mirror, this.folder, path), { recursive: true });
      const result = await runGit(
        [...settings, `--git-dir=${gitDir}`, `--work-tree=${mirror}`, 'check-ignore', '--no-index', '-z', '--stdin'],
        { cwd: mirror, input: paths.map((path) => `${placed(path)}\0`).join('') },
      );
      if (result.code > 1) fail(`cannot check the ignore rules: ${result.stderr.trimEnd()}`, exits.blocked);
      const ignored = new Set(result.stdout.split('\0'));
      return paths.filter((path) => !ignored.has(placed(path)));
    } finally {
      await rm(mirror, { recursive: true, force: true });
    }
  }
  async get(path: string): Promise<string> {
    await this.checkDestination(path);
    const planned = this.files.get(path);
    if (planned)
      return planned.kind === 'delete'
        ? ''
        : Buffer.isBuffer(planned.contents)
          ? planned.contents.toString(this.byteFile(path) ? 'latin1' : 'utf8')
          : planned.contents;
    try {
      return await readFile(join(this.cwd, path), this.byteFile(path) ? 'latin1' : 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
      fail(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`, exits.blocked);
    }
  }
  async text(path: string): Promise<string | undefined> {
    await this.checkDestination(path);
    let source: Buffer;
    try {
      source = await readFile(join(this.cwd, path));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      fail(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`, exits.blocked);
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(source);
    } catch {
      fail(`${path}: need valid UTF-8`, exits.usage);
    }
  }
  async readRecord(): Promise<SetupRecord> {
    const lock = await this.text(lockFile);
    if (lock !== undefined) return placedRecord(parseSetupLock(lock, lockFile), this.folder);
    const old = await this.text(oldRecord);
    if (old === undefined) return { files: [], entries: {} };
    const { hosts, ...record } = parseOldRecord(old, oldRecord);
    this.previousHosts = hosts;
    this.migrating = true;
    return record;
  }
  private async checkDestination(path: string): Promise<void> {
    const problem = await destinationProblem(this.cwd, path);
    if (problem) fail(problem.message, problem.kind === 'blocked' ? exits.blocked : exits.prerequisite);
  }
  async there(path: string): Promise<boolean> {
    return (
      (await lstat(join(this.cwd, path)).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return null;
        fail(`cannot inspect ${path}: ${error.message}`, exits.blocked);
      })) !== null
    );
  }
  byteFile(path: string): boolean {
    return (
      ['AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md', '.gitignore', '.gitattributes'].includes(path) ||
      (this.folder !== '' && path === topPath(this.folder))
    );
  }
  claimed(path: string, entry: SetupEntry): boolean {
    return (this.previous.entries[path] ?? []).some((old) => isDeepStrictEqual(old, entry));
  }
  put(path: string, contents: string | Buffer): void {
    this.files.set(path, {
      kind: 'write',
      contents: typeof contents === 'string' && this.byteFile(path) ? Buffer.from(contents, 'latin1') : contents,
    });
  }
  own(path: string, entry: SetupEntry): void {
    this.owned.entries[path] ??= [];
    this.owned.entries[path].push(entry);
  }
  async ownLines(path: string, values: string[], owned = true): Promise<void> {
    let text = await this.get(path);
    for (const value of values) {
      if (owned) this.own(path, value);
      text = appendLine(text, Buffer.from(value).toString('latin1'));
    }
    this.put(path, text);
  }
  async planSettings(selected: boolean): Promise<void> {
    const source = await this.get(settings);
    let doc: unknown = {};
    if (await this.there(settings)) {
      try {
        doc = JSON.parse(source);
      } catch {
        fail(`${settings} is no JSON object; fix it first`);
      }
      checkJSONKeys(settings, source);
    }
    if (!fits(settingsObject, doc)) fail(`${settings} is no JSON object; fix it first`);
    if (badAllow(doc.permissions)) fail(`${settings}: permissions.allow is no array; fix it first`);
    let changed = false;
    const wanted = selected ? settingsForm() : [];
    for (const entry of this.previous.entries[settings] ?? []) {
      if (
        typeof entry === 'string' ||
        !('path' in entry) ||
        wanted.some((form) =>
          isDeepStrictEqual({ path: form.path, ...(form.item === undefined ? {} : { item: form.item }) }, entry),
        )
      )
        continue;
      const group = doc[entry.path[0] as string];
      if (!fits(settingsObject, group)) continue;
      const key = entry.path[1] as string;
      if (entry.item === undefined) {
        if (Object.hasOwn(group, key)) {
          delete group[key];
          if (!Object.keys(group).length) delete doc[entry.path[0] as string];
          changed = true;
        }
      } else {
        const value = group[key];
        if (!fits(ruleList, value)) continue;
        const remaining = value.filter((item) => item !== entry.item);
        if (remaining.length !== value.length) {
          group[key] = remaining;
          changed = true;
        }
      }
    }
    for (const form of wanted) {
      const parentKey = form.path[0] as string;
      const key = form.path[1] as string;
      if (!Object.hasOwn(doc, parentKey)) doc[parentKey] = {};
      const group = doc[parentKey];
      if (!fits(settingsObject, group)) fail(`${settings}: ${parentKey} is no object; fix it first`);
      const present = Object.hasOwn(group, key);
      const value = group[key];
      if (form.item !== undefined) {
        if (!present) {
          group[key] = [form.item];
          changed = true;
        } else if (!fits(ruleList, value)) fail(`${settings}: ${form.path.join('.')} is no array; fix it first`);
        else if (!value.includes(form.item)) {
          value.push(form.item);
          changed = true;
        }
        this.own(settings, { path: form.path, item: form.item });
      } else if (!present) {
        group[key] = form.value;
        this.own(settings, { path: form.path });
        changed = true;
      } else if (this.claimed(settings, { path: form.path })) {
        if (!isDeepStrictEqual(value, form.value)) {
          group[key] = form.value;
          changed = true;
        }
        this.own(settings, { path: form.path });
      } else if (isDeepStrictEqual(value, form.value)) this.own(settings, { path: form.path });
      else this.warn(`${settings}: ${form.path.join('.')} differs from the current form; setup leaves it`);
    }
    if (!selected)
      for (const form of settingsForm()) {
        const group = doc[form.path[0] as string];
        const value = fits(settingsObject, group) ? group[form.path[1] as string] : undefined;
        if (form.item === undefined ? value !== undefined : fits(ruleList, value) && value.includes(form.item))
          this.review(
            settings,
            `${form.path.join('.')}${form.item === undefined ? '' : `: ${form.item}`}; integration for the unselected Claude host`,
          );
      }
    try {
      checkClaudePolicy([{ path: join(this.cwd, settings), value: doc }]);
    } catch (error) {
      this.warn((error as Error).message);
    }
    if (!changed) return;
    const replaced = settingsForm()
      .filter((form) => form.item === undefined)
      .map((form) => form.path);
    await this.putJSON(settings, doc, replaced);
  }
  async putJSON(path: string, doc: unknown, replaced: readonly (readonly string[])[]): Promise<void> {
    if (!(await this.there(path))) {
      this.put(path, `${layoutJSON(doc, jsonStyle(''))}\n`);
      return;
    }
    const bytes = await readFile(join(this.cwd, path)).catch((error: unknown) =>
      fail(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`, exits.blocked),
    );
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      fail(`${path}: need valid UTF-8; repair the file by hand first`);
    }
    const edited = editJSON(text, doc, jsonStyle(text), replaced);
    let value: unknown;
    try {
      value = JSON.parse(edited);
    } catch {}
    if (!isDeepStrictEqual(value, doc))
      fail(`cannot preserve unrelated values of ${path}; repair the file by hand first`);
    this.put(path, edited);
  }
  async planOpenCode(selected: boolean): Promise<void> {
    if (selected && (await this.there(opencodeJsonc)))
      fail(
        `${opencodeJsonc}: setup does not edit JSONC; move its content into ${opencodeConfig} or remove it by hand first`,
      );
    const previous = this.previous.entries[opencodeConfig] ?? [];
    const present = await this.there(opencodeConfig);
    if (!selected && (!previous.length || !present)) return;
    const source = await this.get(opencodeConfig);
    let doc: unknown = {};
    if (present) {
      try {
        doc = JSON.parse(source);
      } catch {
        fail(`${opencodeConfig} is no JSON object; fix it first`);
      }
      checkJSONKeys(opencodeConfig, source);
    }
    if (!fits(settingsObject, doc)) fail(`${opencodeConfig} is no JSON object; fix it first`);
    const list = (key: 'policies' | 'plugins') =>
      opencodeList(doc, key) ?? fail(`${opencodeConfig}: ${key} is no array; fix it first`);
    const policies = list('policies');
    const plugins = list('plugins');
    const policyClaimed = this.claimed(opencodeConfig, { path: ['policies'], item: opencodePolicy });
    const claims = claimedSuperpowers(previous);
    const powers = plugins.flatMap((item, index) => (superpowersPackage(item) === null ? [] : [index]));
    const holding = (names: readonly string[]) =>
      powers.find((index) => {
        const name = superpowersPackage(plugins[index]);
        return name !== null && names.includes(name);
      });
    const ambiguous = () =>
      fail(`${opencodeConfig}: plugins holds more than one Superpowers item; remove the extra copy by hand first`);
    let changed = false;
    if (!selected) {
      if (policyClaimed) {
        const kept = policies.filter((item) => !isOpencodePolicy(item));
        if (kept.length !== policies.length) {
          changed = true;
          if (kept.length) doc.policies = kept;
          else delete doc.policies;
        }
      }
      if (claims.length) {
        const index = holding(claims) ?? (powers.length > 1 ? ambiguous() : powers[0]);
        if (index !== undefined) {
          changed = true;
          const kept = plugins.filter((_, at) => at !== index);
          if (kept.length) doc.plugins = kept;
          else delete doc.plugins;
        }
      }
      if (changed && !Object.keys(doc).length) {
        this.files.set(opencodeConfig, { kind: 'delete' });
        return;
      }
    } else {
      if (!policies.some(isOpencodePolicy)) {
        doc.policies = [...policies, opencodePolicy];
        changed = true;
      }
      this.own(opencodeConfig, { path: ['policies'], item: opencodePolicy });
      const items = superpowersItems(plugins, claims);
      if (items.kind === 'ambiguous') return ambiguous();
      if (items.kind !== 'unclaimed') this.own(opencodeConfig, { path: ['plugins'], item: superpowersPin });
      if (items.kind === 'none') {
        doc.plugins = [...plugins, superpowersPin];
        changed = true;
      } else if (items.kind === 'claimed') {
        plugins[items.index] = superpowersPin;
        changed = true;
      } else
        for (const { index, repeat } of items.extra)
          this.warn(
            `${opencodeConfig}: plugins: ${JSON.stringify(plugins[index])} ${repeat ? 'repeats the current form' : `differs from the current form ${superpowersPin}`}; setup leaves it`,
          );
    }
    if (changed) await this.putJSON(opencodeConfig, doc, []);
  }
  async configError(checkout: string, error: unknown): Promise<void> {
    if (!(error instanceof ConfigError)) throw error;
    console.error(formatConfigError(checkout, error, await engineReader(checkout)));
  }
  async configOf(
    dir: string,
    announce: boolean,
    hosts: readonly Host[] | null,
  ): Promise<{ config: Config | null; conversion: Conversion | null }> {
    if (!(await hasConfig(dir))) return { config: null, conversion: null };
    try {
      const text = readConfigText(dir);
      const conversion = convertConfig(text, hosts);
      if (conversion) {
        if (announce) {
          this.output(
            `setup: ${configFile}: schema ${conversion.from || 'none'}: setup converts the file to schema ${configSchema}\n`,
          );
          for (const change of conversion.changes) this.output(`setup: ${configFile}: ${change}\n`);
        }
        const errors = configErrors(parseConfigText(conversion.text));
        if (hosts === null && errors.some((error) => error.field.startsWith('agents'))) {
          this.output(`setup: ${configFile}: agents.order: setup writes it from --hosts\n`);
          return { config: null, conversion };
        }
        if (errors.length) {
          for (const error of errors) console.error(`setup: ${configFile}: ${error.field}: ${error.message}`);
          fail(`${configFile}: edit these fields by hand, then run setup again`, exits.usage);
        }
      }
      return { config: validateConfig(parseConfigText(conversion?.text ?? text)), conversion };
    } catch (error) {
      if (error instanceof ConfigError)
        throw new HostError(formatConfigError(dir, error, await engineReader(dir)), exits.usage);
      throw error;
    }
  }
  async planConfig(opts: Options, scratch: string): Promise<void> {
    let original: Partial<Config> & { suite?: string; plane?: PlaneProject } = {};
    const { config: found, conversion } = await this.configOf(this.cwd, false, opts.hosts);
    if (found) {
      this.config = found;
      original = { ...found };
      for (const key of conversion?.added ?? []) delete original[key as keyof typeof original];
    }
    const desired = { ...original };
    const updates: (readonly [ConfigPath, ConfigEdit])[] = [];
    const { choice } = opts;
    const wanted: (readonly [
      'schema' | 'tracker' | 'landing' | 'suite' | 'plane' | 'trunk',
      string | number | PlaneProject,
    ])[] = [
      ['schema', configSchema],
      ['tracker', choice.tracker],
      ['landing', choice.landing],
    ];
    const settled = <Key extends 'tracker' | 'landing'>(key: Key) =>
      this.claimed(configFile, { path: [key] }) ? choice[key] : (original[key] ?? choice[key]);
    const landing = settled('landing');
    const tracker = settled('tracker');
    if (opts.suite && landing === 'merge') wanted.push(['suite', opts.suite]);
    if (landing === 'pr' && original.suite !== undefined && !this.claimed(configFile, { path: ['suite'] }))
      fail(`${configFile}: suite is unowned and blocks landing pr; remove suite by hand first`);
    if (choice.tracker === 'plane' && tracker === 'plane') wanted.push(['plane', choice.plane]);
    if (this.writeTrunk) wanted.push(['trunk', this.trunk]);
    if (tracker !== 'plane' && original.plane !== undefined && !this.claimed(configFile, { path: ['plane'] }))
      fail(`${configFile}: plane is unowned and blocks tracker ${tracker}; remove plane by hand first`);
    for (const entry of this.previous.entries[configFile] ?? []) {
      if (
        typeof entry !== 'string' &&
        'path' in entry &&
        entry.path[0] !== 'agents' &&
        !wanted.some(([key]) => key === entry.path[0])
      ) {
        const key = entry.path[0] as keyof typeof desired;
        if (Object.hasOwn(desired, key)) {
          delete desired[key];
          updates.push([[key], undefined]);
        }
      }
    }
    for (const [key, value] of wanted) {
      if (
        original[key] === undefined ||
        this.claimed(configFile, { path: [key] }) ||
        isDeepStrictEqual(original[key], value)
      ) {
        this.own(configFile, { path: [key] });
        if (!isDeepStrictEqual(desired[key], value)) {
          Object.assign(desired, { [key]: value });
          if (typeof value === 'object' && original.plane !== undefined) {
            for (const child of ['url', 'workspace', 'project'] as const)
              if (original.plane[child] !== value[child]) updates.push([[key, child], value[child]]);
          } else updates.push([[key], value]);
        }
      } else this.warn(`${configFile}: ${key} is ${shown(original[key])}, not ${shown(value)}; setup leaves it`);
    }
    desired.agents = { ...found?.agents, order: opts.hosts };
    this.own(configFile, { path: ['agents', 'order'] });
    if (!isDeepStrictEqual(found?.agents.order, opts.hosts)) updates.push([['agents', 'order'], opts.hosts]);
    if (opts.setup) {
      if (original.worktreeSetup !== undefined) {
        if (original.worktreeSetup !== opts.setup)
          this.warn(`${configFile}: worktreeSetup differs from the requested setup reference; setup leaves it`);
      } else {
        desired.worktreeSetup = opts.setup;
        updates.push([['worktreeSetup'], opts.setup]);
      }
    }
    if (this.domains) {
      const found = domainsUpdate(original.domains, this.domains);
      if ('warning' in found) this.warn(found.warning);
      else {
        desired.domains = this.domains;
        updates.push(found.update);
      }
    }
    const source = await this.get(configFile);
    const proposed = editConfig(conversion?.text ?? source, updates);
    if (proposed !== source) {
      await writeFile(join(scratch, configFile), proposed);
      let actual: Config;
      try {
        actual = readConfig(scratch);
      } catch (error) {
        await this.configError(scratch, error);
        fail(`cannot update ${configFile}; repair its fields by hand first`, exits.usage);
      }
      if (!isDeepStrictEqual(actual, desired))
        fail(`cannot preserve unrelated values of ${configFile}; repair its fields by hand first`);
      this.put(configFile, proposed);
      this.answers = actual;
    } else this.answers = found;
  }
  async retireLines(agentsPath: string, hosts: readonly Host[]): Promise<void> {
    for (const [recordedPath, entries] of Object.entries(this.previous.entries)) {
      const path = recordedPath === 'AGENTS.md' ? agentsPath : recordedPath;
      const retiring = entries
        .filter((entry): entry is string => typeof entry === 'string')
        .filter((entry) => {
          if (path === '.gitignore') return !ignoreLines(this.folder).project.includes(entry);
          if (this.folder && path === topPath(this.folder)) return !ignoreLines(this.folder).top.includes(entry);
          if (path === '.gitattributes') return !attributes.includes(entry);
          if (recordedPath === 'CLAUDE.md' || recordedPath === '.claude/CLAUDE.md')
            return (
              !hosts.includes('claude') || entry !== `@${relative(dirname(path), 'AGENTS.md').split(sep).join('/')}`
            );
          return true;
        });
      const marker = entries.some((entry) => typeof entry !== 'string' && 'start' in entry);
      if ((!retiring.length && (!marker || path === agentsPath)) || !(await this.there(path))) continue;
      let source = await this.get(path);
      if (marker && path !== agentsPath) {
        managedInstructions(path, source);
        const markers = [...source.matchAll(/(?:^|\n)(<!-- CELETIS:(START|END) -->)(?=\r?\n|$)/g)];
        const [start, end] = markers;
        if (start && end)
          source =
            source.slice(0, start.index + (start[0].startsWith('\n') ? 1 : 0)) +
            source.slice(end.index + end[0].length);
      }
      const physical = source.match(/[^\n]*\n|[^\n]+$/g) ?? [];
      for (const entry of retiring) {
        const matches = physical.flatMap((line, index) => (normal(line.replace(/\n$/, '')) === entry ? [index] : []));
        if (matches.length > 1)
          fail(`${path}: repeated recorded line ${entry}; remove the ambiguous copy by hand first`);
        const index = matches[0];
        if (index === undefined) continue;
        physical[index] = '';
      }
      source = physical.join('');
      this.put(path, source);
    }
  }
  async reportOldWiring(): Promise<void> {
    let doc: unknown = {};
    if (await this.there(settings)) {
      const source = await this.get(settings);
      try {
        doc = JSON.parse(source);
      } catch {
        fail(`${settings} is no JSON object; fix it first`);
      }
      checkJSONKeys(settings, source);
      if (!fits(settingsObject, doc)) fail(`${settings} is no JSON object; fix it first`);
    }
    for (const item of new Set(allowRules(doc)))
      if (typeof item === 'string' && /^(Bash|PowerShell)\((\.\/)?(scripts\/celetis|celetis)([ )])/.test(item))
        this.review(settings, `permissions.allow: ${item}`);
    if (holdsEntry(doc, 'enabledPlugins', 'celetis@celetis')) this.review(settings, 'enabledPlugins.celetis@celetis');
    if (holdsEntry(doc, 'extraKnownMarketplaces', 'celetis')) this.review(settings, 'extraKnownMarketplaces.celetis');
  }
  async plan(opts: Options, scratch: string): Promise<void> {
    if (opts.baseline) {
      try {
        if (!(await stat(opts.baseline)).isFile()) fail(`cannot read ${opts.baseline}`, exits.usage);
        await access(opts.baseline, fsConstants.R_OK);
      } catch {
        fail(`cannot read ${opts.baseline}`, exits.usage);
      }
    }
    this.previous = await this.readRecord();
    for (const path of [...this.previous.files, ...Object.keys(this.previous.entries)]) this.affected.add(path);
    const opencode = opts.hosts.includes('opencode') || !!this.previous.entries[opencodeConfig];
    if (opencode) this.affected.add(opencodeConfig);
    const dirty = await this.changedPaths();
    if (dirty.length) fail(`commit or drop the uncommitted changes of these files first: ${dirty.join(' ')}`);
    const baseline = opts.baseline ? await readFile(opts.baseline, 'utf8') : '';
    this.domains = null;
    if (opts.domainsFile && !this.diagnostic) {
      const text = await readFile(opts.domainsFile, 'utf8').catch(() =>
        fail(`cannot read ${opts.domainsFile}`, exits.usage),
      );
      try {
        this.domains = parseDomainsText(text);
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        fail(`--domains-file ${opts.domainsFile}: ${error.message}`, exits.usage);
      }
    }
    const touched = [configFile, lockFile, '.gitignore', '.gitattributes'];
    if (this.folder) touched.push(topPath(this.folder));
    if (opts.hosts.includes('codex')) touched.push(codexRules);
    if (opts.hosts.includes('claude') || (await this.there(settings))) touched.push(settings);
    if (opencode) touched.push(opencodeConfig);
    if (opts.hosts.includes('opencode')) touched.push(opencodePlugin);
    for (const path of touched) await this.checkDestination(path);
    const instructions = await instructionFiles(this.cwd, opts.hosts.includes('claude'));
    const agentsPath = instructions.destination;
    const claudeFiles =
      this.folder && !(await this.there('CLAUDE.md')) ? [...instructions.imports, 'CLAUDE.md'] : instructions.imports;
    touched.push(agentsPath);
    if (opts.hosts.includes('claude')) touched.push(...claudeFiles);
    this.affected.add(agentsPath);
    for (const path of new Set([...touched, ...this.affected])) {
      if (path === 'AGENTS.md' && agentsPath !== path) continue;
      if (!touched.includes(path) && !(this.previous.files.includes(path) || this.previous.entries[path])) continue;
      await this.checkDestination(path);
      const problem = await trackingProblem(this.cwd, path);
      if (problem) {
        if (problem.stderr !== undefined) process.stderr.write(problem.stderr);
        fail(problem.message);
      }
    }
    await this.retireLines(agentsPath, opts.hosts);
    const source = Buffer.from(await this.get(agentsPath), 'latin1');
    const agents = Buffer.from(managedInstructions(agentsPath, source.toString('latin1')), 'latin1');
    this.put(agentsPath, agents);
    this.own(agentsPath, { start: '<!-- CELETIS:START -->', end: '<!-- CELETIS:END -->' });
    if (opts.hosts.includes('claude') || (await this.there(settings)))
      await this.planSettings(opts.hosts.includes('claude'));
    if (opencode) await this.planOpenCode(opts.hosts.includes('opencode'));
    await this.planConfig(opts, scratch);
    if (opts.hosts.includes('codex')) {
      const path = codexRules;
      const contents = codexRestriction;
      if (!(await this.there(path)) || this.previous.files.includes(path)) {
        this.put(path, contents);
        this.owned.files.push(path);
      } else if ((await this.get(path)) === contents) this.owned.files.push(path);
      else
        this.warn(
          `${path} differs from the required form; setup preserves it; the owner must review the direct-merge restriction and obsolete allows; follow https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md#review-old-wiring (plugins/celetis/docs/setup.md, "Review old wiring")`,
        );
    }
    if (opts.hosts.includes('opencode')) {
      const contents = await opencodePluginText();
      const current = (await this.there(opencodePlugin)) ? await this.get(opencodePlugin) : null;
      if (current?.replaceAll('\r\n', '\n') === contents) this.owned.files.push(opencodePlugin);
      else if (current === null || this.previous.files.includes(opencodePlugin)) {
        this.put(opencodePlugin, contents);
        this.owned.files.push(opencodePlugin);
      } else
        this.warn(
          `${opencodePlugin} differs from the required form; setup preserves it; the owner must review it (plugins/celetis/docs/setup.md, "OpenCode skills: ${opencodePlugin}")`,
        );
    }
    if (
      !opts.hosts.includes('codex') &&
      !this.previous.files.includes('.codex/rules/celetis.rules') &&
      (await this.there('.codex/rules/celetis.rules'))
    )
      this.review('.codex/rules/celetis.rules', 'integration for the unselected Codex host');
    const ignored = ignoreLines(this.folder);
    await this.ownLines('.gitignore', [...ignored.project]);
    if (this.folder) await this.ownLines(topPath(this.folder), [...ignored.top]);
    await this.ownLines('.gitignore', opts.ignores, false);
    await this.ownLines('.gitattributes', attributes);
    if (baseline) {
      const heading = baseline.split('\n')[0] ?? '';
      if (hasLine(agents.toString(), heading)) this.warn(`AGENTS.md: ${heading} is there; setup leaves it`);
      else {
        let addition = agents.at(-1) === 10 ? '' : '\n';
        if (lines(agents.toString() + addition).at(-1)) addition += '\n';
        addition += baseline;
        if (!baseline.endsWith('\n')) addition += '\n';
        this.put(agentsPath, Buffer.concat([agents, Buffer.from(addition)]));
      }
    }
    if (opts.hosts.includes('claude')) {
      for (const path of instructions.links)
        this.warn(
          `${path} is an unrelated symbolic link; setup preserves it; loading AGENTS.md requires owner review of that instruction file`,
        );
      for (const path of claudeFiles) {
        const required = claudeImport(path);
        const wrong = lines(await this.get(path)).filter(
          (line) => /^@(?:\.\.?\/)*AGENTS\.md$/.test(normal(line)) && normal(line) !== required,
        );
        if (wrong.length) {
          for (const line of wrong)
            this.warn(
              `${path}: ${line}; the owner must review this import and the required ${required}; setup preserves the file`,
            );
        } else await this.ownLines(path, [required]);
      }
    }
    for (const path of this.previous.files)
      if (!this.owned.files.includes(path) && (await this.there(path))) this.files.set(path, { kind: 'delete' });
    await this.reportOldWiring();
    const record: SetupRecord = {
      release: await engineRelease(resolve(import.meta.dir, '..')),
      files: [...new Set(this.owned.files)].sort(),
      entries: Object.fromEntries(Object.entries(this.owned.entries).map(([file, items]) => [file, ownedOrder(items)])),
    };
    const contents = setupLockText(this.folder ? movedEntries(record, topPath(this.folder), topIgnore) : record);
    const written = placedRecord(parseSetupLock(contents, lockFile), this.folder);
    if (!(await this.there(lockFile)) || !isDeepStrictEqual(written, this.previous)) this.put(lockFile, contents);
    if (await this.there(oldRecord)) this.files.set(oldRecord, { kind: 'delete' });
    for (const path of this.files.keys()) this.affected.add(path);
  }
  async writeTree(): Promise<void> {
    for (const path of this.files.keys()) await this.checkDestination(path);
    for (const [path, file] of this.files) {
      try {
        const absolute = join(this.cwd, path);
        await this.checkDestination(path);
        if (file.kind === 'delete') {
          if (await this.there(path)) await unlink(absolute);
          if (path === oldRecord)
            await rmdir(dirname(absolute)).catch((error: NodeJS.ErrnoException) => {
              if (!['ENOTEMPTY', 'EEXIST', 'ENOENT'].includes(error.code ?? '')) throw error;
            });
          continue;
        }
        const contents = typeof file.contents === 'string' ? Buffer.from(file.contents) : file.contents;
        if (!(await this.there(path)) || !(await this.getUnplanned(path)).equals(contents)) {
          await this.checkDestination(path);
          await mkdir(dirname(absolute), { recursive: true });
          await this.checkDestination(path);
          await writeFile(absolute, file.contents);
          if (path === configFile) this.config = await this.read(this.cwd);
        }
      } catch (error) {
        fail(
          `cannot write ${path}: ${error instanceof Error ? error.message : String(error)}; review the partial product diff before retrying`,
          error instanceof HostError ? error.code : error instanceof ConfigError ? exits.usage : exits.blocked,
        );
      }
    }
  }
  async getUnplanned(path: string): Promise<Buffer> {
    await this.checkDestination(path);
    return readFile(join(this.cwd, path));
  }
  async makeLabels(): Promise<void> {
    const { tracker } = services(await this.choice(), this.cwd);
    const names = await fromGitHub(tracker.labels(), 'cannot list the labels');
    for (const name of labels) {
      const [description, color] = labelStyles[name];
      const found = names.find((existing) => sameLabel(tracker, existing, name));
      if (found !== undefined) {
        if (found !== name) this.warn(`the label ${found} differs in case from ${name}; setup leaves it`);
      } else {
        const made = await fromGitHub(
          tracker.createLabel({ name, description, color }),
          `cannot make the label ${name}`,
        );
        if (made) this.output(`setup: made the label ${name}\n`);
      }
    }
  }
  async offerPriorityField(create: boolean): Promise<void> {
    const { tracker } = services(await this.choice(), this.cwd);
    if (tracker.priorityOptions === undefined || tracker.createPriorityField === undefined) return;
    let options: readonly string[] | null;
    try {
      options = await tracker.priorityOptions();
    } catch (error) {
      if (!(error instanceof TrackerError)) throw error;
      return this.warn(`${unreadFields}${create ? '; setup did not create the issue field Priority' : ''}`);
    }
    if (options !== null) {
      const problem = missingOptions(options);
      if (problem !== null) this.warn(`issue field Priority: ${problem}`);
      return;
    }
    if (!create) return;
    try {
      await tracker.createPriorityField();
    } catch (error) {
      if (!(error instanceof TrackerError)) throw error;
      const now = await tracker.priorityOptions().catch((again: unknown) => {
        if (!(again instanceof TrackerError)) throw again;
        return null;
      });
      if (now !== null) return this.output(`setup: the issue field Priority is there now; ${pinSteps}\n`);
      process.stderr.write(error.stderr ?? `${error.text}\n`);
      return this.warn(creationWarning((await originHost(this.cwd)) ?? 'github.com', error.refused));
    }
    this.output(`setup: made the issue field Priority\nsetup: ${pinSteps}\n`);
  }
  async stage(paths: string[]): Promise<void> {
    // git add warns on a deleted path whose folder is gone; --update stages the deletion silently.
    for (const path of paths)
      await this.git(['--literal-pathspecs', 'add', ...((await this.there(path)) ? [] : ['--update']), '--', path]);
  }
  async push(): Promise<void> {
    await this.checkTrunk();
    await this.checkStaged();
    const current = await this.readRecord();
    let previous: SetupRecord = { files: [], entries: {} };
    const lock = await runGit(['show', `HEAD:./${lockFile}`], { cwd: this.cwd });
    const old = lock.code === 0 ? null : await runGit(['show', `HEAD:./${oldRecord}`], { cwd: this.cwd });
    if (lock.code === 0) previous = placedRecord(parseSetupLock(lock.stdout, `HEAD:${lockFile}`), this.folder);
    else if (old?.code === 0) previous = parseOldRecord(old.stdout, `HEAD:${oldRecord}`);
    for (const path of [
      ...current.files,
      ...previous.files,
      ...Object.keys(current.entries),
      ...Object.keys(previous.entries),
    ])
      this.affected.add(path);
    const paths = await this.changedPaths();
    for (const path of paths) await this.checkDestination(path);
    if (!paths.length) {
      this.output('setup: no file changed; nothing to commit\n');
      if (!this.ahead) return;
    } else {
      await this.stage(paths);
      try {
        await this.live(['commit', '-q', '-m', subject]);
      } catch {
        await this.git(['--literal-pathspecs', 'reset', '-q', '--', ...paths]);
        fail('the commit failed; the files stay uncommitted', exits.blocked);
      }
    }
    await this.live(
      ['push', '-q', 'origin', `refs/heads/${this.trunk}:refs/heads/${this.trunk}`],
      `the push failed; the commit stays on the local ${this.trunk}`,
    );
  }
  async removeTestLane(): Promise<void> {
    if ((await worktrees(this.cwd)).some((tree) => tree.path === this.testLane)) {
      await removeCheckout(this.testLane, this.cwd, true);
      await this.git(['worktree', 'prune']);
    } else if (await lstat(this.testLane).catch(() => null))
      fail(`${laneFolderName}/setup-try is no worktree of git; remove it first`);
  }
  async commitWiring(): Promise<void> {
    const paths = await this.changedPaths();
    if (!paths.length) return;
    await this.stage(paths);
    try {
      const tree = await this.git(['write-tree']);
      const commit = await this.git([
        '-c',
        'user.name=celetis',
        '-c',
        'user.email=setup@celetis.invalid',
        'commit-tree',
        '--no-gpg-sign',
        '-p',
        'HEAD',
        '-m',
        subject,
        tree,
      ]);
      await this.git(['update-ref', 'HEAD', commit]);
    } catch (error) {
      if (error instanceof Error && error.message) console.error(error.message);
      fail('the commit failed in the test lane', exits.blocked);
    }
  }
  async read(checkout: string): Promise<Config> {
    try {
      return readConfig(checkout);
    } catch (error) {
      if (error instanceof ConfigError)
        throw new HostError(formatConfigError(checkout, error, await engineReader(checkout)), exits.usage);
      throw error;
    }
  }
  async lane(input: string): Promise<void> {
    const result = await runGit(['-C', input, 'rev-parse', '--show-toplevel'], { cwd: this.cwd });
    const path = result.code === 0 ? resolve(result.stdout.trimEnd()) : '';
    await this.checkMain();
    const contained = relative(laneFolder(this.top), path);
    if (
      !path ||
      !contained ||
      isAbsolute(contained) ||
      contained === '..' ||
      contained.startsWith(`..${sep}`) ||
      path === this.testLane ||
      !(await worktrees(this.cwd)).some((tree) => tree.path === path)
    )
      fail(`${input} is no lane worktree in ${laneFolderName}/ of this repository`, exits.usage);
    const config = this.operation.mainConfig;
    if (!config?.worktreeSetup) fail(`the main ${configFile} has no worktreeSetup to run`);
    await rm(await markerOf(path), { force: true });
    const code = await runSetup(join(path, this.folder), config, this.cwd).catch((error: unknown) => {
      if (!(error instanceof HostError)) throw error;
      console.error(error.message);
      return fail(`the worktree setup failed in ${path}`, error.code);
    });
    if (code !== 0) fail(`the worktree setup failed in ${path}`, exits.blocked);
  }
  async execute(input: Exclude<Command, { command: 'status' }>): Promise<ExitCode> {
    const { command } = input;
    if (this.operation.checkout.common === null) fail('need a Git checkout');
    const main = this.operation.checkout.main as string;
    if (input.command === 'check') {
      this.diagnostic = true;
      this.trunkForm = 'check';
      await this.checkMain();
      await this.readRecord();
      const { config } = await this.configOf(main, true, this.previousHosts);
      this.config = config;
      await this.check();
      process.stdout.write(`${JSON.stringify({ config, trunk: this.trunkFacts })}\n`);
      return exits.done;
    }
    if (input.command === 'push') {
      await this.push();
      return exits.done;
    }
    if (input.command === 'lane') {
      await this.lane(input.path);
      return exits.done;
    }
    if (input.command === 'remove') {
      await this.checkMain();
      await this.removeTestLane();
      return exits.done;
    }
    const opts = input.options;
    this.answers = opts.choice;
    this.trunkAnswer = opts.trunk;
    const keyless = command === 'write' ? missingKey(opts.choice, process.env) : null;
    if (keyless !== null) fail(keyless);
    this.diagnostic = command === 'try';
    const { config, conversion } = await this.configOf(main, true, opts.hosts);
    this.config = config;
    this.teamOrder = config && !(conversion && conversion.from < 5) ? config.agents.order : null;
    const common = this.operation.checkout.common as string;
    if (command === 'write') readLocalOrder(main);
    await this.check(opts.setup);
    const scratch = await mkdtemp(join(tmpdir(), 'celetis-plan.'));
    try {
      if (command === 'try') {
        await this.removeTestLane();
        await this.live(['worktree', 'add', '--detach', this.testLane, 'HEAD']);
        this.cwd = join(this.testLane, this.folder);
        this.config = (await this.configOf(this.cwd, false, opts.hosts)).config;
      }
      await this.plan(opts, scratch);
      if (command === 'write') {
        await this.makeLabels();
        await this.offerPriorityField(opts.priorityField);
      }
      if (command === 'write' && !isDeepStrictEqual(this.teamOrder, opts.hosts))
        await withLock(repositoryLayout(common).agentsLock, async () => {
          if (await removeLocalOrder(main))
            this.output(
              `setup: removed the local agent order of ${localOrderFile}; agents.order of ${configFile} applies on this machine\n`,
            );
          await this.writeTree();
        });
      else await this.writeTree();
      if (this.migrating) this.output(`setup: moved the record ${oldRecord} to ${lockFile}\n`);
      if (command === 'write') {
        const legacy = join(repositoryLayout(common).root.path, 'agents.json');
        const removed = await unlink(legacy).then(
          () => true,
          (error: NodeJS.ErrnoException) => {
            if (error.code !== 'ENOENT') throw error;
            return false;
          },
        );
        if (removed) this.output(`setup: removed ${legacy}; ${configFile} holds the agent order\n`);
        if (this.writeTrunk) this.output(`setup: trunk: ${printable(this.trunk)}\n`);
        const paths = await this.changedPaths();
        this.output(
          paths.length ? paths.map((path) => `setup: changed ${path}\n`).join('') : 'setup: no file changed\n',
        );
        if (paths.length)
          this.output(
            'setup: valid recorded ownership can refresh or remove manual edits within owned keys and dedicated files; unowned product content stays unchanged\n',
          );
        return exits.done;
      }
      await this.commitWiring();
      const config = this.config as Config;
      try {
        return passOn(await runSetup(this.cwd, config, join(this.top, this.folder)));
      } finally {
        process.stdout.write(`${config.worktreeSetup ? '\n' : ''}${this.cwd}\n`);
      }
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
}

const need: Need = { kind: 'setup', command: 'setup' };

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    const input = parseCommand(args);
    const selection = { explicit, environment: process.env.CELETIS_AGENT };
    if (input.command === 'status') {
      const status = await createOperation(await locateCheckouts(process.cwd()), selection, 'host');
      requireCan(status.host, need, 'celetis');
      return await setupStatus(status);
    }
    const checkout = await locateCheckouts(process.cwd(), 'start');
    if (checkout.others.length)
      throw new HostError(elsewhereLine(checkout.activeTop as string, checkout.others), exits.prerequisite);
    const config = input.command === 'lane' && checkout.main !== null && (await hasConfig(checkout.main));
    const operation = await createOperation(checkout, selection, config ? 'main' : 'host');
    requireCan(operation.host, need, 'celetis');
    await hostAdapter(operation.host).checkHome();
    return await new Setup(operation).execute(input);
  } catch (error) {
    if (!(error instanceof ConfigError)) markDefect(error);
    const message = error instanceof Error ? error.message : String(error);
    if (message) console.error(message);
    return error instanceof HostError ? error.code : exits.internal;
  }
}

if (import.meta.main) {
  installRecorder('setup');
  process.exitCode = await main(process.argv.slice(2));
}
