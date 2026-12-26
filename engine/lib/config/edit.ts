import { CST, Lexer, Parser } from 'yaml';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { configFile } from '../setup/wiring.ts';

export type GateValue = string | Readonly<Record<string, string>>;
export type ConfigPath = readonly [string] | readonly [string, string];
export type ConfigEdit =
  | string
  | number
  | readonly string[]
  | Readonly<Record<string, GateValue | readonly string[]>>
  | undefined;

type Mapping = CST.BlockMap | CST.FlowCollection;
type Tree = { readonly [key: string]: string | readonly string[] | Tree };

function fail(message: string): never {
  throw new HostError(`setup: ${message}`, exits.prerequisite);
}
export const plain = (value: string) =>
  /^[A-Za-z][A-Za-z0-9._-]*$/.test(value) && !/^(?:true|false|null)$/i.test(value)
    ? value
    : JSON.stringify(value).replace(/[\x7f-\x9f]/g, (each) => `\\x${each.charCodeAt(0).toString(16)}`);
const isList = (value: unknown): value is readonly string[] => Array.isArray(value);
const listText = (value: readonly string[]) => ` [${value.map(plain).join(', ')}]`;
function mappingText(value: Tree, indent: number | null): string {
  const entries = Object.entries(value).map(
    ([key, each]) =>
      [
        plain(key),
        typeof each === 'string'
          ? ` ${plain(each)}`
          : isList(each)
            ? listText(each)
            : mappingText(each, indent === null ? null : indent + 2),
      ] as const,
  );
  if (indent === null || !entries.length)
    return ` {${entries.map(([key, each]) => ` ${key}:${each}`).join(',')}${entries.length ? ' ' : ''}}`;
  return entries.map(([key, each]) => `\n${' '.repeat(indent)}${key}:${each}`).join('');
}
function parsedItem(
  key: string,
  value: Exclude<ConfigEdit, undefined> | Tree,
  indent: number | null,
): CST.BlockMap['items'][number] {
  const text = isList(value)
    ? `${plain(key)}:${listText(value)}\n`
    : typeof value === 'object'
      ? `${plain(key)}:${mappingText(value, indent)}\n`
      : `${plain(key)}: ${JSON.stringify(value)}\n`;
  const token = [...new Parser().parse(text)].find((token) => token.type === 'document');
  if (token?.type !== 'document' || !token.value || token.value.type !== 'block-map' || !token.value.items[0])
    fail(`${configFile}: cannot add ${key}`);
  const item = token.value.items[0];
  if (indent === null && item.value && 'end' in item.value)
    item.value.end = (item.value.end ?? []).filter((each) => each.type !== 'newline');
  return item;
}
function parseRoot(source: string): { tokens: CST.Token[]; document: CST.Document; map: Mapping } {
  const tokens = [...new Parser().parse(source)];
  const document = tokens.find((token) => token.type === 'document');
  if (
    document?.type !== 'document' ||
    !document.value ||
    (document.value.type !== 'block-map' && document.value.type !== 'flow-collection')
  )
    fail(`${configFile}: cannot edit its mapping; repair its fields by hand first`);
  return { tokens, document, map: document.value };
}
const indexOf = (map: Mapping, key: string) =>
  map.items.findIndex((item) => item.key && CST.resolveAsScalar(item.key)?.value === key);
