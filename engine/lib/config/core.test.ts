import { describe, expect, test } from 'bun:test';
import { convertConfig } from './convert.ts';
import {
  type ConfigError,
  configErrors,
  configSchema,
  parseConfigText,
  parseDomainsText,
  readSchema,
  validateConfig,
} from './core.ts';

const valid = 'schema: 9\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n';

const refuse = (text: string) => {
  try {
    validateConfig(parseConfigText(text));
  } catch (error) {
    return error as ConfigError;
  }
  throw new Error('the config was accepted');
};

// The expected refusal lines below are hand copies of validateConfig and configErrors in
// engine/lib/config/core.ts.
describe('config', () => {
  test('accepts a minimal file', () => {
    const config = validateConfig(parseConfigText(valid));
    expect(config.landing).toBe('pr');
    expect(config.tracker).toBe('github');
  });

  test('gives no error for a valid file', () => {
    expect(configErrors(parseConfigText(valid))).toEqual([]);
  });

  test('refuses a duplicate key', () => {
    const error = refuse('schema: 7\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n  order: [claude]\n');
    expect(error.field).toBe('agents.order');
    expect(error.message).toBe('duplicate key');
  });

  test('refuses an alias', () => {
    const error = refuse('schema: 7\ntracker: &t github\nlanding: pr\nagents: *t\n');
    expect(error.message).toBe('YAML aliases are not allowed');
  });

  test('refuses a root that is not a mapping', () => {
    const error = refuse('- a\n');
    expect(error.message).toBe('need a mapping root');
  });

  test('refuses an unknown field', () => {
    const [error] = configErrors(
      parseConfigText('schema: 7\ntracker: github\nlanding: pr\nsurprise: 1\nagents:\n  order: [claude]\n'),
    );
    expect(error?.field).toBe('surprise');
    expect(error?.message).toBe('unknown field');
  });

  test('refuses a gates key that is no lane', () => {
    const error = refuse(`${valid}gates:\n  plan: auto\n`);
    expect(error.field).toBe('gates.plan');
    expect(error.message).toBe('need one of triage, feature, bug, chore, hotfix');
  });

  test('refuses a gate and an auto lane of quick', () => {
    const gate = refuse(`${valid}gates:\n  quick: auto\n`);
    expect(gate.field).toBe('gates.quick');
    expect(gate.message).toBe('need one of triage, feature, bug, chore, hotfix');
    const auto = refuse(`${valid}autoLanes: [quick]\n`);
    expect(auto.field).toBe('autoLanes');
    expect(auto.message).toBe('need a sequence of triage, feature, bug, chore, hotfix, or [] for none');
  });

  test.each([9, 10])('schema %d takes quick as a step and a skill', (schema) => {
    const config = validateConfig(
      parseConfigText(
        `schema: ${schema}\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n  steps:\n    quick: claude\nsessions:\n  quick:\n    effort: high\ncustom:\n  quick: text\n`,
      ),
    );
    expect(config.agents.steps?.quick).toBe('claude');
    expect(config.sessions?.quick).toEqual({ effort: 'high' });
    expect(config.custom?.quick).toBe('text');
  });

  test.each(['{quick: me}', '{quick: me, plan: me}'])(
    'a schema 0 file keeps gates: %s, which no lane form names',
    (gates) => {
      const text = `landing: pr\ngates: ${gates}\nagents:\n  order: [claude]\n`;
      expect(convertConfig(text, null)).toEqual({
        from: 0,
        text: `schema: ${configSchema}\ntracker: "github"\n${text}`,
        changes: ['adds tracker: github', `sets schema: ${configSchema}`],
        added: ['tracker'],
      });
    },
  );

  test('refuses a step that the lane lacks', () => {
    const error = refuse(`${valid}gates:\n  feature:\n    bug: auto\n`);
    expect(error.field).toBe('gates.feature.bug');
    expect(error.message).toBe('need one of specify, plan, implement, verify');
    expect(refuse(`${valid}gates:\n  bug:\n    triage: auto\n`).message).toBe(
      'need one of bug, plan, implement, verify',
    );
  });

  test('refuses a gate value other than manual or auto', () => {
    const triage = refuse(`${valid}gates:\n  triage: {}\n`);
    expect(triage.field).toBe('gates.triage');
    expect(triage.message).toBe('need manual or auto');
    const plan = refuse(`${valid}gates:\n  feature:\n    plan: me\n`);
    expect(plan.field).toBe('gates.feature.plan');
    expect(plan.message).toBe('need manual or auto');
  });

  test('refuses a lane value that is no gate', () => {
    const error = refuse(`${valid}gates:\n  feature: me\n`);
    expect(error.message).toBe('need manual, auto, or a mapping from a step of the lane to manual or auto');
  });

  test('refuses the cross fields', () => {
    const tracker = refuse('schema: 7\ntracker: local\nlanding: pr\nagents:\n  order: [claude]\n');
    expect(tracker.field).toBe('tracker');
    expect(tracker.message).toBe('the tracker local needs the landing merge');
    const suite = refuse(`${valid}suite: scripts/verify.ts\n`);
    expect(suite.field).toBe('suite');
    expect(suite.message).toBe('the landing pr runs no suite');
  });

  test('reads a missing schema as 0', () => {
    const text = 'tracker: github\nlanding: pr\nagents:\n  order: [claude]\n';
    expect(readSchema(parseConfigText(text))).toBe(0);
    const error = refuse(text);
    expect(error.field).toBe('schema');
    expect(error.message).toBe('required field');
  });

  test('refuses a schema above the reader', () => {
    const error = refuse('schema: 15\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n');
    expect(error.message).toBe('the file has schema 15, a newer one');
    expect(error.schema).toBe(15);
  });
});

