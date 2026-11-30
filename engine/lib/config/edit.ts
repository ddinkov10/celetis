import { CST, Parser } from 'yaml';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { configFile } from '../setup/wiring.ts';

export type GateValue = string | Readonly<Record<string, string>>;
export type ConfigEdit = string | number | Readonly<Record<string, GateValue>> | undefined;

function fail(message: string): never {
  throw new HostError(`setup: ${message}`, exits.prerequisite);
}
export const plain = (value: string) =>
  /^[A-Za-z][A-Za-z0-9._-]*$/.test(value) && !/^(?:true|false|null)$/i.test(value)
    ? value
    : JSON.stringify(value).replace(/[\x7f-\x9f]/g, (each) => `\\x${each.charCodeAt(0).toString(16)}`);
function mappingText(value: Readonly<Record<string, GateValue>>, indent: number | null): string {
  const entries = Object.entries(value).map(
    ([key, each]) =>
      [
        plain(key),
        typeof each === 'string' ? ` ${plain(each)}` : mappingText(each, indent === null ? null : indent + 2),
      ] as const,
  );
  if (indent === null || !entries.length)
    return ` {${entries.map(([key, each]) => ` ${key}:${each}`).join(',')}${entries.length ? ' ' : ''}}`;
  return entries.map(([key, each]) => `\n${' '.repeat(indent)}${key}:${each}`).join('');
}
function parsedItem(
  key: string,
  value: Exclude<ConfigEdit, undefined>,
  indent: number | null,
): CST.BlockMap['items'][number] {
  const text =
    typeof value === 'object'
      ? `${JSON.stringify(key)}:${mappingText(value, indent)}\n`
      : `${JSON.stringify(key)}: ${JSON.stringify(value)}\n`;
  const token = [...new Parser().parse(text)].find((token) => token.type === 'document');
  if (token?.type !== 'document' || !token.value || token.value.type !== 'block-map' || !token.value.items[0])
    fail(`${configFile}: cannot add ${key}`);
  const item = token.value.items[0];
  if (indent === null && item.value && 'end' in item.value)
    item.value.end = (item.value.end ?? []).filter((each) => each.type !== 'newline');
  return item;
}
export function editConfig(source: string, updates: ReadonlyMap<string, ConfigEdit>): string {
  if (!updates.size) return source;
  if (!source)
    return [...updates]
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}\n`)
      .join('');
  const tokens = [...new Parser().parse(source)];
  const document = tokens.find((token) => token.type === 'document');
  if (
    document?.type !== 'document' ||
    !document.value ||
    (document.value.type !== 'block-map' && document.value.type !== 'flow-collection')
  )
    fail(`${configFile}: cannot edit its mapping; repair its fields by hand first`);
  const map = document.value;
  const flow = map.type === 'flow-collection';
  for (const [key, value] of updates) {
    const index = map.items.findIndex((item) => item.key && CST.resolveAsScalar(item.key)?.value === key);
    const item = map.items[index];
    if (item) {
      if (value !== undefined) {
        if (!item.value) fail(`${configFile}: ${key} has no editable value`);
        if (typeof value === 'object') {
          const replacement = parsedItem(key, value, flow ? null : map.indent + 2);
          item.sep = replacement.sep;
          item.value = replacement.value;
        } else
          CST.setScalarValue(item.value, String(value), { type: typeof value === 'number' ? 'PLAIN' : 'QUOTE_DOUBLE' });
      } else {
        const retained = [
          ...item.start.filter((token) => token.type !== 'comma'),
          ...(item.sep ?? []).filter((token) => ['comment', 'newline'].includes(token.type)),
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
        else document.end = [...retained, ...(document.end ?? [])];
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
  return tokens.map((token) => CST.stringify(token)).join('');
}
