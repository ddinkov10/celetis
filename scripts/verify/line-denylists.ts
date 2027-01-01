import { type Item, mark, nest, tokens } from './tokens.ts';

type StringTest = { subject: string; skips: boolean };

function andChains(items: readonly Item[]): Item[][][] {
  const chains: Item[][][] = [];
  let chain: Item[][] = [[]];
  const cut = () => {
    chains.push(chain);
    chain = [[]];
  };
  for (let at = 0; at < items.length; at++) {
    const item = items[at] as Item;
    const [before, here, next] = [mark(items[at - 1]), mark(item), mark(items[at + 1])];
    const arrow = here === '=' && next === '>';
    if (here === '&' && next === '&') {
      chain.push([]);
      at++;
    } else if (
      arrow ||
      (here && ',;:'.includes(here)) ||
      (here === '|' && (before === '|' || next === '|')) ||
      (here === '?' && next !== '.') ||
      (here === '=' && next !== '=' && !['=', '!', '<', '>'].includes(before)) ||
      (item.kind === 'word' && item.text === 'return')
    ) {
      cut();
      if (arrow) at++;
    } else {
      if (here === '!' && before === '{') cut();
      if (item.items) chains.push(...andChains(item.items));
      chain.at(-1)?.push(item);
    }
  }
  cut();
  return chains;
}

function expressionStart(items: readonly Item[], end: number): number {
  let at = end;
  while (at > 0) {
    const item = items[at - 1] as Item;
    const punct = mark(item);
    const member = mark(items[at]) === '.';
    if (item.items && punct !== '{') at--;
    else if (punct === '.' || (member && (punct === '?' || punct === '!'))) at--;
    else if (punct === '!' && mark(items[at]) === '[' && items[at - 2]?.kind === 'word') at--;
    else if (item.kind !== 'punct') {
      at--;
      if (mark(items[at - 1]) !== '.') break;
    } else break;
  }
  return at;
}

function subjectOf(items: readonly Item[]): string {
  const kept = items.filter(
    (item, at) => !['?', '!'].includes(mark(item)) || (at < items.length - 1 && mark(items[at + 1]) !== '.'),
  );
  while (kept.at(-1)?.items?.length === 0 && mark(kept.at(-3)) === '.') kept.splice(-3);
  return kept
    .map((item) => (item.items ? `${item.text}${subjectOf(item.items)})` : `${item.kind}:${item.text}`))
    .join(' ');
}

const regexPrefix = /^\/\^(?:\\s\*)?(?:\((?:\?:)?)?((?:\\[^\w\s]|[^\\^$.*+?()[\]{}|/])*)/;
const lineForm = (prefix: string) => !prefix.includes('/') && !/^(?:[\s.-]|\\[tnrv])*$/.test(prefix);

function stringTests(items: readonly Item[], patterns: ReadonlyMap<string, string>, outer = false): StringTest[] {
  const patternOf = (item?: Item) =>
    item?.kind === 'regex' ? item.text : item?.kind === 'word' ? patterns.get(item.text) : undefined;
  return items.flatMap((group, at): StringTest[] => {
    if (!group.items) return [];
    const start = expressionStart(items, at);
    const compared = ['<', '>', '==', '!='].some((sign) =>
      [...sign].every((char, index) => mark(items[at + 1 + index]) === char),
    );
    const negated = outer || compared || mark(items[start - 1]) === '!';
    const inner = stringTests(group.items, patterns, negated);
    const method = items[at - 1]?.text;
    if (mark(group) !== '(' || mark(items[at - 2]) !== '.') return inner;
    const receiver = items.slice(start, at - 2);
    const [argument, after] = group.items;
    const whole = !after || mark(after) === ',';
    const withTest = (subject: readonly Item[], skips: boolean) =>
      skips || !negated ? [...inner, { subject: subjectOf(subject), skips }] : inner;
    if (method === 'test') {
      const pattern = receiver.length === 1 ? patternOf(receiver[0]) : undefined;
      if (!pattern) return inner;
      if (!pattern.startsWith('/^')) return withTest(group.items, false);
      const prefix = regexPrefix.exec(pattern)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
      return lineForm(prefix) ? withTest(group.items, true) : inner;
    }
    if (!whole) return inner;
    if (method === 'startsWith')
      return argument?.kind === 'string' && lineForm(argument.text) ? withTest(receiver, true) : inner;
    if (method !== 'includes' && method !== 'endsWith' && method !== 'match') return inner;
    return argument?.kind === 'string' || patternOf(argument)?.startsWith('/^') === false
      ? withTest(receiver, false)
      : inner;
  });
}

export function checkLineDenylists(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^(?:engine|scripts)\/.+\.tsx?$/.test(file)) continue;
    const list = tokens(source);
    const patterns = new Map<string, string>();
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'word' || token.text !== 'const') continue;
      const typed = list[index + 2]?.text === ':' && list[index + 3]?.text === 'RegExp';
      const at = index + (typed ? 4 : 2);
      const value = list[at + 1];
      if (list[at]?.text === '=' && value?.kind === 'regex' && list[at + 2]?.text !== '.')
        patterns.set(list[index + 1]?.text ?? '', value.text);
    }
    for (const chain of andChains(nest(list))) {
      const tests = chain.map((operand) => ({
        excluded: mark(operand[0]) === '!',
        line: operand[0]?.line,
        found: mark(operand[0]) === '!' && mark(operand[1]) === '!' ? [] : stringTests(operand, patterns),
      }));
      const skips = tests.flatMap(({ excluded, line, found }) =>
        excluded ? found.filter((test) => test.skips).map(({ subject }) => ({ subject, line })) : [],
      );
      const searched = new Set(
        tests.flatMap(({ excluded, found }) =>
          excluded ? [] : found.filter((test) => !test.skips).map(({ subject }) => subject),
        ),
      );
      const [first] = skips;
      if (first && skips.some(({ subject }) => searched.has(subject)))
        errors.push(
          `${file}:${first.line}: This condition skips lines by a prefix and searches the rest for a word. Accept the exact line forms that the tool writes, with a pattern that starts with ^ (\`.celetis/lessons/classify-tool-output-by-the-forms-that-the-tool-writes.md\`).`,
        );
    }
  }
  return errors;
}