const planeText = (
  landing = 'merge',
  tracker = 'plane',
  lines = '  url: http://localhost:8080\n  workspace: my-team\n  project: ABC\n',
) =>
  `schema: 7\ntracker: ${tracker}\nlanding: ${landing}\nsuite: scripts/verify.ts\nagents:\n  order: [claude]\nplane:\n${lines}`;
const withField = (name: string, value: string) =>
  planeText(
    'merge',
    'plane',
    ['url', 'workspace', 'project']
      .map(
        (key) =>
          `  ${key}: ${key === name ? value : key === 'url' ? 'http://host' : key === 'workspace' ? 'my-team' : 'ABC'}\n`,
      )
      .join(''),
  );

describe('the tracker plane', () => {
  test('reads the three values', () => {
    const config = validateConfig(parseConfigText(planeText()));
    expect(config.tracker === 'plane' && config.plane).toEqual({
      url: 'http://localhost:8080',
      workspace: 'my-team',
      project: 'ABC',
    });
  });

  test.each([
    [
      'plane is missing',
      `schema: 7\ntracker: plane\nlanding: merge\nsuite: scripts/verify.ts\nagents:\n  order: [claude]\n`,
      'plane',
      'required field',
    ],
    ['plane with github', planeText('merge', 'github'), 'plane', 'only the tracker plane takes this field'],
    ['plane with local', planeText('merge', 'local'), 'plane', 'only the tracker plane takes this field'],
    ['landing pr', planeText('pr'), 'tracker', 'the tracker plane needs the landing merge'],
    ['url is missing', planeText('merge', 'plane', '  workspace: w\n  project: P\n'), 'plane.url', 'required field'],
    ['plane is null', planeText('merge', 'plane', '').replace('plane:\n', 'plane: null\n'), 'plane', 'need an object'],
    ['plane is a list', planeText('merge', 'plane', '').replace('plane:\n', 'plane: [a]\n'), 'plane', 'need an object'],
    [
      'plane has an own __proto__',
      planeText('merge', 'plane', '  url: http://h\n  workspace: w\n  project: P\n  __proto__: x\n'),
      'plane.__proto__',
      'unknown field',
    ],
    [
      'url is null',
      withField('url', 'null'),
      'plane.url',
      'need an http or https address with no user, query, or fragment',
    ],
    [
      'url is a number',
      withField('url', '8080'),
      'plane.url',
      'need an http or https address with no user, query, or fragment',
    ],
    ['workspace is null', withField('workspace', 'null'), 'plane.workspace', 'need the workspace part of a Plane URL'],
    [
      'project is a list',
      withField('project', '[A]'),
      'plane.project',
      'need the project identifier that Plane shows before the number of an item',
    ],
  ])('refuses: %s', (_name, text, field, message) => {
    expect(refuse(text)).toMatchObject({ field, message });
  });

  test.each([
    '"http://u:p@host"',
    '"http://host?a=1"',
    '"http://host#a"',
    '"http://host?"',
    '"ftp://host"',
    '"host:8080"',
    '"http://ho st"',
    '""',
    '"http://"',
    '"http://:"',
    '" http://host"',
    '"http://host "',
    '"http://ho\\tst"',
    '"http://host/a\\nb"',
    '"http://host:abc"',
    '"http://host:99999"',
    '"http://["',
  ])('refuses the url %p', (url) => expect(refuse(withField('url', url)).field).toBe('plane.url'));

  test.each(['http://host', 'https://host/plane', 'https://host/plane/'])('accepts the url %p', (url) => {
    const config = validateConfig(parseConfigText(withField('url', url)));
    expect(config.tracker === 'plane' && config.plane.url).toBe(url);
  });

  test.each(['""', 'a b', 'ABCDEFGHIJKLM', 'A-B', 'A/B'])('refuses the project %p', (project) =>
    expect(refuse(withField('project', project.includes(' ') ? `"${project}"` : project)).field).toBe('plane.project'),
  );

  test.each(['""', '"a b"', '"a/b"'])('refuses the workspace %p', (workspace) =>
    expect(refuse(withField('workspace', workspace)).field).toBe('plane.workspace'),
  );

  test('a schema 5 file converts with no other change', () => {
    expect(
      convertConfig('schema: 5\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n', null)?.changes,
    ).toEqual(['sets schema: 14']);
  });

  test('accepts a trunk', () => {
    expect(validateConfig(parseConfigText(`${valid}trunk: celetis-trial\n`)).trunk).toBe('celetis-trial');
    expect(validateConfig(parseConfigText(`${valid}trunk: main\n`)).trunk).toBe('main');
    expect(validateConfig(parseConfigText(valid)).trunk).toBeUndefined();
  });

  test.each(['HEAD', 'feat/12-x', 'prototype/12-x', '-x', 'a..b', '2024', '""', '[main]'])(
    'refuses trunk: %s',
    (value) => {
      const error = refuse(`${valid}trunk: ${value}\n`);
      expect(error.field).toBe('trunk');
      expect(error.message).toBe('not a valid branch name of the trunk; name a long-lived branch, or remove the field');
    },
  );

  test('the schema is 14 and a schema 9 file converts with no other change', () => {
    expect(configSchema).toBe(14);
    expect(
      convertConfig('schema: 9\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n', null)?.changes,
    ).toEqual(['sets schema: 14']);
  });

  test('a schema 11 file converts with no other change', () => {
    expect(
      convertConfig('schema: 11\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n', null)?.changes,
    ).toEqual(['sets schema: 14']);
  });

  test('a schema 12 file converts with no other change', () => {
    expect(
      convertConfig('schema: 12\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n', null)?.changes,
    ).toEqual(['sets schema: 14']);
  });

  test.each(['true', 'false'])('step 12 deletes unattended: %s and keeps the comments', (value) => {
    const head = 'schema: 12\ntracker: github\nlanding: pr\n';
    const tail = 'agents:\n  order: [claude]\n';
    const conversion = convertConfig(`${head}# the factory\nunattended: ${value} # as agreed\n${tail}`, null);
    expect(conversion?.changes).toEqual([`removes unattended: ${value}`, 'sets schema: 14']);
    expect(conversion?.text).not.toContain('unattended:');
    expect(conversion?.text).toContain('# the factory\n');
    expect(conversion?.text).toContain('# as agreed\n');
    expect(conversion?.text).toContain(tail);
    expect(configErrors(parseConfigText(conversion?.text ?? ''))).toEqual([]);
  });

  test('a schema 10 file converts with no other change', () => {
    expect(
      convertConfig('schema: 10\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n', null)?.changes,
    ).toEqual(['sets schema: 14']);
  });

  test('a schema 7 file validates without domains and converts with no other change', () => {
    expect(validateConfig(parseConfigText(valid)).domains).toBeUndefined();
    expect(
      convertConfig('schema: 7\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n', null)?.changes,
    ).toEqual(['sets schema: 14']);
  });
});

