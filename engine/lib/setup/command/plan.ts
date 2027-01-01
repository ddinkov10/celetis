import { constants as fsConstants } from 'node:fs';
import { access, readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parseDomainsText } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { engineRelease } from '../../release/release.ts';
import { encodeWiring } from '../bytes.ts';
import { movedEntries, ownedOrder, parseSetupLock, placedRecord, type SetupRecord, setupLockText } from '../record.ts';
import {
  attributes,
  claudeImport,
  codexRestriction,
  codexRules,
  configFile,
  hasLine,
  ignoreLines,
  instructionFiles,
  lines,
  lockFile,
  managedInstructions,
  normal,
  oldRecord,
  opencodeConfig,
  opencodePlugin,
  opencodePluginText,
  settings,
  topIgnore,
  topPath,
  trackingProblem,
} from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { ConfigFields } from './fields.ts';
import type { WiringFiles } from './files.ts';
import type { OwnedLines } from './lines.ts';
import type { OpenCodeConfig } from './opencode.ts';
import type { Options } from './options.ts';
import type { Ownership } from './ownership.ts';
import { fail } from './refusal.ts';
import type { Report } from './report.ts';
import type { ClaudeSettings } from './settings.ts';

export class WiringPlan {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
    private readonly lines: OwnedLines,
    private readonly claude: ClaudeSettings,
    private readonly opencode: OpenCodeConfig,
    private readonly fields: ConfigFields,
  ) {}

  async plan(opts: Options, scratch: string): Promise<void> {
    if (opts.baseline) {
      try {
        if (!(await stat(opts.baseline)).isFile()) fail(`cannot read ${opts.baseline}`, exits.usage);
        await access(opts.baseline, fsConstants.R_OK);
      } catch {
        fail(`cannot read ${opts.baseline}`, exits.usage);
      }
    }
    this.ownership.previous = await this.ownership.readRecord();
    for (const path of [...this.ownership.previous.files, ...Object.keys(this.ownership.previous.entries)])
      this.checkout.affected.add(path);
    const opencode = opts.hosts.includes('opencode') || !!this.ownership.previous.entries[opencodeConfig];
    if (opencode) this.checkout.affected.add(opencodeConfig);
    const dirty = await this.checkout.changedPaths();
    if (dirty.length) fail(`commit or drop the uncommitted changes of these files first: ${dirty.join(' ')}`);
    const baseline = opts.baseline ? await readFile(opts.baseline, 'utf8') : '';
    this.fields.domains = null;
    if (opts.domainsFile && !this.report.diagnostic) {
      const text = await readFile(opts.domainsFile, 'utf8').catch(() =>
        fail(`cannot read ${opts.domainsFile}`, exits.usage),
      );
      try {
        this.fields.domains = parseDomainsText(text);
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        fail(`--domains-file ${opts.domainsFile}: ${error.message}`, exits.usage);
      }
    }
    const touched = [configFile, lockFile, '.gitignore', '.gitattributes'];
    if (this.checkout.folder) touched.push(topPath(this.checkout.folder));
    if (opts.hosts.includes('codex')) touched.push(codexRules);
    if (opts.hosts.includes('claude') || (await this.wiring.there(settings))) touched.push(settings);
    if (opencode) touched.push(opencodeConfig);
    if (opts.hosts.includes('opencode')) touched.push(opencodePlugin);
    for (const path of touched) await this.wiring.checkDestination(path);
    const instructions = await instructionFiles(this.checkout.cwd, opts.hosts.includes('claude'));
    const agentsPath = instructions.destination;
    const claudeFiles =
      this.checkout.folder && !(await this.wiring.there('CLAUDE.md'))
        ? [...instructions.imports, 'CLAUDE.md']
        : instructions.imports;
    touched.push(agentsPath);
    if (opts.hosts.includes('claude')) touched.push(...claudeFiles);
    this.checkout.affected.add(agentsPath);
    for (const path of new Set([...touched, ...this.checkout.affected])) {
      if (path === 'AGENTS.md' && agentsPath !== path) continue;
      if (
        !touched.includes(path) &&
        !(this.ownership.previous.files.includes(path) || this.ownership.previous.entries[path])
      )
        continue;
      await this.wiring.checkDestination(path);
      const problem = await trackingProblem(this.checkout.cwd, path);
      if (problem) {
        if (problem.stderr !== undefined) process.stderr.write(problem.stderr);
        fail(problem.message);
      }
    }
    await this.lines.retireLines(agentsPath, opts.hosts);
    const agents = encodeWiring(
      agentsPath,
      this.checkout.folder,
      managedInstructions(agentsPath, await this.wiring.get(agentsPath)),
    );
    this.wiring.put(agentsPath, agents);
    this.ownership.own(agentsPath, { start: '<!-- CELETIS:START -->', end: '<!-- CELETIS:END -->' });
    if (opts.hosts.includes('claude') || (await this.wiring.there(settings)))
      await this.claude.planSettings(opts.hosts.includes('claude'));
    if (opencode) await this.opencode.planOpenCode(opts.hosts.includes('opencode'));
    await this.fields.planConfig(opts, scratch);
    if (opts.hosts.includes('codex')) {
      const path = codexRules;
      const contents = codexRestriction;
      if (!(await this.wiring.there(path)) || this.ownership.previous.files.includes(path)) {
        this.wiring.put(path, contents);
        this.ownership.owned.files.push(path);
      } else if ((await this.wiring.get(path)) === contents) this.ownership.owned.files.push(path);
      else
        this.report.warn(
          `${path} differs from the required form; setup preserves it; the owner must review the direct-merge restriction and obsolete allows; follow https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md#review-old-wiring (plugins/celetis/docs/setup.md, "Review old wiring")`,
        );
    }
    if (opts.hosts.includes('opencode')) {
      const contents = await opencodePluginText();
      const current = (await this.wiring.there(opencodePlugin)) ? await this.wiring.get(opencodePlugin) : null;
      if (current?.replaceAll('\r\n', '\n') === contents) this.ownership.owned.files.push(opencodePlugin);
      else if (current === null || this.ownership.previous.files.includes(opencodePlugin)) {
        this.wiring.put(opencodePlugin, contents);
        this.ownership.owned.files.push(opencodePlugin);
      } else
        this.report.warn(
          `${opencodePlugin} differs from the required form; setup preserves it; the owner must review it (plugins/celetis/docs/setup.md, "OpenCode skills: ${opencodePlugin}")`,
        );
    }
    if (
      !opts.hosts.includes('codex') &&
      !this.ownership.previous.files.includes('.codex/rules/celetis.rules') &&
      (await this.wiring.there('.codex/rules/celetis.rules'))
    )
      this.report.review('.codex/rules/celetis.rules', 'integration for the unselected Codex host');
    const ignored = ignoreLines(this.checkout.folder);
    await this.lines.ownLines('.gitignore', [...ignored.project]);
    if (this.checkout.folder) await this.lines.ownLines(topPath(this.checkout.folder), [...ignored.top]);
    await this.lines.ownLines('.gitignore', opts.ignores, false);
    await this.lines.ownLines('.gitattributes', attributes);
    if (baseline) {
      const heading = baseline.split('\n')[0] ?? '';
      if (hasLine(agents.toString(), heading)) this.report.warn(`AGENTS.md: ${heading} is there; setup leaves it`);
      else {
        let addition = agents.at(-1) === 10 ? '' : '\n';
        if (lines(agents.toString() + addition).at(-1)) addition += '\n';
        addition += baseline;
        if (!baseline.endsWith('\n')) addition += '\n';
        this.wiring.put(agentsPath, Buffer.concat([agents, Buffer.from(addition)]));
      }
    }
    if (opts.hosts.includes('claude')) {
      for (const path of instructions.links)
        this.report.warn(
          `${path} is an unrelated symbolic link; setup preserves it; loading AGENTS.md requires owner review of that instruction file`,
        );
      for (const path of claudeFiles) {
        const required = claudeImport(path);
        const wrong = lines(await this.wiring.get(path)).filter(
          (line) => /^@(?:\.\.?\/)*AGENTS\.md$/.test(normal(line)) && normal(line) !== required,
        );
        if (wrong.length) {
          for (const line of wrong)
            this.report.warn(
              `${path}: ${line}; the owner must review this import and the required ${required}; setup preserves the file`,
            );
        } else await this.lines.ownLines(path, [required]);
      }
    }
    for (const path of this.ownership.previous.files)
      if (!this.ownership.owned.files.includes(path) && (await this.wiring.there(path)))
        this.wiring.files.set(path, { kind: 'delete' });
    await this.claude.reportOldWiring();
    const record: SetupRecord = {
      release: await engineRelease(resolve(import.meta.dir, '../../../..')),
      files: [...new Set(this.ownership.owned.files)].sort(),
      entries: Object.fromEntries(
        Object.entries(this.ownership.owned.entries).map(([file, items]) => [file, ownedOrder(items)]),
      ),
    };
    const contents = setupLockText(
      this.checkout.folder ? movedEntries(record, topPath(this.checkout.folder), topIgnore) : record,
    );
    const written = placedRecord(parseSetupLock(contents, lockFile), this.checkout.folder);
    if (!(await this.wiring.there(lockFile)) || !isDeepStrictEqual(written, this.ownership.previous))
      this.wiring.put(lockFile, contents);
    if (await this.wiring.there(oldRecord)) this.wiring.files.set(oldRecord, { kind: 'delete' });
    for (const path of this.wiring.files.keys()) this.checkout.affected.add(path);
  }
}
