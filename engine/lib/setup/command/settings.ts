import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { checkClaudePolicy } from '../../plugin/policy.ts';
import { fits } from '../../state/schemas.ts';
import { allowRules, badAllow, holdsEntry, ruleList, settings, settingsForm, settingsObject } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { WiringFiles } from './files.ts';
import type { Ownership } from './ownership.ts';
import { checkJSONKeys, fail } from './refusal.ts';
import type { Report } from './report.ts';

export class ClaudeSettings {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
  ) {}

  async planSettings(selected: boolean): Promise<void> {
    const source = await this.wiring.get(settings);
    let doc: unknown = {};
    if (await this.wiring.there(settings)) {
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
    for (const entry of this.ownership.previous.entries[settings] ?? []) {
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
        this.ownership.own(settings, { path: form.path, item: form.item });
      } else if (!present) {
        group[key] = form.value;
        this.ownership.own(settings, { path: form.path });
        changed = true;
      } else if (this.ownership.claimed(settings, { path: form.path })) {
        if (!isDeepStrictEqual(value, form.value)) {
          group[key] = form.value;
          changed = true;
        }
        this.ownership.own(settings, { path: form.path });
      } else if (isDeepStrictEqual(value, form.value)) this.ownership.own(settings, { path: form.path });
      else this.report.warn(`${settings}: ${form.path.join('.')} differs from the current form; setup leaves it`);
    }
    if (!selected)
      for (const form of settingsForm()) {
        const group = doc[form.path[0] as string];
        const value = fits(settingsObject, group) ? group[form.path[1] as string] : undefined;
        if (form.item === undefined ? value !== undefined : fits(ruleList, value) && value.includes(form.item))
          this.report.review(
            settings,
            `${form.path.join('.')}${form.item === undefined ? '' : `: ${form.item}`}; integration for the unselected Claude host`,
          );
      }
    try {
      checkClaudePolicy([{ path: join(this.checkout.cwd, settings), value: doc }]);
    } catch (error) {
      this.report.warn((error as Error).message);
    }
    if (!changed) return;
    const replaced = settingsForm()
      .filter((form) => form.item === undefined)
      .map((form) => form.path);
    await this.wiring.putJSON(settings, doc, replaced);
  }
  async reportOldWiring(): Promise<void> {
    let doc: unknown = {};
    if (await this.wiring.there(settings)) {
      const source = await this.wiring.get(settings);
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
        this.report.review(settings, `permissions.allow: ${item}`);
    if (holdsEntry(doc, 'enabledPlugins', 'celetis@celetis'))
      this.report.review(settings, 'enabledPlugins.celetis@celetis');
    if (holdsEntry(doc, 'extraKnownMarketplaces', 'celetis'))
      this.report.review(settings, 'extraKnownMarketplaces.celetis');
  }
}