const domainText = (lines: string) => `${valid}domains:\n${lines}`;

describe('the field domains', () => {
  test('reads the names in the order of the file', () => {
    const config = validateConfig(
      parseConfigText(domainText('  authorization: sign-in, roles\n  profile: the account page\n')),
    );
    expect(config.domains).toEqual({ authorization: 'sign-in, roles', profile: 'the account page' });
    expect(Object.keys(config.domains ?? {})).toEqual(['authorization', 'profile']);
  });

  test('accepts the name of an inherited key', () => {
    expect(validateConfig(parseConfigText(domainText('  constructor: build tools\n'))).domains).toEqual({
      constructor: 'build tools',
    });
  });

  test('accepts an empty mapping and no field', () => {
    expect(validateConfig(parseConfigText(`${valid}domains: {}\n`)).domains).toEqual({});
    expect(validateConfig(parseConfigText(valid)).domains).toBeUndefined();
  });

  test('accepts a name of 30 characters', () => {
    const name = 'a'.repeat(30);
    expect(validateConfig(parseConfigText(domainText(`  ${name}: x\n`))).domains).toEqual({ [name]: 'x' });
  });

  test.each(['none', 'Profile', '1a', '__proto__', 'a'.repeat(31)])('refuses the domain name %s', (name) => {
    expect(refuse(domainText(`  ${name}: x\n`))).toMatchObject({
      field: `domains.${name}`,
      message:
        'need a domain name: a lowercase letter, then lowercase letters, digits, or -, at most 30 characters, and not none',
    });
  });

  test.each(['""', '"  "', '"x\\ny"', '3'])('refuses the text %s', (text) => {
    expect(refuse(domainText(`  a: ${text}\n`))).toMatchObject({
      field: 'domains.a',
      message: 'need one nonempty line of text',
    });
  });

  test.each(['[a]', 'null'])('refuses domains: %s', (value) => {
    expect(refuse(`${valid}domains: ${value}\n`)).toMatchObject({ field: 'domains', message: 'need an object' });
  });

  test('parses the text of the mapping only', () => {
    expect(parseDomainsText('authorization: sign-in\nprofile: x\n')).toEqual({
      authorization: 'sign-in',
      profile: 'x',
    });
    expect(parseDomainsText('{}')).toEqual({});
    expect(() => parseDomainsText('')).toThrow('need one YAML document');
    expect(() => parseDomainsText('a: x\na: y\n')).toThrow('duplicate key');
  });
});

