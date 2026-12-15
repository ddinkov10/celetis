import { describe, expect, test } from 'bun:test';
import type { PluginUpdate } from './offer.ts';
import { entryStop, pairLines } from './updater.ts';

describe('entryStop', () => {
  test('a project settings layer names setup and keeps --to', () => {
    expect(entryStop('/p/.claude/settings.json', '/h/.claude/settings.json', 'v2.0.0')).toBe(
      'update: /p/.claude/settings.json declares the marketplace celetis with another source or ref than /h/.claude/settings.json; run /celetis:setup in this project (it removes an entry that it owns; remove another entry by hand), then run celetis update --to v2.0.0',
    );
  });

  test('a project settings layer with no request runs a plain update', () => {
    expect(entryStop('/p/.claude/settings.json', '/h/.claude/settings.json', null)).toBe(
      'update: /p/.claude/settings.json declares the marketplace celetis with another source or ref than /h/.claude/settings.json; run /celetis:setup in this project (it removes an entry that it owns; remove another entry by hand), then run celetis update',
    );
  });

  test('a local layer with Windows separators tells the maintainer to remove the entry', () => {
    expect(entryStop('C:\\p\\.claude\\settings.local.json', '/h/.claude/settings.json', null)).toBe(
      'update: C:\\p\\.claude\\settings.local.json declares the marketplace celetis with another source or ref than /h/.claude/settings.json; remove that entry, then run celetis update',
    );
  });
});

describe('pairLines', () => {
  const plugin = (to: string) => ({ host: 'claude', to }) as unknown as PluginUpdate;
  const needs = (version: number) => new Map([['claude' as const, version]]);
  const serves = new Map([25, 26, 27, 28, 29, 30].map((v) => [v, '']));

  test('a plugin target that needs a contract the engine does not serve names both, with a comma', () => {
    expect(pairLines(serves, 'bad', [plugin('refs/heads/bad')], needs(31), false)).toEqual([
      'update: the Claude Code plugin at bad needs contract 31, and the engine at bad serves 25, 26, 27, 28, 29, 30; nothing changed; set one compatible source and ref for the parts (plugins/celetis/README.md, "Updates")',
    ]);
  });

  test('a control character in the plugin target is escaped before the line prints it', () => {
    expect(pairLines(serves, 'bad', [plugin('refs/tags/v4\x1b.1')], needs(31), true)).toEqual([
      'update: the Claude Code plugin at v4.1 needs contract 31, and the engine at bad serves 25, 26, 27, 28, 29, 30; set one compatible source and ref for the parts (plugins/celetis/README.md, "Updates")',
    ]);
  });
});
