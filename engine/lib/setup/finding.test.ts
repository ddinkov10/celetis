import { expect, test } from 'bun:test';
import { checkoutLine, type Finding, importTarget, isStop, statusReport, type Target } from './finding.ts';
import type { SetupEntry, SetupRecord } from './record.ts';
import { codexRules, opencodeConfig, opencodePlugin, opencodePolicy, settings, superpowersPin } from './wiring.ts';

const deny = { path: ['permissions', 'deny'], item: 'Bash(gh pr merge*)' };
const newDeny = { path: ['permissions', 'deny'], item: 'Bash(gh pr probe*)' };
const policy = { path: ['policies'], item: opencodePolicy };
const pin = { path: ['plugins'], item: superpowersPin };
const block = { start: '<!-- CELETIS:START -->', end: '<!-- CELETIS:END -->' } as const;
const record: SetupRecord = {
  files: [codexRules],
  entries: {
    [settings]: [deny],
    '.gitignore': ['.claude/worktrees/'],
    'CLAUDE.md': [block],
    [opencodeConfig]: [{ path: ['plugins'], item: 'superpowers@6.0.0' }],
  },
};
const bare: SetupRecord = { files: [], entries: {} };
const claude: SetupRecord = { files: [], entries: { [settings]: [deny], 'CLAUDE.md': ['@AGENTS.md'] } };
const find = (kind: 'missing' | 'invalid', target: Target): Finding => ({ kind, subject: 's', cause: 'c', target });
const file = (path: string): Target => ({ kind: 'file', path });
const part = (path: string, entry: SetupEntry): Target => ({ kind: 'part', path, entry });

test.each<[string, Finding, SetupRecord | null, boolean, boolean]>([
  ['blocked', { kind: 'blocked', subject: 's', cause: 'c' }, record, true, true],
  ['different', { kind: 'different', subject: 's', cause: 'c' }, record, true, false],
  ['different with no record', { kind: 'different', subject: 's', cause: 'c' }, null, true, false],
  ['optional', { kind: 'optional', subject: 's', cause: 'c' }, record, true, false],
  ['optional with no record', { kind: 'optional', subject: 's', cause: 'c' }, null, true, false],
  ['a fixed requirement', find('missing', { kind: 'fixed' }), record, true, true],
  ['a missing label', find('missing', { kind: 'label' }), record, true, false],
  ['a case variant of a label', find('invalid', { kind: 'label' }), record, true, true],
  ['a recorded part', find('missing', part(settings, deny)), record, true, true],
  ['a new part of a wired host', find('missing', part(settings, newDeny)), record, true, false],
  ['a part of a host that setup never wired', find('missing', part(settings, newDeny)), bare, true, true],
  [
    'an empty list wires no host',
    find('missing', part(settings, newDeny)),
    { files: [], entries: { [settings]: [] } },
    true,
    true,
  ],
  ['a missing shared file with a recorded part', find('missing', file(settings)), record, true, true],
  ['an invalid file with a recorded part', find('invalid', file(settings)), record, true, true],
  ['an invalid file with no claim', find('invalid', file('.gitattributes')), record, true, false],
  ['a recorded line', find('missing', part('.gitignore', '.claude/worktrees/')), record, true, true],
  ['a new line', find('missing', part('.gitignore', '.celetis/scratch/')), record, true, false],
  ['a new line with no valid record', find('missing', part('.gitignore', '.celetis/scratch/')), null, true, true],
  [
    'an import of a later Claude file',
    find('missing', part('.claude/CLAUDE.md', '@../AGENTS.md')),
    record,
    true,
    false,
  ],
  ['a block that moved', find('missing', { kind: 'block' }), record, true, true],
  ['a block that no file records', find('missing', { kind: 'block' }), bare, true, false],
  ['an older Superpowers pin', find('missing', part(opencodeConfig, pin)), record, true, true],
  ['a new policy of a wired OpenCode', find('missing', part(opencodeConfig, policy)), record, true, false],
  ['a new plugin file of a wired OpenCode', find('missing', file(opencodePlugin)), record, true, false],
  ['a missing rules file of Codex', find('missing', file(codexRules)), bare, false, true],
  ['an invalid rules file of the owner', find('invalid', file(codexRules)), bare, true, false],
  ['an invalid rules file that is not there', find('invalid', file(codexRules)), bare, false, true],
  ['an invalid recorded rules file', find('invalid', file(codexRules)), record, true, true],
])('%s', (_, finding, saved, rulesThere, stop) => {
  expect(isStop(finding, saved, rulesThere)).toBe(stop);
});