function commentLines(tokens: CST.SourceToken[]): CST.SourceToken[] {
  const lines = tokens.filter(({ type }) => type === 'comment' || type === 'newline');
  return lines.filter(({ type }, at) => type === 'comment' || lines[at - 1]?.type === 'comment');
}
function editMapping(
  map: Mapping,
  key: string,
  value: ConfigEdit | Tree,
  after: (retained: CST.SourceToken[]) => void,
): void {
  const flow = map.type === 'flow-collection';
  const index = indexOf(map, key);
  const item = map.items[index];
  if (item) {
    if (value !== undefined) {
      if (!item.value) fail(`${configFile}: ${key} has no editable value`);
      if (typeof value === 'object') {
        const replacement = parsedItem(key, value, flow ? null : map.indent + 2);
        const next = replacement.value;
        if (item.value.type === 'flow-collection' && next?.type === 'flow-collection') {
          const after = item.value.end.splice(1);
          if (after.length) next.end.splice(1, next.end.length, ...after);
        }
        const old = CST.stringify({ start: [], sep: item.sep ?? [], value: item.value });
        for (const source of new Lexer().lex(old))
          if (source.startsWith('#')) {
            // A flow entry can start at `{` or `,`, and YAML needs white space before a comment.
            const last = item.start.at(-1)?.type;
            if (flow && last !== 'space' && last !== 'newline')
              item.start.push({ type: 'space', source: ' ', offset: 0, indent: 0 });
            item.start.push(
              { type: 'comment', source, offset: 0, indent: 0 },
              { type: 'newline', source: '\n', offset: 0, indent: 0 },
              { type: 'space', source: ' '.repeat(flow ? map.indent + 2 : map.indent), offset: 0, indent: 0 },
            );
          }
        item.sep = replacement.sep;
        item.value = next;
      } else
        CST.setScalarValue(item.value, String(value), { type: typeof value === 'number' ? 'PLAIN' : 'QUOTE_DOUBLE' });
    } else {
      const retained = [
        ...item.start.filter((token) => token.type !== 'comma'),
        ...commentLines(item.sep ?? []),
        ...(item.value && 'end' in item.value ? (item.value.end ?? []) : []).filter((token) =>
          ['comment', 'space', 'newline'].includes(token.type),
        ),
        ...(item.value?.type === 'block-scalar'
          ? item.value.props.filter(
              (token): token is CST.SourceToken =>
                token.type === 'comment' || token.type === 'space' || token.type === 'newline',
            )
          : []),
      ];
      map.items.splice(index, 1);
      const next = map.items[index];
      if (next) {
        if (flow && index === 0) next.start = next.start.filter((token) => token.type !== 'comma');
        next.start.unshift(...retained);
      } else if (map.type === 'flow-collection') map.end.unshift(...retained);
      else after(retained);
    }
  } else if (value !== undefined) {
    const addition = parsedItem(key, value, flow ? null : map.indent + 2);
    if (flow) {
      const trailing = map.items.at(-1);
      if (trailing && !trailing.key && !trailing.value && trailing.start.some((token) => token.type === 'comma')) {
        addition.start.unshift(...trailing.start);
        map.items.pop();
      } else if (map.items.length)
        addition.start.push(
          { type: 'comma', source: ',', offset: 0, indent: 0 },
          { type: 'space', source: ' ', offset: 0, indent: 0 },
        );
      map.items.push(addition);
    } else {
      if (map.indent && map.items[0])
        map.items[0].start.unshift({ type: 'space', source: ' '.repeat(map.indent), offset: 0, indent: map.indent });
      map.items.unshift(addition);
    }
  }
}
export function editConfig(source: string, updates: ReadonlyArray<readonly [ConfigPath, ConfigEdit]>): string {
  if (!updates.length) return source;
  if (!source) {
    const root: Record<string, unknown> = {};
    for (const [[key, child], value] of updates)
      if (value !== undefined) root[key] = child === undefined ? value : { ...(root[key] as object), [child]: value };
    return Object.entries(root)
      .map(([key, value]) =>
        typeof value === 'object' && value !== null && !Array.isArray(value)
          ? Object.keys(value).length
            ? `${key}:\n${Object.entries(value)
                .map(([child, each]) => `  ${plain(child)}: ${JSON.stringify(each)}\n`)
                .join('')}`
            : `${key}: {}\n`
          : `${key}: ${JSON.stringify(value)}\n`,
      )
      .join('');
  }
  const { tokens, document, map } = parseRoot(source);
  const atEnd = (retained: CST.SourceToken[]) => {
    document.end = [...retained, ...(document.end ?? [])];
  };
  for (const [[key, child], value] of updates) {
    if (child === undefined) {
      editMapping(map, key, value, atEnd);
      continue;
    }
    const index = indexOf(map, key);
    const item = map.items[index];
    if (!item) {
      if (typeof value === 'number') fail(`${configFile}: cannot add ${key}.${child}`);
      if (value !== undefined) editMapping(map, key, { [child]: value }, atEnd);
      continue;
    }
    const nested = item.value;
    if (nested?.type !== 'block-map' && (nested?.type !== 'flow-collection' || nested.start.type !== 'flow-map-start'))
      fail(`${configFile}: ${key} is not a mapping; repair it by hand first`);
    const after = (retained: CST.SourceToken[]) => {
      const next = map.items[index + 1];
      if (next) next.start.unshift(...retained);
      else atEnd(retained);
    };
    editMapping(nested, child, value, after);
    if (!nested.items.length && nested.type === 'block-map') {
      const replacement = parsedItem(key, {}, map.indent + 2);
      after(commentLines(item.sep ?? []));
      item.sep = replacement.sep;
      item.value = replacement.value;
    }
  }
  return tokens.map((token) => CST.stringify(token)).join('');
}
export function nestConfig(source: string, key: string, child: string): string {
  const { map } = parseRoot(source);
  const item = map.items[indexOf(map, key)];
  const value = item?.value;
  const text = value ? CST.stringify(value) : '';
  if (!value || source.slice(value.offset, value.offset + text.length) !== text)
    fail(`${configFile}: cannot move ${key} under ${key}.${child}; repair it by hand first`);
  const [before, after] = [source.slice(0, value.offset), source.slice(value.offset + text.length)];
  if (value.type === 'block-map') {
    const newline = item?.sep?.find((token) => token.type === 'newline');
    if (!newline) fail(`${configFile}: cannot move ${key} under ${key}.${child}; repair it by hand first`);
    const start = newline.offset + newline.source.length;
    const moved = `${source.slice(start, value.offset)}${text}`.replace(/^(?=[^\r\n])/gm, '  ');
    return `${source.slice(0, start)}${' '.repeat(value.indent)}${child}:\n${moved}${after}`;
  }
  const close = value.type === 'flow-collection' && value.start.type === 'flow-map-start' ? value.end[0] : undefined;
  if (close?.type !== 'flow-map-end') fail(`${configFile}: ${key} is not a mapping; repair it by hand first`);
  const end = close.offset + 1 - value.offset;
  return `${before}{${child}: ${text.slice(0, end)}}${text.slice(end)}${after}`;
}
