import { expect, test } from 'bun:test';
import { configSchema, parseConfigText, validateConfig } from '../config/core.ts';
import { editConfig } from '../config/edit.ts';
import { domainsFinding, domainsUpdate } from './domains.ts';

const base = `schema: ${configSchema}\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n`;
const apply = (text: string, current: unknown, requested: Record<string, string>) => {
  const found = domainsUpdate(current, requested);
  if (!('update' in found)) throw new Error(found.warning);
  return editConfig(text, [found.update]);
};
const domainsOf = (text: string) =>
  validateConfig(parseConfigText(text.includes('schema:') ? text : base + text)).domains;

test('a list is added, keeps each old byte, and keeps its order', () => {
  const requested = { authorization: 'sign-in, roles', profile: 'the account page' };
  const text = apply(base, undefined, requested);
  expect(text.endsWith(base)).toBe(true);
  expect(domainsOf(text)).toEqual(requested);
  expect(Object.keys(domainsOf(text) as object)).toEqual(['authorization', 'profile']);
});

test('a list is added to a file with no final newline', () => {
  const text = apply(base.trimEnd(), undefined, { profile: 'x' });
  expect(domainsOf(text)).toEqual({ profile: 'x' });
});

test('an empty list gives an empty mapping', () => {
  expect(apply(base, undefined, {})).toBe(`domains: {}\n${base}`);
  expect(domainsOf(apply(base, undefined, {}))).toEqual({});
});

test('a new file never gets a null value', () => {
  expect(domainsOf(apply('', undefined, {}))).toEqual({});
  expect(domainsOf(apply('', undefined, { null: 'x', profile: 'y' }))).toEqual({ null: 'x', profile: 'y' });
});

test('a list that is there is left, and a warning says so', () => {
  expect(domainsUpdate({ a: 'x' }, { b: 'y' })).toEqual({
    warning: '.celetis.yaml: domains is there; setup leaves it',
  });
  expect(domainsUpdate({}, {})).toEqual({ warning: '.celetis.yaml: domains is there; setup leaves it' });
});

test('a missing field is an optional finding, and an empty mapping is none', () => {
  expect(domainsFinding(undefined)).toEqual({
    kind: 'optional',
    subject: '.celetis.yaml',
    cause: 'no domains field; setup proposes the product areas',
  });
  expect(domainsFinding({})).toBeNull();
  expect(domainsFinding({ profile: 'x' })).toBeNull();
});
