import { reportLines } from './findings.ts';

export const decisionForms = [
  'Decision <record> <i>: searched <words>; <result>',
  'Decision <record> <i>: no search, because <reason>',
] as const;

const reportLine = /^Decision\s+(.+? \d+):(.*)$/;
const answered = /^(?:searched|no search, because)\s+\S/;

// Bun.markdown replaces each NUL of the input, so the marks cannot come from the record.
const marked = (kind: string, text: string) => `\0${kind}${text}\0.`;
const unmarked = (text: string) => text.replace(/\0./g, ' ');

function shownText(html: string): string {
  let shown = '';
  const read = (chunk: { text: string }) => {
    shown += chunk.text;
  };
  new HTMLRewriter().onDocument({ text: read }).transform(html);
  return shown;
}

export function decisionTexts(record: string): string[] {
  const blocks = Bun.markdown.render(record, {
    heading: (text, { level }) => marked(String(level), shownText(text)),
    paragraph: (text) => marked('p', text),
    listItem: (text) => marked('p', ` ${unmarked(text)}`),
    blockquote: unmarked,
    link: (text, { href }) => `<a href="${Bun.escapeHTML(href)}">${text}</a>`,
  });
  const items: string[] = [];
  let section = 0;
  for (const [, kind = '', content = ''] of blocks.matchAll(/\0([1-6p])([^\0]*)\0\./g)) {
    const text = content.replace(/\s+/g, ' ').trim();
    const level = Number(kind);
    if (level && (!section || level <= section)) section = /^decision( outcome)?$/i.test(text) ? level : 0;
    else if (!level && section) items.push(text);
  }
  return items;
}

export function changedItems(before: readonly string[], after: ReadonlyMap<string, string>): Map<string, number[]> {
  const old = new Set(before.flatMap(decisionTexts));
  const changed = new Map<string, number[]>();
  for (const [record, text] of after) {
    const numbers = decisionTexts(text).flatMap((item, index) => (old.has(item) ? [] : [index + 1]));
    if (numbers.length) changed.set(record, numbers);
  }
  return changed;
}

function ranges(numbers: readonly number[]): string {
  const spans: [number, number][] = [];
  for (const number of numbers) {
    const last = spans.at(-1);
    if (last && last[1] === number - 1) last[1] = number;
    else spans.push([number, number]);
  }
  return spans.map(([first, last]) => (first === last ? first : `${first}-${last}`)).join(', ');
}

export function openDecisions(changed: ReadonlyMap<string, readonly number[]>, report: string): string[] {
  const lines = reportLines(report, reportLine);
  return [...changed].flatMap(([record, numbers]) => {
    const open = numbers.filter((number) => !answered.test(lines.get(`${record} ${number}`) ?? ''));
    return open.length ? [`${record}: ${ranges(open)}`] : [];
  });
}

export function mergeParents(list: string, issued: string): string[] | null {
  const since = Math.floor(Date.parse(issued) / 1000);
  const merge = list
    .split('\n')
    .map((line) => line.trim().split(' '))
    .filter((words) => words.length > 3 && Number(words[0]) >= since)
    .at(-1);
  return merge?.slice(2) ?? null;
}