describe('the field autoLanes', () => {
  test('accepts an empty list', () => {
    expect(validateConfig(parseConfigText(`${valid}autoLanes: []\n`)).autoLanes).toEqual([]);
  });

  test.each(['null', 'bug', '[docs]', '[quick]'])('refuses autoLanes: %s', (value) => {
    const error = refuse(`${valid}autoLanes: ${value}\n`);
    expect(error.field).toBe('autoLanes');
    expect(error.message).toBe('need a sequence of triage, feature, bug, chore, hotfix, or [] for none');
  });
});

test.each(['true', 'false'])('schema 13 has no field unattended: %s', (value) => {
  const text = `${valid.replace(/^schema: \d+$/m, 'schema: 13')}unattended: ${value}\n`;
  expect(refuse(text)).toMatchObject({ field: 'unattended', message: 'unknown field' });
});

describe('the field pushLanes', () => {
  test.each(['true', 'false'])('accepts pushLanes: %s', (value) => {
    expect(validateConfig(parseConfigText(`${valid}pushLanes: ${value}\n`)).pushLanes).toBe(value === 'true');
    expect(validateConfig(parseConfigText(valid)).pushLanes).toBeUndefined();
  });

  test.each(['"yes"', 'null', '1', '[true]'])('refuses pushLanes: %s', (value) => {
    const error = refuse(`${valid}pushLanes: ${value}\n`);
    expect(error.field).toBe('pushLanes');
    expect(error.message).toBe('need a boolean');
  });
});

