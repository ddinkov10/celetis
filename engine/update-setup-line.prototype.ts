// PROTOTYPE (#551), throwaway: what celetis update prints when setup has suggestions.
// Run: bun engine/update-setup-line.prototype.ts [<key>]
import { styleText } from 'node:util';
import type { Part } from './lib/update/offer.ts';
import { needLine } from './lib/update/project.ts';
import { type Paint, updated, upToDate } from './lib/update/output.ts';

const plain = Boolean(process.env.NO_COLOR) || process.env.TERM === 'dumb' || !process.stdout.isTTY;
const paint: Paint = (style, text) => (plain ? text : styleText(style, text, { validateStream: false }));
const main = '/Users/ana/shop';
const engine = (from: string): Part => ({
  part: 'claude',
  home: '/h',
  root: '/r',
  source: 'https://github.com/ddinkov10/celetis',
  ref: `refs/tags/${from}`,
  to: 'refs/tags/v4.3.0',
  installed: (from === 'v4.3.0' ? 'b' : 'a').repeat(40),
  target: 'b'.repeat(40),
});
const found = [
  '.celetis.yaml: no field domains; setup proposes the product areas of the project',
  '.gitignore: no line .celetis/scratch/; setup adds it',
];
const report = [
  `setup: checkout ${main}`,
  'setup: host claude',
  'setup: the required wiring is complete',
  ...found.map((line) => `setup: suggestion: ${line}`),
  `Run /celetis:setup in the main checkout: ${main}`,
];
const lead = `update: a setup run is suggested for this project: open a fresh session in ${main} and run /celetis:setup`;
const today = needLine(main, 0);

const variants = [
  { name: 'Today', axis: 'exit 0 prints nothing', lines: today === null ? [] : [today] },
  { name: 'Quiet', axis: 'density low: one line', lines: [lead] },
  { name: 'Named', axis: 'density medium: one line, then each suggestion', lines: [lead, ...found.map((line) => `  • ${line}`)] },
  { name: 'Report', axis: 'density high: one line, then the whole report', lines: [lead, ...report] },
];
const picked = process.argv[2] === undefined ? variants : variants.filter((_, key) => String(key) === process.argv[2]);
for (const variant of picked) {
  console.log(`${variants.indexOf(variant)} · ${variant.name}: ${variant.axis}\n`);
  console.log(updated([engine('v4.2.0')], [], paint));
  for (const line of variant.lines) console.log(line);
  console.log('');
  console.log(upToDate([engine('v4.3.0')], paint));
  for (const line of variant.lines) console.log(line);
  console.log('');
}
