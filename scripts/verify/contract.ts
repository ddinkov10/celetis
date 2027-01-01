import {
  classOf,
  commands,
  type DeclaredClass,
  type Entry,
  type Form,
  formText,
  labels,
  launcherForms,
} from '../../engine/lib/contract/contract.ts';
import { lanes } from '../../engine/lib/workflow/workflow.ts';
import { blocks, gap, spanClose, spanOpen, tree } from './markdown.ts';
import { agentText } from './roles.ts';

const otherPrograms: ReadonlySet<string> = new Set([
  'bun',
  'git',
  'gh',
  'claude',
  'codex',
  'hc',
  'herdr-app',
  'impeccable',
]);

type Mention = { entry: Entry; form: string };
type Outcome =
  | { kind: 'bound'; entries: readonly string[] }
  | { kind: 'undeclared'; entries: readonly string[] }
  | { kind: 'skip'; program: string }
  | { kind: 'unbound' };
export type Binding = Readonly<{ file: string; line: number; reference: string; code: string; outcome: Outcome }>;

const words = (span: string) => span.replaceAll(/[[\]]/g, '').match(/(?:<[^>]*>|'[^']*'|"[^"]*"|\S)+/g) ?? [];
const placeholder = (word: string) => (word.startsWith('<') && word.includes('>')) || /^[A-Z][A-Z0-9_]*$/.test(word);
const slot = (word: string) => /^[<'[]/.test(word) || /^[A-Z][A-Z0-9_]*$/.test(word);
const fits = (word: string, formWord: string) =>
  slot(formWord) || placeholder(word) || word === formWord || formWord.split('|').includes(word);
const program = (span: string) => {
  const all = words(span);
  const first = all.findIndex((word) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(word));
  return first < 0 ? [] : all.slice(first);
};

function formMatch(text: readonly string[], { words: formWords, flags, rest }: Form): boolean {
  let at = 0;
  for (let index = 0; index < text.length; index++) {
    const word = text[index] as string;
    if (word === '--') return rest !== undefined && index + 1 < text.length && formWords.slice(at).every(slot);
    if (word.startsWith('--') && formWords[at] !== word) {
      const [name, value] = word.split('=');
      const flag = flags.find((each) => each.name === name);
      if (!flag) return false;
      if (flag.value && value === undefined) index++;
      continue;
    }
    const formWord = formWords[at];
    if (formWord === undefined || !fits(word, formWord)) return false;
    at++;
  }
  return formWords.slice(at).every(slot);
}

type Read = { mentions: Mention[]; error?: string };

function read(span: string, line: boolean): Read {
  const all = program(span);
  if (all[0] !== 'celetis') {
    const entries = commands.filter(({ command }) => command === all[0]);
    if (line || all.length < 2 || !entries.length) return { mentions: [] };
    return {
      mentions: entries.flatMap((entry) =>
        entry.forms.filter((each) => formMatch(all, each)).map((each) => ({ entry, form: formText(each) })),
      ),
    };
  }
  const rest = all[1] === '--agent' ? all.slice(3) : all.slice(1);
  const [name] = rest;
  if (name !== undefined && placeholder(name))
    return { mentions: commands.map((entry) => ({ entry, form: rest.join(' ') })) };
  if (launcherForms.some((each) => formMatch(rest, each))) return { mentions: [] };
  const entries = commands.filter(({ command }) => command === name);
  if (!entries.length) return { mentions: [], error: `\`${span}\` names no command` };
  const mentions = entries.flatMap((entry) =>
    entry.forms.filter((each) => formMatch(rest, each)).map((each) => ({ entry, form: formText(each) })),
  );
  if (mentions.length) return { mentions };
  const declared = entries.flatMap(({ forms }) => forms.map(formText)).join(' | ');
  return { mentions, error: `\`${span}\` matches no form of ${name}: ${declared}` };
}

const labelNames: ReadonlySet<string> = new Set(labels);
const labelEffect = /\b(?:adds|added|removes|removed|keeps|kept|retains|retained|restores|restored|clears|cleared)\b/gi;
const spanMark = new RegExp(`${spanOpen}(\\d+)${spanClose}`, 'gu');
const prefixes = [...new Set(Object.values(lanes).map(({ prefix }) => prefix))].join('|');
const branchForm = new RegExp(`(?<![\\w-])(?:${prefixes})(?:\\|(?:${prefixes}))*\\/(?:<|\\d)`, 'g');

const exitReference =
  /\b(?:[Ee]xits?\s+with|(?:[Ee]xits?|[Ss]tatus)(?:\s+(?:status|codes?))?)\s+(?:128\+n|\d+)(?![\d+])(?:(?:\s*\([^)]*\))?(?:\s*,\s*(?:or\s+|and\s+)?|\s+(?:or|and)\s+)(?:128\+n|\d+)(?![\d+]))*/g;

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Range = { index: number; end: number };
const destination = '\\]\\([^)]*\\)';
function locate(source: string, from: number, text: string): Range[] {
  const parts = text.split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  const word = (part: string) => [...part].map(literal).join(`(?:[*_\`]|${destination})*`);
  const pattern = new RegExp(parts.map(word).join(`(?:[\\s*_>|\`[\\]]|${destination})+`), 'g');
  pattern.lastIndex = from;
  const match = pattern.exec(source);
  return match ? [{ index: match.index, end: match.index + match[0].length }] : [];
}
const lineAt = (source: string, index: number) => source.slice(0, index).split('\n').length;
const declares = (code: string) => {
  const name: DeclaredClass | null = code === '128+n' ? 'signal' : classOf(Number(code));
  return ({ entry }: Mention) => name !== null && entry.exits.includes(name);
};
const formsOf = (list: readonly Mention[]) => [...new Set(list.map(({ form }) => form))];

const restated = 'name the act and the outcome that the agent acts on';

function scan(files: ReadonlyMap<string, string>): { bindings: Binding[]; errors: string[] } {
  const found: Binding[] = [];
  const errors: string[] = [];
  for (const [file, source] of agentText(files)) {
    let cursor = 0;
    for (const { own: text, lead } of blocks(tree(source))) {
      const segments = text.prose.split(gap).filter((each) => each.trim());
      const head = segments[0]?.trim().split(/\s+/).slice(0, 3).join(' ') ?? '';
      const anchors = [head, text.spans[0] ?? '', text.lines.find((l) => l.trim()) ?? ''];
      const located = anchors.flatMap((anchor) => locate(source, cursor, anchor));
      const start = located.length ? Math.min(...located.map(({ index }) => index)) : cursor;
      let end = Math.max(start + 1, ...located.map((range) => range.end));
      const at = (part: string, from = start) => {
        const [range] = locate(source, from, part);
        if (!range) return from;
        end = Math.max(end, range.end);
        return range.index;
      };
      at(segments.at(-1)?.trim().split(/\s+/).slice(-3).join(' ') ?? '');
      const mentions: Mention[] = [];
      const reads = [
        ...text.spans.map((span) => [span, read(span, false)] as const),
        ...text.lines.map((each) => [each, read(each, true)] as const),
      ];
      for (const [span, { mentions: named, error }] of reads) {
        mentions.push(...named);
        if (error) errors.push(`verify: contract: ${file}:${lineAt(source, at(span))}: ${error}`);
      }
      for (const span of lead?.spans ?? []) mentions.push(...read(span, false).mentions);
      for (const each of lead?.lines ?? []) mentions.push(...read(each, true).mentions);
      const programs = [...text.spans, ...(lead?.spans ?? [])].flatMap((span) => {
        const name = program(span)[0]?.split('/').at(-1);
        return name && otherPrograms.has(name) ? [name] : [];
      });
      let from = start;
      for (const [match] of text.prose.matchAll(exitReference)) {
        const reference = match.replaceAll(/\s+/g, ' ');
        from = at(reference, from);
        const line = lineAt(source, from);
        from++;
        for (const [code] of reference.replaceAll(/\([^)]*\)/g, '').matchAll(/128\+n|\d+/g)) {
          const outcome: Outcome = mentions.length
            ? mentions.some(declares(code))
              ? { kind: 'bound', entries: formsOf(mentions.filter(declares(code))) }
              : { kind: 'undeclared', entries: formsOf(mentions) }
            : programs[0]
              ? { kind: 'skip', program: programs[0] }
              : { kind: 'unbound' };
          found.push({ file, line, reference, code, outcome });
          if (outcome.kind === 'undeclared')
            errors.push(
              `verify: contract: ${file}:${line}: "${reference}": ${code} is not declared by ${outcome.entries.join(' | ')}`,
            );
          if (outcome.kind === 'unbound')
            errors.push(`verify: contract: ${file}:${line}: "${reference}": name the command of this exit`);
        }
      }
      from = start;
      for (const sentence of text.flow.split(new RegExp(`${gap}|[.!?](?=\\s)`, 'u'))) {
        for (const effect of sentence.matchAll(labelEffect)) {
          const tail = sentence.slice((effect.index ?? 0) + effect[0].length);
          const [hit] = [...tail.matchAll(spanMark)].flatMap((mark) => {
            const name = text.spans[Number(mark[1])];
            return name !== undefined && labelNames.has(name) ? [{ mark, name }] : [];
          });
          if (!hit) continue;
          const { mark, name } = hit;
          const middle = tail.slice(0, mark.index).replaceAll(spanMark, (_, index) => text.spans[Number(index)] ?? '');
          from = at(`${effect[0]} ${middle} ${name}`, from);
          errors.push(`verify: restated policy: ${file}:${lineAt(source, from)}: ${restated}`);
          from++;
          break;
        }
      }
      const branches = [...text.spans, ...segments].flatMap((part) => part.match(branchForm) ?? []);
      for (const form of branches) {
        from = at(form, from);
        errors.push(`verify: restated policy: ${file}:${lineAt(source, from)}: ${restated}`);
        from++;
      }
      cursor = end;
    }
  }
  return { bindings: found, errors };
}

export const bindings = (files: ReadonlyMap<string, string>): readonly Binding[] => scan(files).bindings;

export const checkContract = (files: ReadonlyMap<string, string>): string[] => scan(files).errors;