const channel = (url: string, name = 'Test', extra = '') =>
  `  - kind: azure-boards\n    url: ${url}\n    name: ${name}\n${extra}`;
const withChannels = (body: string) => `${valid}channels:\n${body}`;
const channelUrlLine = 'need https://dev.azure.com/<organization>/<project>, with an optional final /';

describe('the setting channels', () => {
  test('accepts an empty list, one entry, an account, and two projects of one organization', () => {
    expect(validateConfig(parseConfigText(withChannels('  []\n'))).channels).toEqual([]);
    expect(validateConfig(parseConfigText(withChannels(channel('https://dev.azure.com/org/p')))).channels).toEqual([
      { kind: 'azure-boards', url: 'https://dev.azure.com/org/p', name: 'Test' },
    ]);
    expect(
      validateConfig(
        parseConfigText(withChannels(channel('https://dev.azure.com/org/p/', 'Test', '    account: me.x_1-2\n'))),
      ).channels,
    ).toEqual([{ kind: 'azure-boards', url: 'https://dev.azure.com/org/p/', name: 'Test', account: 'me.x_1-2' }]);
    expect(
      validateConfig(
        parseConfigText(
          withChannels(channel('https://dev.azure.com/org/p1') + channel('https://dev.azure.com/org/p2')),
        ),
      ).channels,
    ).toHaveLength(2);
  });

  test.each<[string, string, string, string]>([
    ['no project', withChannels(channel('https://dev.azure.com/org')), 'channels.0.url', channelUrlLine],
    ['http', withChannels(channel('http://dev.azure.com/org/p')), 'channels.0.url', channelUrlLine],
    ['another host', withChannels(channel('https://dev.azure.com.evil.test/org/p')), 'channels.0.url', channelUrlLine],
    ['a user part', withChannels(channel('https://u@dev.azure.com/org/p')), 'channels.0.url', channelUrlLine],
    [
      'a name of 0 characters',
      withChannels(channel('https://dev.azure.com/org/p', '""')),
      'channels.0.name',
      'need one line of 1 to 60 characters, with no space at an end',
    ],
    [
      'a name of 61 characters',
      withChannels(channel('https://dev.azure.com/org/p', 'a'.repeat(61))),
      'channels.0.name',
      'need one line of 1 to 60 characters, with no space at an end',
    ],
    [
      'a name with a line break',
      withChannels(channel('https://dev.azure.com/org/p', '"a\\nb"')),
      'channels.0.name',
      'need one line of 1 to 60 characters, with no space at an end',
    ],
    [
      'an account that is a mail address',
      withChannels(channel('https://dev.azure.com/org/p', 'Test', '    account: me@example.com\n')),
      'channels.0.account',
      'need 1 to 128 of the characters A-Z, a-z, 0-9, ., _, or -',
    ],
    [
      'kind slack',
      withChannels(channel('https://dev.azure.com/org/p').replace('azure-boards', 'slack')),
      'channels.0.kind',
      'invalid value',
    ],
    [
      'an unknown key',
      withChannels(channel('https://dev.azure.com/org/p', 'Test', '    surprise: 1\n')),
      'channels.0.surprise',
      'unknown field',
    ],
    [
      'one project two times',
      withChannels(
        channel('https://dev.azure.com/org/My%20Project') + channel('https://dev.azure.com/org/my%20project/'),
      ),
      'channels.1.url',
      'one project is named two times',
    ],
    [
      'two organizations',
      withChannels(channel('https://dev.azure.com/org/p') + channel('https://dev.azure.com/other/p')),
      'channels.1.url',
      'need one organization for all the channels',
    ],
    ['channels is null', withChannels(' null\n'), 'channels', 'need a list of channel entries'],
    [
      'kind is missing',
      withChannels('  - url: https://dev.azure.com/org/p\n    name: Test\n'),
      'channels.0.kind',
      'required field',
    ],
    [
      'kind is null',
      withChannels(channel('https://dev.azure.com/org/p').replace('kind: azure-boards', 'kind: null')),
      'channels.0.kind',
      'invalid value',
    ],
    ['url is missing', withChannels('  - kind: azure-boards\n    name: Test\n'), 'channels.0.url', 'required field'],
    ['url is null', withChannels(channel('null')), 'channels.0.url', channelUrlLine],
    [
      'name is missing',
      withChannels('  - kind: azure-boards\n    url: https://dev.azure.com/org/p\n'),
      'channels.0.name',
      'required field',
    ],
    [
      'name is null',
      withChannels(channel('https://dev.azure.com/org/p', 'null')),
      'channels.0.name',
      'need one line of 1 to 60 characters, with no space at an end',
    ],
    [
      'account is null',
      withChannels(channel('https://dev.azure.com/org/p', 'Test', '    account: null\n')),
      'channels.0.account',
      'need 1 to 128 of the characters A-Z, a-z, 0-9, ., _, or -',
    ],
  ])('refuses %s', (_name, text, field, message) => {
    expect(refuse(text)).toMatchObject({ field, message });
  });
});