test.each<[string, string, string, SetupRecord, boolean]>([
  ['a subfolder project with no record of the import', 'android', 'CLAUDE.md', bare, true],
  ['a subfolder project with a record of the import', 'android', 'CLAUDE.md', claude, true],
  ['a subfolder project and a later Claude file', 'android', '.claude/CLAUDE.md', bare, false],
  ['a whole-repository project with no record of the import', '', 'CLAUDE.md', bare, false],
  ['a whole-repository project with a record of the import', '', 'CLAUDE.md', claude, true],
])('a missing import of %s', (_, folder, path, saved, stop) => {
  expect(isStop(find('missing', importTarget(folder, path, '@AGENTS.md')), saved, true)).toBe(stop);
});

const suggestion = find('missing', { kind: 'label' });
const missing = find('missing', { kind: 'fixed' });
const blocked: Finding = { kind: 'blocked', subject: 'b', cause: 'c' };
const notice = '.celetis.yaml: board.port: remove the field; a later major version removes it';
const report = (
  findings: readonly Finding[],
  deprecated: readonly string[] = [],
): Readonly<{ lines: readonly string[]; code: number }> =>
  statusReport(findings, (finding) => isStop(finding, record, true), '/p', deprecated);
const complete = 'setup: the required wiring is complete';
const closing = 'Run /celetis:setup in the main checkout: /p';

test('statusReport says that the wiring is complete with no finding', () => {
  expect(report([])).toEqual({ lines: [complete], code: 0 });
});

test('a checkout path with control characters stays on one line', () => {
  const path = '/p\nsetup: suggestion: x\x1b';
  const escaped = '/p\\u000asetup: suggestion: x\\u001b';
  expect(checkoutLine(path)).toBe(`setup: checkout ${escaped}`);
  const optional: Finding = { kind: 'optional', subject: 's', cause: 'c' };
  expect(statusReport([optional], () => false, path, []).lines.at(-1)).toBe(
    `Run /celetis:setup in the main checkout: ${escaped}`,
  );
});

test('statusReport keeps exit 0 with a suggestion', () => {
  expect(report([suggestion])).toEqual({ lines: [complete, 'setup: suggestion: s: c', closing], code: 0 });
});

test('statusReport prints an optional finding as a suggestion', () => {
  expect(report([{ kind: 'optional', subject: 's', cause: 'c' }])).toEqual({
    lines: [complete, 'setup: suggestion: s: c', closing],
    code: 0,
  });
});

test('statusReport puts a stop before a suggestion', () => {
  expect(report([suggestion, missing])).toEqual({
    lines: ['setup: missing: s: c', 'setup: suggestion: s: c', closing],
    code: 3,
  });
});

test('statusReport keeps the suggestions beside a blocked stop', () => {
  expect(report([blocked, suggestion, missing])).toEqual({
    lines: ['setup: blocked: b: c', 'setup: missing: s: c', 'setup: suggestion: s: c', closing],
    code: 6,
  });
});

test('statusReport prints each control character of a finding as an escape', () => {
  const hostile: Finding = {
    kind: 'missing',
    subject: '\x1b[2Jx\x9b.ts',
    cause: 'a\u{202e}b',
    target: { kind: 'fixed' },
  };
  const { lines } = report([hostile, { ...hostile, target: { kind: 'label' } }]);
  expect(lines.slice(0, 2)).toEqual([
    'setup: missing: \\u001b[2Jx\\u009b.ts: a\\u202eb',
    'setup: suggestion: \\u001b[2Jx\\u009b.ts: a\\u202eb',
  ]);
});

test('statusReport keeps a cause of several lines on one line', () => {
  const git: Finding = {
    kind: 'missing',
    subject: 's',
    cause: 'fatal: detected dubious ownership\n\t\r\nTo add an exception run:\n\tgit config',
    target: { kind: 'fixed' },
  };
  const { lines } = report([git, { ...git, target: { kind: 'label' } }]);
  expect(lines.slice(0, 2)).toEqual([
    'setup: missing: s: fatal: detected dubious ownership To add an exception run: git config',
    'setup: suggestion: s: fatal: detected dubious ownership To add an exception run: git config',
  ]);
});

test('statusReport puts the deprecated lines between the stops and the suggestions', () => {
  expect(report([], [notice])).toEqual({ lines: [complete, `setup: deprecated: ${notice}`], code: 0 });
  expect(report([suggestion, missing], [notice])).toEqual({
    lines: ['setup: missing: s: c', `setup: deprecated: ${notice}`, 'setup: suggestion: s: c', closing],
    code: 3,
  });
});
