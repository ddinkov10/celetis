import { posix } from 'node:path';
import { type Item, mark, nest, tokens } from './tokens.ts';

type ProcessReader = {
  name: string;
  line: number;
  bound: boolean;
  returns: Item[];
  body: Item[];
};
type ModuleFacts = {
  aliases: Map<string, string[]>;
  imports: Map<string, { path: string; name: string }>;
  functions: ProcessReader[];
  owner: Map<Item, ProcessReader>;
};

const endLiterals = ['gone', 'ended'];
const liveLiterals = ['runs', 'live'];
const hcReads: ReadonlySet<string> = new Set(['get', 'ls', 'wait']);

const strings = (items: readonly Item[]): string[] =>
  items.flatMap((item) => (item.items ? strings(item.items) : item.kind === 'string' ? [item.text] : []));

const angle = (items: readonly Item[], at: number) =>
  mark(items[at]) === '<' ? 1 : mark(items[at]) === '>' && mark(items[at - 1]) !== '=' ? -1 : 0;

const isArrow = (items: readonly Item[], at: number) => mark(items[at]) === '=' && mark(items[at + 1]) === '>';

function typeEnd(items: readonly Item[], from: number, arrow: boolean): number {
  for (let at = from, depth = 0; at < items.length; at++) {
    depth += angle(items, at);
    if (depth) continue;
    const here = mark(items[at]);
    if (here === '{' && ![':', '|', '&'].includes(mark(items[at - 1]))) return arrow ? -1 : at;
    if (here === ';' || here === ',') return -1;
    if (arrow && isArrow(items, at)) return at;
  }
  return -1;
}

function typeArgumentsEnd(items: readonly Item[], open: number): number {
  for (let at = open, depth = 0; at < items.length && mark(items[at]) !== ';'; at++) {
    if (mark(items[at]) === '=' && !isArrow(items, at)) break;
    depth += angle(items, at);
    if (!depth) return mark(items[at + 1]) === '(' ? at : open;
  }
  return open;
}

function arrowName(items: readonly Item[], paren: number): { name: string; bound: boolean } {
  let at = paren - 1;
  if (mark(items[at]) === '>')
    for (let depth = 0; at >= 0; at--) {
      depth -= angle(items, at);
      if (!depth) {
        at--;
        break;
      }
    }
  if (items[at]?.text === 'async') at--;
  const sign = mark(items[at]);
  if (sign === ':' && items[at - 1]?.kind === 'word') return { name: items[at - 1]?.text ?? '', bound: false };
  if (sign === '=')
    for (let back = at - 1; back >= 0 && mark(items[back]) !== ';'; back--)
      if (['const', 'let', 'var'].includes(items[back]?.text ?? ''))
        return { name: items[back + 1]?.text ?? '', bound: true };
  return { name: 'an arrow function', bound: false };
}

function moduleFacts(file: string, source: string): ModuleFacts {
  const facts: ModuleFacts = { aliases: new Map(), imports: new Map(), functions: [], owner: new Map() };
  const add = (items: readonly Item[], from: number, to: number, fn: ProcessReader) => {
    facts.functions.push(fn);
    for (const item of items.slice(from, to)) facts.owner.set(item, fn);
  };
  const walk = (items: readonly Item[]) => {
    for (const [at, item] of items.entries()) {
      const next = items[at + 1];
      if (item.text === 'type' && item.kind === 'word' && next?.kind === 'word') {
        let end = at + 2;
        while (end < items.length && mark(items[end]) !== ';') end++;
        const value = items.slice(at + 2, end);
        if (value.some((part) => mark(part) === '=')) facts.aliases.set(next.text, strings(value));
      } else if (item.text === 'import' && item.kind === 'word') {
        const clause = next?.text === 'type' ? at + 2 : at + 1;
        const start = mark(items[clause + 1]) === ',' ? clause + 2 : clause;
        const [names, from, specifier] = [items[start], items[start + 1], items[start + 2]];
        if (names?.text === '{' && from?.text === 'from' && specifier?.text.startsWith('.')) {
          const path = posix.join(posix.dirname(file), specifier.text);
          let words: string[] = [];
          for (const part of [...(names.items ?? []), undefined]) {
            if (part?.kind === 'word') words.push(part.text);
            else {
              if (words[0] === 'type' && words.length > 1) words.shift();
              const [name, , local = name] = words;
              if (name && local) facts.imports.set(local, { path, name });
              words = [];
            }
          }
        }
      } else if (item.text === 'function' && item.kind === 'word') {
        const nameAt = mark(next) === '*' ? at + 2 : at + 1;
        const name = items[nameAt];
        let paren = nameAt + 1;
        for (let depth = 0; paren < items.length && (depth || mark(items[paren]) !== '('); paren++)
          depth += angle(items, paren);
        if (name?.kind !== 'word' || mark(items[paren + 1]) !== ':') continue;
        const end = typeEnd(items, paren + 2, false);
        if (end >= 0)
          add(items, at, end + 1, {
            name: name.text,
            line: name.line,
            bound: true,
            returns: items.slice(paren + 2, end),
            body: items[end]?.items ?? [],
          });
      } else if (mark(item) === '(' && mark(next) === ':') {
        const end = typeEnd(items, at + 2, true);
        if (end < 0) continue;
        const block = items[end + 2]?.text === '{';
        let stop = end + 3;
        while (!block && stop < items.length && !';,'.includes(mark(items[stop]) || ' '))
          stop = mark(items[stop]) === '<' ? typeArgumentsEnd(items, stop) + 1 : stop + 1;
        add(items, at, stop, {
          ...arrowName(items, at),
          line: item.line,
          returns: items.slice(at + 2, end),
          body: block ? (items[end + 2]?.items ?? []) : items.slice(end + 2, stop),
        });
      }
    }
    for (const item of items) if (item.items) walk(item.items);
  };
  walk(nest(tokens(source)));
  return facts;
}