describe('the setting channels, limits and place forms', () => {
  test('accepts the limits and the letter case of one organization', () => {
    expect(
      validateConfig(parseConfigText(withChannels(channel('https://dev.azure.com/org/p', 'a'.repeat(60))))),
    ).toBeDefined();
    expect(
      validateConfig(
        parseConfigText(
          withChannels(channel('https://dev.azure.com/org/p', 'Test', `    account: ${'a'.repeat(128)}\n`)),
        ),
      ),
    ).toBeDefined();
    expect(
      validateConfig(
        parseConfigText(
          withChannels(channel('https://dev.azure.com/Org/p1') + channel('https://dev.azure.com/org/p2')),
        ),
      ).channels,
    ).toHaveLength(2);
  });

  test.each<[string, string]>([
    ['a space at the end of a project', 'https://dev.azure.com/org/p%20'],
    ['a line break in a project', 'https://dev.azure.com/org/p%0A'],
    ['a space at the start of an organization', 'https://dev.azure.com/%20org/p'],
    ['a dot part', 'https://dev.azure.com/org/..'],
    ['an encoded dot part', 'https://dev.azure.com/org/%2E%2E'],
    ['an encoded slash', 'https://dev.azure.com/org/a%2Fb'],
    ['a backslash', 'https://dev.azure.com/org/a\\b'],
    ['a space in the url', 'https://dev.azure.com/org/a b'],
  ])('refuses the url with %s', (_name, url) => {
    expect(refuse(withChannels(channel(url)))).toMatchObject({ field: 'channels.0.url', message: channelUrlLine });
  });
});
