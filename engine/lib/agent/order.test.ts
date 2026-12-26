import { expect, test } from 'bun:test';
import { configSchema, parseConfigText, sourceValue } from '../config/core.ts';
import { localOrder } from './order.ts';

const accepts = (text: string) => localOrder.safeParse(sourceValue(parseConfigText(text))).success;
const order = 'agents:\n  order: [codex, claude]\n';

test('the local order that each release of major 4 saved is read', () => {
  for (const schema of [6, 7, configSchema]) expect(accepts(`schema: ${schema}\n${order}`)).toBe(true);
  expect(accepts('schema: 7\n')).toBe(true);
});

test('a newer, a missing, or an invalid schema of the local order is refused', () => {
  for (const line of [`schema: ${configSchema + 1}\n`, 'schema: 0\n', "schema: '7'\n", 'schema: 7.5\n', ''])
    expect(accepts(`${line}${order}`)).toBe(false);
});