function isRawRead(args: readonly Item[]): boolean {
  const at = args.findIndex((arg) => arg.kind !== 'word' && !',.?'.includes(mark(arg) || ' '));
  const [program, comma, list] = at < 0 ? [] : args.slice(at);
  if (program?.kind !== 'string' || (comma && mark(comma) !== ',')) return false;
  const first = list?.text === '[' ? list.items?.[0] : undefined;
  return (program.text === 'ps' && !!list) || (program.text === 'hc' && hcReads.has(first?.text ?? ''));
}

function readsOfBody(fn: ProcessReader, owner: ReadonlyMap<Item, ProcessReader>) {
  const calls: string[] = [];
  let raw = false;
  let named = false;
  const visit = (all: readonly Item[]) => {
    const items = all.filter((item) => (owner.get(item) ?? fn) === fn);
    for (const [at, item] of items.entries()) {
      if (item.kind === 'string' && [...endLiterals, 'unknown'].includes(item.text)) named = true;
      const before = items[at - 1];
      if (mark(item) === '(' && before && (before.kind === 'word' || '>)]'.includes(mark(before) || ' '))) {
        raw ||= isRawRead(item.items ?? []);
        const member = mark(items[at - 2]) === '.' && mark(items[at - 3]) !== '.';
        if (before.kind === 'word' && !member && items[at - 2]?.text !== 'function') calls.push(before.text);
      }
      if (item.items) visit(item.items);
    }
  };
  visit(fn.body);
  return { calls, raw, named };
}

function unionMembers(returns: readonly Item[]): Item[][] {
  let type = returns;
  if (type[0]?.text === 'Promise' && mark(type[1]) === '<') {
    let depth = 0;
    const close = type.findIndex((_, at) => {
      depth += angle(type, at);
      return at > 0 && !depth;
    });
    if (close === type.length - 1) type = type.slice(2, -1);
  }
  const members: Item[][] = [[]];
  for (let at = 0, depth = 0; at < type.length; at++) {
    depth += angle(type, at);
    if (!depth && mark(type[at]) === '|') members.push([]);
    else members.at(-1)?.push(type[at] as Item);
  }
  return members.filter((member) => member.length);
}

const typeText = (items: readonly Item[]): string =>
  items.reduce((text, item, at) => {
    const before = items[at - 1];
    const spaced = before && ((before.kind === 'word' && item.kind === 'word') || mark(before) === ',');
    const part = item.items
      ? `${item.text}${typeText(item.items)}${{ '(': ')', '[': ']', '{': '}' }[item.text] ?? ''}`
      : item.kind === 'string'
        ? `'${item.text}'`
        : item.text;
    return text + (spaced ? ' ' : '') + part;
  }, '');

export function checkProcessReads(files: ReadonlyMap<string, string>): string[] {
  const modules = new Map(
    [...files]
      .filter(([file]) => /^engine\/.+\.tsx?$/.test(file) && !file.endsWith('.test.ts'))
      .map(([file, source]) => [file, moduleFacts(file, source)]),
  );
  const stateReads = new Set<ProcessReader>();
  const bound = { state: new Set<string>(), raw: new Set<string>() };
  for (const [file, facts] of modules)
    for (const fn of facts.functions) {
      const literals = new Set(strings(fn.returns));
      const names = (items: readonly Item[]): void => {
        for (const item of items) {
          if (item.items) names(item.items);
          if (item.kind !== 'word') continue;
          const from = facts.imports.get(item.text);
          const alias = facts.aliases.get(item.text) ?? (from && modules.get(from.path)?.aliases.get(from.name));
          for (const literal of alias ?? []) literals.add(literal);
        }
      };
      names(fn.returns);
      const state =
        literals.has('unknown') &&
        endLiterals.some((literal) => literals.has(literal)) &&
        liveLiterals.some((literal) => literals.has(literal));
      if (state) stateReads.add(fn);
      const isBoolean = unionMembers(fn.returns).some((member) => typeText(member) === 'boolean');
      if (!fn.bound) continue;
      if (state) bound.state.add(`${file}#${fn.name}`);
      else if (!isBoolean && readsOfBody(fn, facts.owner).raw) bound.raw.add(`${file}#${fn.name}`);
    }
  const errors: string[] = [];
  for (const [file, facts] of modules)
    for (const fn of facts.functions) {
      const members = unionMembers(fn.returns).map(typeText);
      const isBoolean = members.includes('boolean');
      if (stateReads.has(fn) || (!isBoolean && !members.includes('null') && !members.includes('undefined'))) continue;
      const { calls, raw, named } = readsOfBody(fn, facts.owner);
      const reads = (keys: ReadonlySet<string>) =>
        calls.some((call) => {
          const from = facts.imports.get(call);
          return keys.has(`${file}#${call}`) || (!!from && keys.has(`${from.path}#${from.name}`));
        });
      if (named || !(reads(bound.state) || (isBoolean && (raw || reads(bound.raw))))) continue;
      errors.push(
        `${file}:${fn.line}: ${fn.name} reads a process or a terminal and returns ${members.join(' | ')}, so a failed read looks like an end. Return the state with its 'unknown' result, or name 'gone' or 'unknown' in the body (\`.celetis/lessons/a-failed-process-read-is-not-an-exit.md\`).`,
      );
    }
  return errors;
}
