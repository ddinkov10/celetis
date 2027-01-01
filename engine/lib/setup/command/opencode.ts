import { fits } from '../../state/schemas.ts';
import {
  claimedSuperpowers,
  isOpencodePolicy,
  opencodeConfig,
  opencodeJsonc,
  opencodeList,
  opencodePolicy,
  settingsObject,
  superpowersItems,
  superpowersPackage,
  superpowersPin,
} from '../wiring.ts';
import type { WiringFiles } from './files.ts';
import type { Ownership } from './ownership.ts';
import { checkJSONKeys, fail } from './refusal.ts';
import type { Report } from './report.ts';

export class OpenCodeConfig {
  constructor(
    private readonly report: Report,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
  ) {}

  async planOpenCode(selected: boolean): Promise<void> {
    if (selected && (await this.wiring.there(opencodeJsonc)))
      fail(
        `${opencodeJsonc}: setup does not edit JSONC; move its content into ${opencodeConfig} or remove it by hand first`,
      );
    const previous = this.ownership.previous.entries[opencodeConfig] ?? [];
    const present = await this.wiring.there(opencodeConfig);
    if (!selected && (!previous.length || !present)) return;
    const source = await this.wiring.get(opencodeConfig);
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
    const policyClaimed = this.ownership.claimed(opencodeConfig, { path: ['policies'], item: opencodePolicy });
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
        this.wiring.files.set(opencodeConfig, { kind: 'delete' });
        return;
      }
    } else {
      if (!policies.some(isOpencodePolicy)) {
        doc.policies = [...policies, opencodePolicy];
        changed = true;
      }
      this.ownership.own(opencodeConfig, { path: ['policies'], item: opencodePolicy });
      const items = superpowersItems(plugins, claims);
      if (items.kind === 'ambiguous') return ambiguous();
      if (items.kind !== 'unclaimed') this.ownership.own(opencodeConfig, { path: ['plugins'], item: superpowersPin });
      if (items.kind === 'none') {
        doc.plugins = [...plugins, superpowersPin];
        changed = true;
      } else if (items.kind === 'claimed') {
        plugins[items.index] = superpowersPin;
        changed = true;
      } else
        for (const { index, repeat } of items.extra)
          this.report.warn(
            `${opencodeConfig}: plugins: ${JSON.stringify(plugins[index])} ${repeat ? 'repeats the current form' : `differs from the current form ${superpowersPin}`}; setup leaves it`,
          );
    }
    if (changed) await this.wiring.putJSON(opencodeConfig, doc, []);
  }
}
