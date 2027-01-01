import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { readConfig } from '../../config/config.ts';
import { type Config, configSchema, type PlaneProject } from '../../config/core.ts';
import { type ConfigEdit, type ConfigPath, editConfig } from '../../config/edit.ts';
import { exits } from '../../contract/contract.ts';
import { domainsUpdate } from '../domains.ts';
import { configFile } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { ProjectConfig } from './config.ts';
import type { WiringFiles } from './files.ts';
import type { Options } from './options.ts';
import type { Ownership } from './ownership.ts';
import { fail } from './refusal.ts';
import type { Report } from './report.ts';
import type { TrunkCheck } from './trunk.ts';

const shown = (value: unknown) => (typeof value === 'object' ? JSON.stringify(value) : value);

export class ConfigFields {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
    private readonly project: ProjectConfig,
    private readonly trunkCheck: TrunkCheck,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
  ) {}

  domains: Readonly<Record<string, string>> | null = null;

  async planConfig(opts: Options, scratch: string): Promise<void> {
    let original: Partial<Config> & { suite?: string; plane?: PlaneProject } = {};
    const { config: found, conversion } = await this.project.configOf(this.checkout.cwd, false, opts.hosts);
    if (found) {
      this.project.config = found;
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
      this.ownership.claimed(configFile, { path: [key] }) ? choice[key] : (original[key] ?? choice[key]);
    const landing = settled('landing');
    const tracker = settled('tracker');
    if (opts.suite && landing === 'merge') wanted.push(['suite', opts.suite]);
    if (landing === 'pr' && original.suite !== undefined && !this.ownership.claimed(configFile, { path: ['suite'] }))
      fail(`${configFile}: suite is unowned and blocks landing pr; remove suite by hand first`);
    if (choice.tracker === 'plane' && tracker === 'plane') wanted.push(['plane', choice.plane]);
    if (this.trunkCheck.writeTrunk) wanted.push(['trunk', this.trunkCheck.trunk]);
    if (tracker !== 'plane' && original.plane !== undefined && !this.ownership.claimed(configFile, { path: ['plane'] }))
      fail(`${configFile}: plane is unowned and blocks tracker ${tracker}; remove plane by hand first`);
    for (const entry of this.ownership.previous.entries[configFile] ?? []) {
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
        this.ownership.claimed(configFile, { path: [key] }) ||
        isDeepStrictEqual(original[key], value)
      ) {
        this.ownership.own(configFile, { path: [key] });
        if (!isDeepStrictEqual(desired[key], value)) {
          Object.assign(desired, { [key]: value });
          if (typeof value === 'object' && original.plane !== undefined) {
            for (const child of ['url', 'workspace', 'project'] as const)
              if (original.plane[child] !== value[child]) updates.push([[key, child], value[child]]);
          } else updates.push([[key], value]);
        }
      } else this.report.warn(`${configFile}: ${key} is ${shown(original[key])}, not ${shown(value)}; setup leaves it`);
    }
    desired.agents = { ...found?.agents, order: opts.hosts };
    this.ownership.own(configFile, { path: ['agents', 'order'] });
    if (!isDeepStrictEqual(found?.agents.order, opts.hosts)) updates.push([['agents', 'order'], opts.hosts]);
    if (opts.setup) {
      if (original.worktreeSetup !== undefined) {
        if (original.worktreeSetup !== opts.setup)
          this.report.warn(`${configFile}: worktreeSetup differs from the requested setup reference; setup leaves it`);
      } else {
        desired.worktreeSetup = opts.setup;
        updates.push([['worktreeSetup'], opts.setup]);
      }
    }
    if (this.domains) {
      const found = domainsUpdate(original.domains, this.domains);
      if ('warning' in found) this.report.warn(found.warning);
      else {
        desired.domains = this.domains;
        updates.push(found.update);
      }
    }
    const source = await this.wiring.get(configFile);
    const proposed = editConfig(conversion?.text ?? source, updates);
    if (proposed !== source) {
      await writeFile(join(scratch, configFile), proposed);
      let actual: Config;
      try {
        actual = readConfig(scratch);
      } catch (error) {
        await this.project.configError(scratch, error);
        fail(`cannot update ${configFile}; repair its fields by hand first`, exits.usage);
      }
      if (!isDeepStrictEqual(actual, desired))
        fail(`cannot preserve unrelated values of ${configFile}; repair its fields by hand first`);
      this.wiring.put(configFile, proposed);
      this.project.answers = actual;
    } else this.project.answers = found;
  }
}
