import { expect, test } from 'bun:test';
import { chosenDomains, domainChange, domainsOf } from './domain.ts';

const names = ['authorization', 'profile', 'billing'];

test.each([
  [['domain:profile', 'bug', 'domain:authorization'], false, ['authorization', 'profile']],
  [['Domain:Profile', 'domain:legacy'], true, ['profile']],
  [['Domain:Profile'], false, []],
  [['domain:constructor'], true, []],
])('domainsOf %j', (labels, ignoresCase, found) => expect(domainsOf(labels, names, ignoresCase)).toEqual(found));

test.each([
  ['profile', { names: ['profile'] }],
  ['profile,authorization,profile', { names: ['profile', 'authorization'] }],
  ['none', { names: [] }],
  ['none,profile', { unknown: 'none' }],
  ['profile,', { unknown: '' }],
  ['constructor', { unknown: 'constructor' }],
])('chosenDomains %s', (argument, found) => expect(chosenDomains(argument, names)).toEqual(found));

const changes: [string[], string[], boolean, `domain:${string}`[], string[]][] = [
  [['bug', 'domain:profile'], ['authorization'], false, ['domain:authorization'], ['domain:profile']],
  [['bug', 'domain:authorization'], ['authorization'], false, [], []],
  [['bug', 'domain:legacy', 'domain:profile'], ['profile'], false, [], ['domain:legacy']],
  [['bug', 'domain:profile'], [], false, [], ['domain:profile']],
  [['bug'], [], false, [], []],
  [['Domain:Profile'], [], true, [], ['Domain:Profile']],
  [['Domain:Profile'], ['profile'], true, [], []],
  [['Domain:Profile'], ['profile'], false, ['domain:profile'], []],
];

test.each(changes)('domainChange %j %j', (labels, wanted, ignoresCase, add, remove) =>
  expect(domainChange(labels, wanted, ignoresCase)).toEqual({ add, remove }),
);
