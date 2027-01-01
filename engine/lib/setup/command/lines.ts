import { dirname, relative, sep } from 'node:path';
import type { Host } from '../../config/core.ts';
import { decodeWiring } from '../bytes.ts';
import { attributes, hasLine, ignoreLines, managedInstructions, normal, topPath } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { WiringFiles } from './files.ts';
import type { Ownership } from './ownership.ts';
import { fail } from './refusal.ts';

const appendLine = (text: string, line: string) =>
  hasLine(text, line) ? text : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;

export class OwnedLines {
  constructor(
    private readonly checkout: Checkout,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
  ) {}

  async ownLines(path: string, values: string[], owned = true): Promise<void> {
    let text = await this.wiring.get(path);
    for (const value of values) {
      if (owned) this.ownership.own(path, value);
      text = appendLine(text, decodeWiring(path, this.checkout.folder, Buffer.from(value)));
    }
    this.wiring.put(path, text);
  }
  async retireLines(agentsPath: string, hosts: readonly Host[]): Promise<void> {
    for (const [recordedPath, entries] of Object.entries(this.ownership.previous.entries)) {
      const path = recordedPath === 'AGENTS.md' ? agentsPath : recordedPath;
      const retiring = entries
        .filter((entry): entry is string => typeof entry === 'string')
        .filter((entry) => {
          if (path === '.gitignore') return !ignoreLines(this.checkout.folder).project.includes(entry);
          if (this.checkout.folder && path === topPath(this.checkout.folder))
            return !ignoreLines(this.checkout.folder).top.includes(entry);
          if (path === '.gitattributes') return !attributes.includes(entry);
          if (recordedPath === 'CLAUDE.md' || recordedPath === '.claude/CLAUDE.md')
            return (
              !hosts.includes('claude') || entry !== `@${relative(dirname(path), 'AGENTS.md').split(sep).join('/')}`
            );
          return true;
        });
      const marker = entries.some((entry) => typeof entry !== 'string' && 'start' in entry);
      if ((!retiring.length && (!marker || path === agentsPath)) || !(await this.wiring.there(path))) continue;
      let source = await this.wiring.get(path);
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
      this.wiring.put(path, source);
    }
  }
}
