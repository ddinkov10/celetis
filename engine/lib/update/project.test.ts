import { describe, expect, test } from 'bun:test';
import type { Part } from './offer.ts';
import { checkHost, needLine } from './project.ts';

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

describe('needLine', () => {
  test('prints nothing for a project that can start', () => expect(needLine('/m', 0)).toBeNull());
  test('names setup, in order, for exit 3', () =>
    expect(needLine('/m', 3)).toBe(
      'update: this project needs /celetis:setup: open a fresh session in /m, run /celetis:setup, then run celetis daemon start',
    ));
  test('says the check did not complete for each other end', () => {
    for (const code of [1, 2, 6, 143])
      expect(needLine('/m', code)).toBe(
        'update: the check of this project did not complete; run celetis setup status in /m',
      );
  });
});
