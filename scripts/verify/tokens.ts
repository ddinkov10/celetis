export type Token = {
  kind: 'word' | 'punct' | 'string' | 'template' | 'regex';
  text: string;
  line: number;
  part?: 'open' | 'middle' | 'close';
};

const wordPattern = /[\w$]+/y;
const regexAfter = new Set('return typeof case do else in of new delete void throw instanceof yield await'.split(' '));

export function tokens(source: string): Token[] {
  const out: Token[] = [];
  const braces: ('brace' | 'template')[] = [];
  let at = 0;
  let line = 1;
  const advance = (to: number) => {
    for (; at < to; at++) if (source[at] === '\n') line++;
  };
  const template = (start: number, first: boolean) => {
    for (let end = at; end < source.length; end++) {
      if (source[end] === '\\') end++;
      else if (source[end] === '`') {
        const text = source.slice(at, end);
        advance(end + 1);
        out.push(
          first ? { kind: 'string', text, line: start } : { kind: 'template', part: 'close', text, line: start },
        );
        return;
      } else if (source[end] === '$' && source[end + 1] === '{') {
        out.push({ kind: 'template', part: first ? 'open' : 'middle', text: source.slice(at, end), line: start });
        advance(end + 2);
        braces.push('template');
        return;
      }
    }
    advance(source.length);
  };
  while (at < source.length) {
    const char = source[at] ?? '';
    const next = source[at + 1];
    const start = line;
    const prev = out.at(-1);
    if (/\s/.test(char)) advance(at + 1);
    else if (char === '/' && (next === '/' || next === '*')) {
      const end = source.indexOf(next === '/' ? '\n' : '*/', at + 2);
      advance(end < 0 ? source.length : next === '/' ? end : end + 2);
    } else if (char === "'" || char === '"') {
      let end = at + 1;
      while (end < source.length && source[end] !== char && source[end] !== '\n') end += source[end] === '\\' ? 2 : 1;
      out.push({ kind: 'string', text: source.slice(at + 1, end), line: start });
      advance(end + 1);
    } else if (char === '`') {
      advance(at + 1);
      template(start, true);
    } else if (
      char === '/' &&
      (!prev ||
        (prev.kind === 'punct' && (!')]}'.includes(prev.text) || (prev.text === '}' && prev.line < start))) ||
        (prev.kind === 'word' && regexAfter.has(prev.text)) ||
        (prev.kind === 'template' && prev.part !== 'close'))
    ) {
      let end = at + 1;
      for (let inClass = false; end < source.length && source[end] !== '\n'; end++) {
        if (source[end] === '\\') end++;
        else if (source[end] === '[') inClass = true;
        else if (source[end] === ']') inClass = false;
        else if (source[end] === '/' && !inClass) break;
      }
      while (/[a-z]/.test(source[end + 1] ?? '')) end++;
      out.push({ kind: 'regex', text: source.slice(at, end + 1), line: start });
      advance(end + 1);
    } else if (/[\w$]/.test(char)) {
      wordPattern.lastIndex = at;
      const [word = char] = wordPattern.exec(source) ?? [];
      out.push({ kind: 'word', text: word, line: start });
      advance(at + word.length);
    } else {
      if (char === '{') braces.push('brace');
      if (char === '}' && braces.pop() === 'template') {
        advance(at + 1);
        template(start, false);
        continue;
      }
      out.push({ kind: 'punct', text: char, line: start });
      advance(at + 1);
    }
  }
  return out;
}

export type Item = Token & { items?: Item[] };

export const mark = (item?: Item) => (item?.kind === 'punct' ? item.text : '');

export function nest(list: readonly Token[]): Item[] {
  const root: Item[] = [];
  const open = [root];
  for (const token of list) {
    const bracket = mark(token) || ' ';
    const closer = token.part === 'close' || ')]}'.includes(bracket);
    if ((closer || token.part === 'middle') && open.length > 1) open.pop();
    if (closer) continue;
    const item: Item = { ...token };
    open.at(-1)?.push(item);
    if (!token.part && !'([{'.includes(bracket)) continue;
    item.items = [];
    open.push(item.items);
  }
  return root;
}
