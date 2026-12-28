import { describe, expect, test } from 'bun:test';
import type { Part } from './offer.ts';
import { checkHost, projectOutput } from './project.ts';

const found = (part: 'claude' | 'codex'): Part => ({
  part,
  home: '/h',
  root: '/r',
  source: 's',
  ref: 'refs/heads/main',
  to: 'refs/heads/main',
  installed: 'a'.repeat(40),
  target: 'b'.repeat(40),
});
const skipped = (part: 'claude' | 'codex'): Part => ({ part, skipped: 'not installed' });

describe('checkHost', () => {
  test('keeps the selected host', () => {
    expect(checkHost([found('claude')], 'codex')).toBe('codex');
    expect(checkHost([], 'opencode')).toBe('opencode');
  });
  test('prefers claude, then the first found plugin', () => {
    expect(checkHost([found('codex'), found('claude')], undefined)).toBe('claude');
    expect(checkHost([skipped('claude'), found('codex')], undefined)).toBe('codex');
  });
  test('has no host when no plugin is found', () => {
    expect(checkHost([skipped('claude'), skipped('codex')], undefined)).toBeNull();
  });
});

const lead = 'update: a setup run is suggested for this project: open a fresh session in /m and run /celetis:setup\n';
const out = (code: number, report = '') => projectOutput('/m', code, Buffer.from(report)).toString();

describe('projectOutput', () => {
  test('prints nothing for exit 0 with no suggestion', () => {
    expect(out(0, 'setup: the required wiring is complete\n')).toBe('');
    expect(out(0, 'setup: the required wiring is complete\nsetup: deprecated: .celetis.yaml: x: y\n')).toBe('');
  });
  test('names each suggestion for exit 0, in order', () =>
    expect(
      out(
        0,
        'setup: checkout /m\nsetup: the required wiring is complete\nsetup: suggestion: a: b: c\nsetup: suggestion: Област: ü\nRun /celetis:setup in the main checkout: /m\n',
      ),
    ).toBe(`${lead}  • a: b: c\n  • Област: ü\n`));
  test('takes only lines that start with the prefix', () =>
    expect(out(0, 'setup: trunk: setup: suggestion: a: b\n')).toBe(''));
  test('keeps the bytes of a suggestion', () => {
    const line = Buffer.concat([Buffer.from('setup: suggestion: a: '), Buffer.from([0xff, 0x0a])]);
    expect(projectOutput('/m', 0, line)).toEqual(
      Buffer.concat([Buffer.from(`${lead}  • a: `), Buffer.from([0xff, 0x0a])]),
    );
  });
  test('names setup, in order, for exit 3, then the report unchanged', () => {
    const report = Buffer.from([0x73, 0xff, 0x0a]);
    expect(projectOutput('/m', 3, report)).toEqual(
      Buffer.concat([
        Buffer.from(
          'update: this project needs /celetis:setup: open a fresh session in /m, run /celetis:setup, then run celetis daemon start\n',
        ),
        report,
      ]),
    );
  });
  test('escapes control characters of the main checkout in each line', () => {
    const main = '/m\nsetup: suggestion: x\x1b';
    for (const code of [0, 1, 3]) {
      const printed = projectOutput(main, code, Buffer.from('setup: suggestion: a: b\n')).toString();
      expect(printed).toContain('/m\\u000asetup: suggestion: x\\u001b');
      expect(printed).not.toContain('\x1b');
    }
  });
  test('says the check did not complete for each other end, with no report', () => {
    for (const code of [1, 2, 6, 143])
      expect(out(code, 'setup: suggestion: a: b\n')).toBe(
        'update: the check of this project did not complete; run celetis setup status in /m\n',
      );
  });
});
